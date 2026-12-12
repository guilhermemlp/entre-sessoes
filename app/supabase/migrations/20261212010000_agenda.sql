-- Agenda: o paciente pede para remarcar ou cancelar; a data só muda quando o profissional aceita.

-- Dia e horário habituais, guardados quando uma sessão é remarcada só desta vez.
-- Sem isso, mudar uma sexta para terça levaria todas as seguintes para terça.
alter table public.care_links
  add column regular_session_on date,
  add column regular_session_time time,
  add constraint care_links_regular_pair check ((regular_session_on is null) = (regular_session_time is null));

grant update (regular_session_on, regular_session_time) on public.care_links to authenticated;

create type public.session_request_kind as enum ('reschedule', 'cancel');
-- superseded: a sessão mudou por outro caminho antes da resposta, e o pedido perdeu o sentido.
create type public.session_request_status as enum ('pending', 'accepted', 'declined', 'withdrawn', 'superseded');

create table public.session_requests (
  id            uuid primary key default gen_random_uuid(),
  care_link_id  uuid not null references public.care_links (id) on delete cascade,
  kind          public.session_request_kind not null,
  -- A sessão a que o pedido se refere.
  session_on    date not null,
  session_time  time not null,
  proposed_on   date,
  proposed_time time,
  status        public.session_request_status not null default 'pending',
  created_at    timestamptz not null default now(),
  resolved_at   timestamptz,
  check ((kind = 'reschedule') = (proposed_on is not null and proposed_time is not null)),
  check ((status = 'pending') = (resolved_at is null))
);

create unique index session_requests_one_pending on public.session_requests (care_link_id) where status = 'pending';
create index session_requests_link_idx on public.session_requests (care_link_id, created_at desc);

alter table public.session_requests enable row level security;
revoke all on public.session_requests from anon, authenticated;
-- Só leitura: criar, retirar e responder passam pelas funções abaixo.
grant select on public.session_requests to authenticated;

create policy session_requests_select on public.session_requests for select to authenticated
  using (public.owns_link(care_link_id) or public.is_link_patient(care_link_id));

-- Sessão alterada, desmarcada ou vínculo encerrado: o pedido em aberto deixa de valer.
create or replace function public.supersede_session_requests()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.session_requests
  set status = 'superseded', resolved_at = now()
  where care_link_id = new.id and status = 'pending';
  return new;
end;
$$;

create trigger care_links_supersede_requests
  after update on public.care_links
  for each row
  when (old.next_session_on is distinct from new.next_session_on
     or old.next_session_time is distinct from new.next_session_time
     or old.status is distinct from new.status)
  execute function public.supersede_session_requests();

-- Hoje no fuso da pessoa que está chamando.
create or replace function public.my_today()
returns date
language sql
stable
security definer
set search_path = ''
as $$
  select (now() at time zone coalesce((select timezone from public.profiles where id = auth.uid()), 'America/Sao_Paulo'))::date;
$$;

-- O paciente pede. Um pedido em aberto por vez.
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
  end if;

  insert into public.session_requests (care_link_id, kind, session_on, session_time, proposed_on, proposed_time)
  values (p_link, p_kind, l.next_session_on, l.next_session_time,
          case when p_kind = 'reschedule' then p_on end,
          case when p_kind = 'reschedule' then p_time end)
  returning id into novo;
  return novo;
end;
$$;

create or replace function public.withdraw_session_request(p_request uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.session_requests r
  set status = 'withdrawn', resolved_at = now()
  where r.id = p_request and r.status = 'pending' and public.is_link_patient(r.care_link_id);
  if not found then
    raise exception 'pedido não encontrado' using errcode = '42501';
  end if;
end;
$$;

-- O profissional responde. Aceitar muda a próxima sessão na mesma transação.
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

revoke execute on function public.supersede_session_requests() from public, anon, authenticated;
revoke execute on function public.my_today(),
  public.request_session_change(uuid, public.session_request_kind, date, time),
  public.withdraw_session_request(uuid), public.answer_session_request(uuid, boolean) from public, anon;
grant execute on function public.my_today(),
  public.request_session_change(uuid, public.session_request_kind, date, time),
  public.withdraw_session_request(uuid), public.answer_session_request(uuid, boolean) to authenticated;
