-- Cada assunto "para a sessão" é da sessão de um profissional, e só ele vê.
-- O registro do dia e a frase do dia continuam valendo para todos os profissionais vinculados.
alter table public.notes
  add column care_link_id uuid references public.care_links (id),
  add constraint notes_link_only_session check (care_link_id is null or kind = 'session');

create index notes_link_idx on public.notes (care_link_id) where care_link_id is not null;

-- Assuntos já escritos por quem tem um profissional só ficam com ele: um segundo, no futuro, não os vê.
-- Quem já tem mais de um fica como estava (sem destinatário), porque todos eles já viam.
update public.notes n
set care_link_id = l.id
from public.care_links l
where n.kind = 'session' and l.patient_id = n.user_id and l.status = 'active'
  and (select count(*) from public.care_links o where o.patient_id = n.user_id and o.status = 'active') = 1;

drop policy notes_own on public.notes;
create policy notes_own on public.notes for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()) and (care_link_id is null or public.is_link_patient(care_link_id)));

drop policy notes_professional on public.notes;
create policy notes_professional on public.notes for select to authenticated
  using ((kind = 'session' and public.can_view(user_id, 'session_notes')
          and (care_link_id is null or public.owns_link(care_link_id)))
      or (kind = 'day' and public.can_view(user_id, 'day_phrase')));

-- Igual à anterior, mais os assuntos sem destinatário.
create or replace function public.accept_invite(p_token text, p_consent_version text)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  conv public.invites;
  link uuid;
begin
  if uid is null then
    raise exception 'sessão necessária' using errcode = '42501';
  end if;

  select * into conv from public.invites where token = p_token for update;
  if conv.id is null or conv.canceled_at is not null or conv.used_at is not null or conv.expires_at < now() then
    raise exception 'convite inválido' using errcode = '22023';
  end if;
  if conv.professional_id = uid then
    raise exception 'o convite é para outra pessoa' using errcode = '22023';
  end if;

  select id into link from public.care_links
  where professional_id = conv.professional_id and patient_id = uid and status = 'active';

  if link is null then
    insert into public.care_links (professional_id, patient_id, patient_name, consent_version, next_session_on)
    values (conv.professional_id, uid, conv.patient_name, p_consent_version, conv.next_session_on)
    returning id into link;

    insert into public.share_grants (care_link_id, category)
    values (link, 'daily_records'), (link, 'session_notes'), (link, 'day_phrase');

    insert into public.link_questions (care_link_id, variable_definition_id)
    select link, v.id from public.variable_definitions v
    where v.id = any (conv.question_ids) and v.owner_id = conv.professional_id
    on conflict do nothing;

    -- O que a pessoa anotou antes de ter profissional fica para o primeiro que ela vincular.
    if not exists (select 1 from public.care_links where patient_id = uid and id <> link and status = 'active') then
      update public.notes set care_link_id = link where user_id = uid and kind = 'session' and care_link_id is null;
    end if;

    insert into public.audit_logs (actor_id, action, patient_id, care_link_id)
    values (uid, 'link_created', uid, link);
  end if;

  update public.invites set used_at = now(), used_by = uid where id = conv.id;
  return link;
end;
$$;
