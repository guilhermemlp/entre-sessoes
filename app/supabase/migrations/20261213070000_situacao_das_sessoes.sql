-- Sessão registrada com data, horário e situação, com volta atrás. E o convite passa a levar o horário combinado.

create type public.session_outcome as enum ('held', 'missed', 'canceled');

alter table public.sessions
  add column outcome public.session_outcome not null default 'held',
  -- A partir deste instante, o que o paciente anota já é para a sessão seguinte.
  -- Comparar só o dia escondia do profissional o assunto anotado horas depois da sessão.
  add column closed_at timestamptz not null default now(),
  -- A próxima sessão antes e depois deste registro, para desfazer. Nulo: o registro não mexeu nela.
  add column moved jsonb;

-- O fim da sessão: o horário dela, se conhecido; senão, o fim do dia. Nunca depois do momento do registro.
create function public.session_closed_at(p_on date, p_time time, p_tz text, p_recorded timestamptz)
returns timestamptz
language sql
stable
set search_path = ''
as $$
  select least(p_recorded, (case when p_time is null then (p_on + 1)::timestamp else p_on + p_time end) at time zone p_tz);
$$;
revoke execute on function public.session_closed_at(date, time, text, timestamptz) from public, anon, authenticated;

update public.sessions s
set closed_at = public.session_closed_at(s.held_on, s.held_time, coalesce(p.timezone, 'America/Sao_Paulo'), s.created_at)
from public.care_links l
left join public.profiles p on p.id = l.professional_id
where l.id = s.care_link_id;

-- O profissional registra uma sessão de hoje ou passada. Se ela era a próxima (ou veio depois dela),
-- a próxima passa para a data seguinte da repetição. Uma sessão fora do dia marcado não mexe na próxima.
create function public.record_session(p_link uuid, p_on date, p_time time, p_outcome public.session_outcome)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  hoje date := public.my_today();
  hora time := p_time;
  proxima date;
  hora_proxima time;
  mudanca jsonb;
begin
  select * into l from public.care_links
  where id = p_link and professional_id = auth.uid() and status = 'active'
  for update;
  if l.id is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  if p_on is null or p_outcome is null or p_on > hoje or p_on < hoje - 366 then
    raise exception 'data inválida' using errcode = '22023';
  end if;
  if hora is null and l.next_session_on = p_on then
    hora := l.next_session_time;
  end if;

  if l.next_session_on <= p_on then
    hora_proxima := coalesce(l.regular_session_time, l.next_session_time);
    if l.session_every_days > 0 then
      proxima := coalesce(l.regular_session_on, l.next_session_on) + l.session_every_days;
      while proxima <= p_on or proxima < hoje loop
        proxima := proxima + l.session_every_days;
      end loop;
    end if;
    mudanca := jsonb_build_object(
      'from_on', l.next_session_on, 'from_time', l.next_session_time,
      'regular_on', l.regular_session_on, 'regular_time', l.regular_session_time,
      'to_on', proxima, 'to_time', hora_proxima);
    update public.care_links
    set next_session_on = proxima, next_session_time = hora_proxima, regular_session_on = null, regular_session_time = null
    where id = l.id;
  end if;

  insert into public.sessions as s (care_link_id, held_on, held_time, outcome, closed_at, moved)
  values (l.id, p_on, hora, p_outcome,
          public.session_closed_at(p_on, hora,
            coalesce((select timezone from public.profiles where id = auth.uid()), 'America/Sao_Paulo'), now()),
          mudanca)
  on conflict (care_link_id, held_on) do update
    set held_time = coalesce(excluded.held_time, s.held_time),
        outcome = excluded.outcome,
        closed_at = excluded.closed_at,
        moved = coalesce(excluded.moved, s.moved);
end;
$$;

-- Desfaz o registro. A próxima sessão volta ao que era, a não ser que já tenha mudado de novo.
create function public.undo_session(p_link uuid, p_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  m jsonb;
begin
  select * into l from public.care_links
  where id = p_link and professional_id = auth.uid() and status = 'active'
  for update;
  if l.id is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;

  delete from public.sessions where care_link_id = l.id and held_on = p_on returning moved into m;
  if not found then
    raise exception 'sessão não encontrada' using errcode = '22023';
  end if;

  if m is not null
     and l.next_session_on is not distinct from (m ->> 'to_on')::date
     and l.next_session_time = (m ->> 'to_time')::time then
    update public.care_links
    set next_session_on = (m ->> 'from_on')::date,
        next_session_time = (m ->> 'from_time')::time,
        regular_session_on = (m ->> 'regular_on')::date,
        regular_session_time = (m ->> 'regular_time')::time
    where id = l.id;
  end if;
end;
$$;

revoke execute on function public.record_session(uuid, date, time, public.session_outcome), public.undo_session(uuid, date)
  from public, anon;
grant execute on function public.record_session(uuid, date, time, public.session_outcome), public.undo_session(uuid, date)
  to authenticated;

-- Convite: data sem horário fazia o paciente ver "15:00", que ninguém escolheu. O mesmo valia para "toda semana".
-- Convites ainda não usados ficam sem a data: o horário não é conhecido, e o profissional marca na ficha.
alter table public.invites
  add column next_session_time time,
  add column session_every_days smallint not null default 0 check (session_every_days in (0, 7, 14));
update public.invites set next_session_on = null where used_at is null;
alter table public.invites
  add constraint invites_session_pair check (used_at is not null or (next_session_on is null) = (next_session_time is null));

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
    insert into public.care_links (professional_id, patient_id, patient_name, consent_version,
                                   next_session_on, next_session_time, session_every_days)
    values (conv.professional_id, uid, conv.patient_name, p_consent_version,
            conv.next_session_on, coalesce(conv.next_session_time, '15:00'),
            case when conv.next_session_on is null then 7 else conv.session_every_days end)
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

-- Quem propôs a data foi o paciente: aceitar já vale como presença confirmada.
create or replace function public.answer_session_request(p_request uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.session_requests;
  l public.care_links;
  proxima date;
begin
  -- Vínculo primeiro, pedido depois: a mesma ordem de quem altera a sessão.
  select c.* into l
  from public.care_links c
  join public.session_requests s on s.care_link_id = c.id
  where s.id = p_request and c.professional_id = auth.uid() and c.status = 'active'
  for update of c;
  if l.id is null then
    raise exception 'pedido não encontrado' using errcode = '42501';
  end if;

  select * into r from public.session_requests where id = p_request and status = 'pending' for update;
  if r.id is null then
    raise exception 'pedido já respondido ou retirado' using errcode = '22023';
  end if;
  if p_accept and r.kind = 'reschedule' and r.proposed_on < public.my_today() then
    raise exception 'a data proposta já passou' using errcode = '22023';
  end if;

  update public.session_requests
  set status = (case when p_accept then 'accepted' else 'declined' end)::public.session_request_status, resolved_at = now()
  where id = r.id;

  if not p_accept then
    return;
  end if;

  if r.kind = 'reschedule' then
    update public.care_links
    set next_session_on = r.proposed_on,
        next_session_time = r.proposed_time,
        confirmed_on = r.proposed_on,
        confirmed_time = r.proposed_time,
        regular_session_on = case when l.session_every_days > 0 then coalesce(l.regular_session_on, l.next_session_on) end,
        regular_session_time = case when l.session_every_days > 0 then coalesce(l.regular_session_time, l.next_session_time) end
    where id = l.id;
  else
    -- Cancelada: passa para a próxima da repetição, no dia e horário habituais. Sem repetição, fica sem data.
    if l.session_every_days > 0 then
      proxima := coalesce(l.regular_session_on, l.next_session_on) + l.session_every_days;
      while proxima <= l.next_session_on or proxima < public.my_today() loop
        proxima := proxima + l.session_every_days;
      end loop;
    end if;
    update public.care_links
    set next_session_on = proxima,
        next_session_time = coalesce(l.regular_session_time, l.next_session_time),
        regular_session_on = null,
        regular_session_time = null
    where id = l.id;
  end if;
end;
$$;
