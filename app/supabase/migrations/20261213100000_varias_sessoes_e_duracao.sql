-- Várias sessões marcadas para o mesmo paciente, e a duração de cada coisa na agenda.
--
-- care_links.next_session_* continua sendo a PRÓXIMA, sempre a mais cedo: confirmar, pedir mudança e registrar
-- valem para ela. As outras já marcadas ficam em planned_sessions, sempre depois dela e uma por dia.
-- A repetição (toda semana, a cada 2) segue uma só sessão: a próxima ou, quando a próxima é avulsa
-- (next_is_extra), a linha da fila com is_series.

alter table public.care_links
  add column session_minutes smallint not null default 50 check (session_minutes between 5 and 480),
  add column next_is_extra boolean not null default false;

-- Só vale para o que tem horário. Antes, um compromisso ocupava a hora cheia em que começava.
alter table public.agenda_items add column minutes smallint not null default 60 check (minutes between 5 and 720);

create table public.planned_sessions (
  care_link_id uuid not null references public.care_links (id) on delete cascade,
  on_date      date not null,
  at_time      time not null,
  is_series    boolean not null default false,
  -- Dia e horário habituais, quando a sessão da repetição tinha sido remarcada só desta vez.
  regular_on   date,
  regular_time time,
  created_at   timestamptz not null default now(),
  primary key (care_link_id, on_date),
  check ((regular_on is null) = (regular_time is null)),
  check (is_series or regular_on is null)
);
create unique index planned_sessions_one_series on public.planned_sessions (care_link_id) where is_series;

alter table public.planned_sessions enable row level security;
revoke all on public.planned_sessions from anon, authenticated;
-- Só leitura: marcar e desmarcar passam pelas funções, que avisam o paciente.
grant select on public.planned_sessions to authenticated;
create policy planned_sessions_select on public.planned_sessions for select to authenticated
  using (public.owns_link(care_link_id) or public.is_link_patient(care_link_id));

-- A próxima é a mais cedo. Chamar depois de mudar a próxima, com o vínculo já travado.
create function public.settle_next_session(p_link uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  x public.planned_sessions;
begin
  select * into l from public.care_links where id = p_link;
  select * into x from public.planned_sessions where care_link_id = p_link order by on_date limit 1;
  if x.care_link_id is null or x.on_date > l.next_session_on then
    return;
  end if;
  if x.on_date = l.next_session_on then
    raise exception 'já há sessão neste dia' using errcode = '22000';
  end if;

  delete from public.planned_sessions where care_link_id = p_link and on_date = x.on_date;
  if l.next_session_on is not null then
    insert into public.planned_sessions (care_link_id, on_date, at_time, is_series, regular_on, regular_time)
    values (p_link, l.next_session_on, l.next_session_time, l.session_every_days > 0 and not l.next_is_extra,
            l.regular_session_on, l.regular_session_time);
  end if;
  update public.care_links
  set next_session_on = x.on_date, next_session_time = x.at_time,
      regular_session_on = x.regular_on, regular_session_time = x.regular_time,
      next_is_extra = session_every_days > 0 and not x.is_series
  where id = p_link;
end;
$$;

-- A próxima aconteceu, faltou ou foi cancelada: passa para a mais cedo entre a fila e a repetição.
-- Devolve o que mudou na fila, para desfazer.
create function public.advance_next_session(p_link uuid, p_after date)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  x public.planned_sessions;
  hoje date := public.my_today();
  base date;
  hora time;
  serie date;
  tirou jsonb;
  pos date;
  juntou boolean := false;
begin
  select * into l from public.care_links where id = p_link;

  if l.session_every_days > 0 then
    if not l.next_is_extra then
      base := coalesce(l.regular_session_on, l.next_session_on);
      hora := coalesce(l.regular_session_time, l.next_session_time);
    else
      select coalesce(regular_on, on_date), coalesce(regular_time, at_time) into base, hora
      from public.planned_sessions where care_link_id = p_link and is_series and on_date <= p_after;
    end if;
    if base is not null then
      serie := base + l.session_every_days;
      while serie <= p_after or serie < hoje loop
        serie := serie + l.session_every_days;
      end loop;
    end if;
  end if;

  with d as (delete from public.planned_sessions where care_link_id = p_link and on_date <= p_after returning *)
  select coalesce(jsonb_agg(to_jsonb(d)), '[]') into tirou from d;

  select * into x from public.planned_sessions where care_link_id = p_link order by on_date limit 1;
  if x.care_link_id is not null and (serie is null or x.on_date <= serie) then
    delete from public.planned_sessions where care_link_id = p_link and on_date = x.on_date;
    tirou := tirou || to_jsonb(x);
    if serie > x.on_date then
      pos := serie;
      juntou := exists (select 1 from public.planned_sessions where care_link_id = p_link and on_date = serie);
      -- Já havia uma avulsa neste dia: ela fica no lugar da repetição, com o horário dela, só desta vez.
      insert into public.planned_sessions (care_link_id, on_date, at_time, is_series)
      values (p_link, serie, hora, true)
      on conflict (care_link_id, on_date) do update
        set is_series = true, regular_on = excluded.on_date, regular_time = excluded.at_time;
    end if;
    update public.care_links
    set next_session_on = x.on_date, next_session_time = x.at_time,
        regular_session_on = case when x.on_date = serie then serie else x.regular_on end,
        regular_session_time = case when x.on_date = serie then hora else x.regular_time end,
        next_is_extra = session_every_days > 0 and not x.is_series and x.on_date is distinct from serie
    where id = p_link;
  else
    update public.care_links
    set next_session_on = serie,
        next_session_time = coalesce(hora, regular_session_time, next_session_time),
        regular_session_on = null, regular_session_time = null, next_is_extra = false
    where id = p_link;
  end if;

  return jsonb_build_object('removed', tirou, 'added', pos, 'merged', juntou);
end;
$$;
revoke execute on function public.settle_next_session(uuid), public.advance_next_session(uuid, date) from public, anon, authenticated;

-- Avisos: uma sessão a mais e uma a menos. E cada aviso de mudança só se junta ao anterior quando fala da mesma sessão.
alter table public.notices drop constraint notices_kind_check;
alter table public.notices add constraint notices_kind_check
  check (kind in ('session_set', 'session_added', 'session_removed', 'request_answered', 'sharing_ended'));
drop index public.notices_one_session_set;
create index notices_link_idx on public.notices (care_link_id) where read_at is null;

-- Marca, muda ou desmarca (p_on nulo) a próxima. Com a próxima avulsa, a repetição não muda por aqui.
drop function public.set_next_session(uuid, date, time, smallint);
create function public.set_next_session(p_link uuid, p_on date, p_time time, p_every smallint, p_minutes smallint default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  aviso public.notices;
  mudou boolean;
  hora time;
  habitual_cai boolean;
begin
  select * into l from public.care_links
  where id = p_link and professional_id = auth.uid() and status = 'active'
  for update;
  if l.id is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  if p_on is not null and (p_time is null or p_on < public.my_today() or p_every is null or p_every not in (0, 7, 14)) then
    raise exception 'sessão inválida' using errcode = '22023';
  end if;

  hora := coalesce(p_time, l.next_session_time);
  mudou := p_on is distinct from l.next_session_on or (p_on is not null and hora <> l.next_session_time);
  habitual_cai := mudou or p_every = 0;

  -- Data ou horário novos viram o habitual. Salvar sem mexer neles mantém uma remarcação "só desta vez".
  update public.care_links
  set next_session_on = p_on,
      next_session_time = hora,
      session_minutes = coalesce(p_minutes, session_minutes),
      session_every_days = case
        when next_is_extra then session_every_days
        when p_on is not null then p_every
        -- Desmarcar a da repetição encerra a repetição; as outras marcadas continuam.
        when exists (select 1 from public.planned_sessions where care_link_id = l.id) then 0
        else session_every_days end,
      next_is_extra = next_is_extra and p_on is not null,
      regular_session_on = case when habitual_cai then null else regular_session_on end,
      regular_session_time = case when habitual_cai then null else regular_session_time end
  where id = l.id;
  perform public.settle_next_session(l.id);

  if not mudou then
    return;
  end if;

  -- O aviso ainda não visto que trouxe a sessão até aqui, se houver.
  select * into aviso from public.notices
  where care_link_id = l.id and kind = 'session_set' and read_at is null
    and (data ->> 'to_on')::date is not distinct from l.next_session_on
    and (l.next_session_on is null or (data ->> 'to_time')::time = l.next_session_time)
  order by created_at desc limit 1
  for update;
  if aviso.id is null then
    insert into public.notices (user_id, care_link_id, kind, data)
    values (l.patient_id, l.id, 'session_set', jsonb_build_object(
      'from_on', l.next_session_on, 'from_time', case when l.next_session_on is not null then l.next_session_time end,
      'to_on', p_on, 'to_time', case when p_on is not null then hora end));
  elsif (aviso.data ->> 'from_on')::date is not distinct from p_on
    and (p_on is null or (aviso.data ->> 'from_time')::time = hora) then
    -- Voltou ao que a pessoa já conhecia: não há o que avisar.
    delete from public.notices where id = aviso.id;
  else
    update public.notices
    set data = aviso.data || jsonb_build_object('to_on', p_on, 'to_time', case when p_on is not null then hora end),
        created_at = now()
    where id = aviso.id;
  end if;
end;
$$;

-- Mais uma sessão marcada, sem mexer nas outras. Se for a mais cedo, passa a ser a próxima.
create function public.add_session(p_link uuid, p_on date, p_time time)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  s public.planned_sessions;
  serie date;
  habitual date;
begin
  select * into l from public.care_links
  where id = p_link and professional_id = auth.uid() and status = 'active'
  for update;
  if l.id is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  if p_on is null or p_time is null or p_on < public.my_today() or p_on > public.my_today() + 366 then
    raise exception 'sessão inválida' using errcode = '22023';
  end if;
  if l.next_session_on is null then
    perform public.set_next_session(p_link, p_on, p_time, 0::smallint);
    return;
  end if;

  -- Um dia, uma sessão: conta também a que a repetição já prevê.
  if l.session_every_days > 0 then
    if l.next_is_extra then
      select * into s from public.planned_sessions where care_link_id = l.id and is_series;
      serie := s.on_date;
      habitual := coalesce(s.regular_on, s.on_date);
    else
      serie := l.next_session_on;
      habitual := coalesce(l.regular_session_on, l.next_session_on);
    end if;
  end if;
  if p_on = l.next_session_on
     or exists (select 1 from public.planned_sessions where care_link_id = l.id and on_date = p_on)
     or (p_on > serie and mod(p_on - habitual, l.session_every_days) = 0) then
    raise exception 'já há sessão neste dia' using errcode = '22000';
  end if;
  if (select count(*) from public.planned_sessions where care_link_id = l.id) >= 60 then
    raise exception 'sessões demais' using errcode = '54000';
  end if;
  -- Passar à frente da próxima derrubaria em silêncio o pedido que o paciente fez sobre ela.
  if p_on < l.next_session_on
     and exists (select 1 from public.session_requests where care_link_id = l.id and status = 'pending') then
    raise exception 'há um pedido em aberto' using errcode = '55000';
  end if;

  insert into public.planned_sessions (care_link_id, on_date, at_time) values (l.id, p_on, p_time);
  perform public.settle_next_session(l.id);
  insert into public.notices (user_id, care_link_id, kind, data)
  values (l.patient_id, l.id, 'session_added', jsonb_build_object('to_on', p_on, 'to_time', p_time));
end;
$$;

-- Desmarca uma das outras. A próxima se desmarca por set_next_session.
create function public.remove_session(p_link uuid, p_on date)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  x public.planned_sessions;
begin
  select * into l from public.care_links
  where id = p_link and professional_id = auth.uid() and status = 'active'
  for update;
  if l.id is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  delete from public.planned_sessions where care_link_id = l.id and on_date = p_on returning * into x;
  if x.care_link_id is null then
    raise exception 'sessão não encontrada' using errcode = '22023';
  end if;
  if x.is_series then
    update public.care_links set session_every_days = 0, next_is_extra = false where id = l.id;
  end if;

  -- O paciente ainda não tinha visto que ela existia: some o aviso, e não há o que avisar.
  delete from public.notices
  where care_link_id = l.id and kind = 'session_added' and read_at is null
    and (data ->> 'to_on')::date = x.on_date and (data ->> 'to_time')::time = x.at_time;
  if not found then
    insert into public.notices (user_id, care_link_id, kind, data)
    values (l.patient_id, l.id, 'session_removed', jsonb_build_object('from_on', x.on_date, 'from_time', x.at_time));
  end if;
end;
$$;

revoke execute on function public.set_next_session(uuid, date, time, smallint, smallint),
  public.add_session(uuid, date, time), public.remove_session(uuid, date) from public, anon;
grant execute on function public.set_next_session(uuid, date, time, smallint, smallint),
  public.add_session(uuid, date, time), public.remove_session(uuid, date) to authenticated;

-- Igual à anterior, com a fila.
create or replace function public.record_session(p_link uuid, p_on date, p_time time, p_outcome public.session_outcome)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  depois public.care_links;
  hoje date := public.my_today();
  hora time;
  fila jsonb;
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
  hora := coalesce(p_time,
    case when l.next_session_on = p_on then l.next_session_time end,
    (select at_time from public.planned_sessions where care_link_id = l.id and on_date = p_on));

  if l.next_session_on <= p_on then
    fila := public.advance_next_session(l.id, p_on);
    select * into depois from public.care_links where id = l.id;
    mudanca := fila || jsonb_build_object(
      'from_on', l.next_session_on, 'from_time', l.next_session_time, 'from_extra', l.next_is_extra,
      'regular_on', l.regular_session_on, 'regular_time', l.regular_session_time,
      'to_on', depois.next_session_on, 'to_time', depois.next_session_time, 'to_extra', depois.next_is_extra);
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

create or replace function public.undo_session(p_link uuid, p_on date)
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

  -- A agenda já mudou de novo depois do registro: fica como está.
  if m is null
     or l.next_session_on is distinct from (m ->> 'to_on')::date
     or l.next_session_time <> (m ->> 'to_time')::time
     or l.next_is_extra <> coalesce((m ->> 'to_extra')::boolean, false) then
    return;
  end if;

  if (m ->> 'merged')::boolean then
    update public.planned_sessions set is_series = false, regular_on = null, regular_time = null
    where care_link_id = l.id and on_date = (m ->> 'added')::date;
  else
    delete from public.planned_sessions where care_link_id = l.id and on_date = (m ->> 'added')::date and is_series;
  end if;
  insert into public.planned_sessions (care_link_id, on_date, at_time, is_series, regular_on, regular_time)
  select l.id, r.on_date, r.at_time, r.is_series and l.session_every_days > 0,
         case when l.session_every_days > 0 then r.regular_on end, case when l.session_every_days > 0 then r.regular_time end
  from jsonb_populate_recordset(null::public.planned_sessions, coalesce(m -> 'removed', '[]')) r
  on conflict do nothing;
  update public.care_links
  set next_session_on = (m ->> 'from_on')::date,
      next_session_time = (m ->> 'from_time')::time,
      regular_session_on = (m ->> 'regular_on')::date,
      regular_session_time = (m ->> 'regular_time')::time,
      next_is_extra = coalesce((m ->> 'from_extra')::boolean, false) and session_every_days > 0
  where id = l.id;
end;
$$;

-- O paciente não propõe um dia em que já tem sessão.
create or replace function public.request_session_change(
  p_link uuid, p_kind public.session_request_kind, p_on date default null, p_time time default null)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  novo uuid;
begin
  select * into l from public.care_links
  where id = p_link and patient_id = auth.uid() and status = 'active'
  for update;
  if l.id is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  if l.next_session_on is null or l.next_session_on < public.my_today() then
    raise exception 'não há sessão futura' using errcode = '22023';
  end if;
  if p_kind = 'reschedule' then
    if p_on is null or p_time is null or p_on < public.my_today() or p_on > public.my_today() + 180
       or (p_on = l.next_session_on and p_time = l.next_session_time) then
      raise exception 'data proposta inválida' using errcode = '22023';
    end if;
    if exists (select 1 from public.planned_sessions where care_link_id = l.id and on_date = p_on) then
      raise exception 'já há sessão neste dia' using errcode = '22000';
    end if;
  end if;

  insert into public.session_requests (care_link_id, kind, session_on, session_time, proposed_on, proposed_time)
  values (p_link, p_kind, l.next_session_on, l.next_session_time,
          case when p_kind = 'reschedule' then p_on end,
          case when p_kind = 'reschedule' then p_time end)
  returning id into novo;
  return novo;
end;
$$;

create or replace function public.answer_session_request(p_request uuid, p_accept boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.session_requests;
  l public.care_links;
  guarda boolean;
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

  if r.kind = 'cancel' then
    perform public.advance_next_session(l.id, l.next_session_on);
    return;
  end if;

  -- Quem propôs a data foi o paciente: aceitar já vale como presença confirmada.
  guarda := l.session_every_days > 0 and not l.next_is_extra;
  update public.care_links
  set next_session_on = r.proposed_on,
      next_session_time = r.proposed_time,
      confirmed_on = r.proposed_on,
      confirmed_time = r.proposed_time,
      regular_session_on = case when guarda then coalesce(l.regular_session_on, l.next_session_on) end,
      regular_session_time = case when guarda then coalesce(l.regular_session_time, l.next_session_time) end
  where id = l.id;
  -- Com outra sessão marcada antes da nova data, é ela a próxima. No mesmo dia, o erro desfaz tudo.
  perform public.settle_next_session(l.id);
end;
$$;

-- Vínculo encerrado: a fila vai embora com a agenda.
create or replace function public.notice_sharing_ended()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  delete from public.planned_sessions where care_link_id = new.id;
  -- O que havia sobre a agenda deste vínculo perdeu o sentido.
  delete from public.notices where care_link_id = new.id and read_at is null;
  if new.ended_by = 'professional' then
    insert into public.notices (user_id, care_link_id, kind) values (new.patient_id, new.id, 'sharing_ended');
  end if;
  return new;
end;
$$;
