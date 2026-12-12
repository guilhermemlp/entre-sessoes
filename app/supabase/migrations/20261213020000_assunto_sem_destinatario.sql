-- Um assunto sem destinatário não é visto por ninguém: a pessoa escolhe para quem ele vai.
drop policy notes_professional on public.notes;
create policy notes_professional on public.notes for select to authenticated
  using ((kind = 'session' and public.can_view(user_id, 'session_notes') and public.owns_link(care_link_id))
      or (kind = 'day' and public.can_view(user_id, 'day_phrase')));

-- Aceitar o convite deixa de entregar ao profissional o que foi anotado antes.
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

    insert into public.audit_logs (actor_id, action, patient_id, care_link_id)
    values (uid, 'link_created', uid, link);
  end if;

  update public.invites set used_at = now(), used_by = uid where id = conv.id;
  return link;
end;
$$;
