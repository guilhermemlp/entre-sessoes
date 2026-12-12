-- O profissional remove um paciente do painel (encerra o vínculo) e exclui a própria conta.
-- Nos dois casos, o que é dos pacientes fica com eles: registros, respostas, sessões feitas e a conversa (só leitura).

-- Vínculo sem profissional: só depois de encerrado, e com o nome guardado para o paciente saber com quem falou.
alter table public.care_links
  add column professional_name text,
  add column ended_by text check (ended_by in ('patient', 'professional')),
  alter column professional_id drop not null,
  drop constraint care_links_professional_id_fkey,
  add constraint care_links_professional_id_fkey
    foreign key (professional_id) references public.profiles (id) on delete set null,
  add constraint care_links_active_has_professional check (status = 'ended' or professional_id is not null);

-- Até aqui, só o paciente encerrava.
update public.care_links set ended_by = 'patient' where status = 'ended';
alter table public.care_links add constraint care_links_ended_by check ((status = 'ended') = (ended_by is not null));

-- Encerra na hora, por qualquer um dos dois. Os registros continuam com o paciente.
create or replace function public.end_sharing(p_link uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  paciente uuid;
begin
  update public.care_links
  set status = 'ended', ended_at = now(), next_session_on = null,
      ended_by = case when patient_id = auth.uid() then 'patient' else 'professional' end
  where id = p_link and auth.uid() in (patient_id, professional_id) and status = 'active'
  returning patient_id into paciente;
  if paciente is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;

  update public.share_grants set revoked_at = now() where care_link_id = p_link and revoked_at is null;

  insert into public.audit_logs (actor_id, action, patient_id, care_link_id)
  values (auth.uid(), 'link_ended', paciente, p_link);
end;
$$;

-- Pergunta sem dono deixa de significar "do núcleo": pode ser de uma conta excluída.
-- Essas só aparecem para quem tem vínculo com elas.
create or replace function public.can_see_variable(p_var uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.variable_definitions v
    where v.id = p_var and (v.is_core or v.owner_id = auth.uid())
  ) or exists (
    select 1
    from public.link_questions q
    join public.care_links l on l.id = q.care_link_id
    where q.variable_definition_id = p_var and l.patient_id = auth.uid()
  );
$$;

-- Agora inclui os vínculos cujo profissional excluiu a conta.
drop function public.my_care_links();
create function public.my_care_links()
returns table (
  id                uuid,
  professional_name text,
  council           text,
  status            public.link_status,
  consented_at      timestamptz,
  ended_at          timestamptz,
  reads             bigint,
  last_read_at      timestamptz,
  professional_left boolean,
  ended_by          text
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, coalesce(p.display_name, l.professional_name),
         case when pp.id is not null then pp.council || ' ' || pp.council_number || '/' || pp.council_state end,
         l.status, l.consented_at, l.ended_at,
         count(a.id), max(a.created_at),
         l.professional_id is null, l.ended_by
  from public.care_links l
  left join public.profiles p on p.id = l.professional_id
  left join public.professional_profiles pp on pp.id = l.professional_id
  left join public.audit_logs a on a.care_link_id = l.id and a.action = 'read_summary'
  where l.patient_id = auth.uid()
  group by l.id, p.display_name, pp.id
  order by l.status, l.created_at desc;
$$;

revoke execute on function public.my_care_links() from public, anon;
grant execute on function public.my_care_links() to authenticated;

-- Exclui a conta de quem chama, paciente ou profissional. Sem volta.
create or replace function public.delete_my_account()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
begin
  if uid is null then
    raise exception 'sessão necessária' using errcode = '42501';
  end if;

  -- Os dias primeiro: com eles fora, o histórico de correções não tenta gravar uma linha nova.
  delete from public.daily_records where user_id = uid;
  -- O convite guarda o nome que o profissional deu à pessoa.
  delete from public.invites where used_by = uid;

  -- Lado profissional. Para paciente, nada aqui encontra linha.
  insert into public.audit_logs (actor_id, action, patient_id, care_link_id)
  select uid, 'link_ended', patient_id, id from public.care_links where professional_id = uid and status = 'active';

  update public.share_grants g set revoked_at = now()
  from public.care_links l
  where l.id = g.care_link_id and l.professional_id = uid and g.revoked_at is null;

  update public.care_links
  set professional_name = (select display_name from public.profiles where id = uid),
      status = 'ended',
      ended_at = coalesce(ended_at, now()),
      ended_by = coalesce(ended_by, 'professional'),
      next_session_on = null
  where professional_id = uid;

  -- Perguntas que fazem parte do histórico de algum paciente ficam sem dono. As outras saem em cascata.
  -- A chave muda porque a lista inicial repete as mesmas chaves em todos os profissionais.
  update public.variable_definitions v
  set owner_id = null,
      archived_at = coalesce(v.archived_at, now()),
      key = 'c' || replace(v.id::text, '-', '')
  where v.owner_id = uid
    and (exists (select 1 from public.metric_entries m where m.variable_definition_id = v.id)
      or exists (select 1 from public.record_revisions r
                 where r.previous_value ->> 'variable_definition_id' = v.id::text));

  -- O resto sai em cascata a partir de auth.users.
  delete from auth.users where id = uid;

  -- Pergunta sem dono que não está mais no histórico de ninguém.
  delete from public.variable_definitions v
  where v.owner_id is null and not v.is_core
    and not exists (select 1 from public.metric_entries m where m.variable_definition_id = v.id)
    and not exists (select 1 from public.record_revisions r
                    where r.previous_value ->> 'variable_definition_id' = v.id::text);
end;
$$;
