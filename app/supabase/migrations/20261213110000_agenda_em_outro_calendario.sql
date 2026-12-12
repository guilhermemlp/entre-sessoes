-- A agenda do profissional em outro calendário (Google, Apple, Outlook), por um endereço secreto que o calendário lê.
-- Só leitura. Quem tem o endereço vê os horários, então nada que identifique o paciente sai daqui:
-- o padrão é "Sessão", com as iniciais só se o profissional quiser. Títulos de compromissos também não saem.

create table public.calendar_feeds (
  professional_id uuid primary key references public.profiles (id) on delete cascade,
  -- Só a impressão do endereço: quem ler o banco não consegue abrir a agenda.
  token_hash      text not null unique,
  initials        boolean not null default false,
  created_at      timestamptz not null default now(),
  -- Quando um calendário buscou a agenda pela última vez.
  read_at         timestamptz
);

alter table public.calendar_feeds enable row level security;
revoke all on public.calendar_feeds from anon, authenticated;
grant select (professional_id, initials, created_at, read_at), delete on public.calendar_feeds to authenticated;
create policy calendar_feeds_select on public.calendar_feeds for select to authenticated using (professional_id = (select auth.uid()));
create policy calendar_feeds_delete on public.calendar_feeds for delete to authenticated using (professional_id = (select auth.uid()));

-- Cria o endereço, ou troca por um novo: o anterior para de funcionar. O valor só é mostrado agora.
create function public.create_calendar_feed(p_initials boolean)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  segredo text := encode(extensions.gen_random_bytes(24), 'hex');
begin
  if not public.is_professional() then
    raise exception 'só para profissionais' using errcode = '42501';
  end if;
  insert into public.calendar_feeds (professional_id, token_hash, initials)
  values (auth.uid(), encode(sha256(convert_to(segredo, 'UTF8')), 'hex'), coalesce(p_initials, false))
  on conflict (professional_id) do update
    set token_hash = excluded.token_hash, initials = excluded.initials, created_at = now(), read_at = null;
  return segredo;
end;
$$;

-- Lida sem login, pelo calendário. Nulo: endereço desconhecido ou desligado.
create function public.calendar_feed(p_token text)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  f public.calendar_feeds;
  fuso text;
  hoje date;
begin
  update public.calendar_feeds set read_at = now()
  where token_hash = encode(sha256(convert_to(coalesce(p_token, ''), 'UTF8')), 'hex')
  returning * into f;
  if f.professional_id is null then
    return null;
  end if;
  fuso := coalesce((select timezone from public.profiles where id = f.professional_id), 'America/Sao_Paulo');
  hoje := (now() at time zone fuso)::date;

  return jsonb_build_object(
    'timezone', fuso,
    'links', coalesce((
      select jsonb_agg(jsonb_build_object(
        'key', md5(l.id::text),
        'initials', case when f.initials then (
          select upper(left(p[1], 1)) || '.' || case when cardinality(p) > 1 then ' ' || upper(left(p[cardinality(p)], 1)) || '.' else '' end
          from regexp_split_to_array(btrim(l.patient_name), '\s+') p) end,
        'next_session_on', l.next_session_on, 'next_session_time', l.next_session_time,
        'session_every_days', l.session_every_days, 'session_minutes', l.session_minutes,
        'regular_session_on', l.regular_session_on, 'regular_session_time', l.regular_session_time,
        'next_is_extra', l.next_is_extra,
        'planned_sessions', coalesce((
          select jsonb_agg(jsonb_build_object('on_date', s.on_date, 'at_time', s.at_time, 'is_series', s.is_series,
                                              'regular_on', s.regular_on, 'regular_time', s.regular_time) order by s.on_date)
          from public.planned_sessions s where s.care_link_id = l.id), '[]')))
      from public.care_links l
      where l.professional_id = f.professional_id and l.status = 'active' and l.next_session_on is not null), '[]'),
    'items', coalesce((
      select jsonb_agg(jsonb_build_object('key', md5(i.id::text), 'on_date', i.on_date, 'at_time', i.at_time, 'minutes', i.minutes))
      from public.agenda_items i
      where i.professional_id = f.professional_id and i.at_time is not null and i.on_date between hoje - 30 and hoje + 366), '[]'));
end;
$$;

revoke execute on function public.create_calendar_feed(boolean), public.calendar_feed(text) from public, anon;
grant execute on function public.create_calendar_feed(boolean) to authenticated;
grant execute on function public.calendar_feed(text) to anon, authenticated;
