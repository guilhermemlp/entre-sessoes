-- Avisos: o que mudou por ação da outra pessoa e quem recebe precisa saber.
-- Antes, o profissional mudava o horário e o paciente só descobria se reparasse na data.

create table public.notices (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid not null references public.profiles (id) on delete cascade,
  care_link_id uuid not null references public.care_links (id) on delete cascade,
  -- session_set: a próxima sessão foi marcada, mudada ou desmarcada. request_answered: o pedido foi respondido.
  kind         text not null check (kind in ('session_set', 'request_answered', 'sharing_ended')),
  -- Só datas e horários da agenda. Nunca conteúdo de registro, assunto ou mensagem.
  data         jsonb not null default '{}',
  created_at   timestamptz not null default now(),
  read_at      timestamptz
);

create index notices_user_idx on public.notices (user_id, created_at desc) where read_at is null;
-- Várias mudanças antes de a pessoa ver viram um aviso só: do que ela conhecia para o que vale agora.
create unique index notices_one_session_set on public.notices (care_link_id) where kind = 'session_set' and read_at is null;

alter table public.notices enable row level security;
revoke all on public.notices from anon, authenticated;
grant select on public.notices to authenticated;
grant update (read_at) on public.notices to authenticated;
create policy notices_select_own on public.notices for select to authenticated using (user_id = (select auth.uid()));
create policy notices_update_own on public.notices for update to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

-- O profissional marca, muda ou desmarca (p_on nulo) a próxima sessão, e o paciente é avisado.
create function public.set_next_session(p_link uuid, p_on date, p_time time, p_every smallint)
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

  -- Data ou horário novos viram o habitual. Salvar sem mexer neles mantém uma remarcação "só desta vez".
  update public.care_links
  set next_session_on = p_on,
      next_session_time = hora,
      session_every_days = case when p_on is null then session_every_days else p_every end,
      regular_session_on = case when mudou or p_every = 0 then null else regular_session_on end,
      regular_session_time = case when mudou or p_every = 0 then null else regular_session_time end
  where id = l.id;

  if not mudou then
    return;
  end if;

  select * into aviso from public.notices
  where care_link_id = l.id and kind = 'session_set' and read_at is null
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
revoke execute on function public.set_next_session(uuid, date, time, smallint) from public, anon;
grant execute on function public.set_next_session(uuid, date, time, smallint) to authenticated;

create function public.notice_request_answered()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.notices (user_id, care_link_id, kind, data)
  select l.patient_id, l.id, 'request_answered', jsonb_build_object(
    'request', new.kind, 'accepted', new.status = 'accepted',
    'from_on', new.session_on, 'from_time', new.session_time, 'to_on', new.proposed_on, 'to_time', new.proposed_time)
  from public.care_links l where l.id = new.care_link_id;
  return new;
end;
$$;
create trigger session_requests_notice
  after update on public.session_requests
  for each row
  when (old.status = 'pending' and new.status in ('accepted', 'declined'))
  execute function public.notice_request_answered();

create function public.notice_sharing_ended()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  -- O que havia sobre a agenda deste vínculo perdeu o sentido.
  delete from public.notices where care_link_id = new.id and read_at is null;
  if new.ended_by = 'professional' then
    insert into public.notices (user_id, care_link_id, kind) values (new.patient_id, new.id, 'sharing_ended');
  end if;
  return new;
end;
$$;
create trigger care_links_ended_notice
  after update on public.care_links
  for each row
  when (old.status = 'active' and new.status = 'ended')
  execute function public.notice_sharing_ended();

revoke execute on function public.notice_request_answered(), public.notice_sharing_ended() from public, anon, authenticated;

-- A próxima sessão e as sessões registradas só mudam pelas funções, que avisam e guardam o que é preciso para desfazer.
revoke update (next_session_on, next_session_time, session_every_days, regular_session_on, regular_session_time)
  on public.care_links from authenticated;
revoke insert, delete on public.sessions from authenticated;
drop policy links_update on public.care_links;
drop policy sessions_insert on public.sessions;
drop policy sessions_delete on public.sessions;
