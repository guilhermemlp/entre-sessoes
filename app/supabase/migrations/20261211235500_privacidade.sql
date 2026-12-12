-- Perfil e privacidade do paciente: ver com quem compartilha, encerrar e excluir a conta.

-- Vínculos da pessoa, com o nome do profissional (que a RLS de profiles não mostra) e as leituras do resumo.
create or replace function public.my_care_links()
returns table (
  id                uuid,
  professional_name text,
  council           text,
  status            public.link_status,
  consented_at      timestamptz,
  ended_at          timestamptz,
  reads             bigint,
  last_read_at      timestamptz
)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, p.display_name,
         case when pp.id is not null then pp.council || ' ' || pp.council_number || '/' || pp.council_state end,
         l.status, l.consented_at, l.ended_at,
         count(a.id), max(a.created_at)
  from public.care_links l
  join public.profiles p on p.id = l.professional_id
  left join public.professional_profiles pp on pp.id = l.professional_id
  left join public.audit_logs a on a.care_link_id = l.id and a.action = 'read_summary'
  where l.patient_id = auth.uid()
  group by l.id, p.display_name, pp.id
  order by l.status, l.created_at desc;
$$;

-- Encerra o compartilhamento na hora (can_view exige vínculo ativo e permissão não revogada).
-- Só o paciente do vínculo. Os registros continuam com ele.
create or replace function public.end_sharing(p_link uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.care_links
  set status = 'ended', ended_at = now(), next_session_on = null
  where id = p_link and patient_id = auth.uid() and status = 'active';
  if not found then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;

  update public.share_grants set revoked_at = now() where care_link_id = p_link and revoked_at is null;

  insert into public.audit_logs (actor_id, action, patient_id, care_link_id)
  values (auth.uid(), 'link_ended', auth.uid(), p_link);
end;
$$;

-- Exclui a conta e tudo o que a pessoa registrou. Sem volta.
-- Só paciente: a conta de profissional tem perguntas usadas nos registros de outras pessoas.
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
  if public.is_professional() then
    raise exception 'conta de profissional não é excluída por aqui' using errcode = '42501';
  end if;

  -- Os dias primeiro: com eles fora, o histórico de correções não tenta gravar uma linha nova.
  delete from public.daily_records where user_id = uid;
  -- O convite guarda o nome que o profissional deu à pessoa.
  delete from public.invites where used_by = uid;
  -- O resto sai em cascata a partir de auth.users.
  delete from auth.users where id = uid;
end;
$$;

revoke execute on function public.my_care_links(), public.end_sharing(uuid), public.delete_my_account() from public, anon;
grant execute on function public.my_care_links(), public.end_sharing(uuid), public.delete_my_account() to authenticated;
