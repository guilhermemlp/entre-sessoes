-- Registro diário, perguntas, anotações, vínculo, consentimento e sessões.
-- Modelo mínimo do doc 13, seção 8, com os nomes do doc 03. Telas e comportamento: prototipo/index.html.

create extension if not exists pgcrypto with schema extensions;

create type public.variable_kind as enum ('hours', 'scale3', 'scale5', 'yes_no', 'medication');
create type public.note_kind as enum ('session', 'private', 'day');
create type public.link_status as enum ('active', 'ended');
create type public.share_category as enum ('daily_records', 'session_notes', 'day_phrase');

-- Catálogo de perguntas -------------------------------------------------------
-- owner_id nulo = núcleo do sistema. Com dono = lista própria do profissional.

create table public.variable_definitions (
  id                 uuid primary key default gen_random_uuid(),
  owner_id           uuid references public.profiles (id) on delete cascade,
  key                text not null check (key ~ '^[a-z0-9_]{1,40}$'),
  kind               public.variable_kind not null,
  is_core            boolean not null default false,
  sort_order         smallint not null default 100,
  archived_at        timestamptz,
  current_version_id uuid,
  created_at         timestamptz not null default now(),
  unique nulls not distinct (owner_id, key)
);

-- Uma versão já usada nunca muda; editar o texto cria versão nova (D-011).
create table public.scale_versions (
  id                     uuid primary key default gen_random_uuid(),
  variable_definition_id uuid not null references public.variable_definitions (id) on delete cascade,
  version                integer not null,
  label                  text not null check (char_length(label) between 1 and 120),
  short_label            text check (char_length(short_label) between 1 and 40),
  low_label              text,
  high_label             text,
  anchors                text[],
  valid_from             timestamptz not null default now(),
  unique (variable_definition_id, version)
);

alter table public.variable_definitions
  add constraint variable_definitions_current_version_fk
  foreign key (current_version_id) references public.scale_versions (id) deferrable initially deferred;

-- Faixa válida de cada tipo.
create or replace function public.kind_accepts(k public.variable_kind, v smallint)
returns boolean
language sql
immutable
set search_path = ''
as $$
  select case k
    when 'hours' then v between 0 and 14
    when 'scale3' then v between 1 and 3
    when 'scale5' then v between 1 and 5
    when 'yes_no' then v between 0 and 1
    when 'medication' then v between 1 and 3 -- 1 tomei, 2 esqueci, 3 não uso
  end;
$$;

-- Registro diário -------------------------------------------------------------

create table public.daily_records (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  record_date date not null,
  timezone    text not null default 'America/Sao_Paulo',
  -- Quando foi preenchido pela primeira vez (D-007). Registro 2+ dias depois aparece marcado.
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now(),
  unique (user_id, record_date)
);

create trigger daily_records_updated_at
  before update on public.daily_records
  for each row execute function public.set_updated_at();

create table public.metric_entries (
  daily_record_id        uuid not null references public.daily_records (id) on delete cascade,
  variable_definition_id uuid not null references public.variable_definitions (id),
  user_id                uuid not null references public.profiles (id) on delete cascade,
  scale_version_id       uuid not null references public.scale_versions (id),
  value_numeric          smallint not null,
  created_at             timestamptz not null default now(),
  updated_at             timestamptz not null default now(),
  primary key (daily_record_id, variable_definition_id)
);

create index metric_entries_user_idx on public.metric_entries (user_id);

create trigger metric_entries_updated_at
  before update on public.metric_entries
  for each row execute function public.set_updated_at();

-- Confere o valor pela faixa do tipo e se a versão é da mesma pergunta.
create or replace function public.check_metric_entry()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  k public.variable_kind;
begin
  select v.kind into k
  from public.variable_definitions v
  join public.scale_versions s on s.variable_definition_id = v.id
  where v.id = new.variable_definition_id and s.id = new.scale_version_id;

  if k is null then
    raise exception 'versão de escala não pertence à pergunta' using errcode = '23514';
  end if;
  if not public.kind_accepts(k, new.value_numeric) then
    raise exception 'valor fora da escala' using errcode = '23514';
  end if;
  return new;
end;
$$;

create trigger metric_entries_check
  before insert or update on public.metric_entries
  for each row execute function public.check_metric_entry();

-- Histórico de correções (D-009). Excluir o registro exclui as revisões.
create table public.record_revisions (
  id              bigint generated always as identity primary key,
  table_name      text not null,
  daily_record_id uuid not null references public.daily_records (id) on delete cascade,
  user_id         uuid not null references public.profiles (id) on delete cascade,
  previous_value  jsonb not null,
  changed_at      timestamptz not null default now()
);

create or replace function public.log_metric_revision()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if tg_op = 'UPDATE' and old.value_numeric is not distinct from new.value_numeric then
    return new;
  end if;
  -- Apagar o dia inteiro apaga as revisões junto; não há o que registrar.
  if tg_op = 'DELETE' and not exists (select 1 from public.daily_records where id = old.daily_record_id) then
    return old;
  end if;
  insert into public.record_revisions (table_name, daily_record_id, user_id, previous_value)
  values ('metric_entries', old.daily_record_id, old.user_id,
          jsonb_build_object('variable_definition_id', old.variable_definition_id,
                             'scale_version_id', old.scale_version_id,
                             'value_numeric', old.value_numeric,
                             'updated_at', old.updated_at));
  return coalesce(new, old);
end;
$$;

create trigger metric_entries_revision
  after update or delete on public.metric_entries
  for each row execute function public.log_metric_revision();

-- Anotações: "para a sessão", "só para mim" e a frase do dia ("algo marcou o dia?").
-- "Só para mim" é separado no banco, não só na tela (doc 13, passo 6).
create table public.notes (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid not null references public.profiles (id) on delete cascade,
  kind        public.note_kind not null,
  record_date date not null,
  body        text not null check (char_length(body) between 1 and 1000),
  created_at  timestamptz not null default now(),
  updated_at  timestamptz not null default now()
);

create unique index notes_one_day_phrase on public.notes (user_id, record_date) where kind = 'day';
create index notes_user_idx on public.notes (user_id, record_date);

create trigger notes_updated_at
  before update on public.notes
  for each row execute function public.set_updated_at();

-- Vínculo, consentimento e sessões -------------------------------------------

create table public.care_links (
  id                 uuid primary key default gen_random_uuid(),
  professional_id    uuid not null references public.profiles (id) on delete cascade,
  patient_id         uuid not null references public.profiles (id) on delete cascade,
  patient_name       text not null check (char_length(patient_name) between 1 and 80),
  status             public.link_status not null default 'active',
  consent_version    text not null,
  consented_at       timestamptz not null default now(),
  ended_at           timestamptz,
  next_session_on    date,
  next_session_time  time not null default '15:00',
  session_every_days smallint not null default 7 check (session_every_days in (0, 7, 14)),
  created_at         timestamptz not null default now(),
  updated_at         timestamptz not null default now(),
  check (professional_id <> patient_id)
);

create unique index care_links_one_active on public.care_links (professional_id, patient_id) where status = 'active';
create index care_links_patient_idx on public.care_links (patient_id) where status = 'active';

create trigger care_links_updated_at
  before update on public.care_links
  for each row execute function public.set_updated_at();

-- O que o profissional vê, desde quando, e a revogação (doc 03, seção 8).
create table public.share_grants (
  id           uuid primary key default gen_random_uuid(),
  care_link_id uuid not null references public.care_links (id) on delete cascade,
  category     public.share_category not null,
  granted_at   timestamptz not null default now(),
  revoked_at   timestamptz,
  unique (care_link_id, category)
);

create table public.sessions (
  id           uuid primary key default gen_random_uuid(),
  care_link_id uuid not null references public.care_links (id) on delete cascade,
  held_on      date not null,
  created_at   timestamptz not null default now(),
  unique (care_link_id, held_on)
);

-- Quais perguntas extras cada paciente responde, desde quando.
create table public.link_questions (
  care_link_id           uuid not null references public.care_links (id) on delete cascade,
  variable_definition_id uuid not null references public.variable_definitions (id) on delete cascade,
  enabled_at             timestamptz not null default now(),
  disabled_at            timestamptz,
  primary key (care_link_id, variable_definition_id)
);

create table public.invites (
  id              uuid primary key default gen_random_uuid(),
  token           text not null unique default encode(extensions.gen_random_bytes(18), 'hex'),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  patient_name    text not null check (char_length(patient_name) between 1 and 80),
  next_session_on date,
  question_ids    uuid[] not null default '{}',
  created_at      timestamptz not null default now(),
  expires_at      timestamptz not null default now() + interval '14 days',
  used_at         timestamptz,
  used_by         uuid references public.profiles (id) on delete set null,
  canceled_at     timestamptz
);

-- Leituras do profissional, concessões e revogações. Sem conteúdo clínico.
create table public.audit_logs (
  id           bigint generated always as identity primary key,
  actor_id     uuid references public.profiles (id) on delete set null,
  action       text not null check (action in ('read_summary', 'link_created', 'link_ended', 'grant_revoked')),
  patient_id   uuid references public.profiles (id) on delete cascade,
  care_link_id uuid references public.care_links (id) on delete set null,
  created_at   timestamptz not null default now()
);

-- Funções de acesso (usadas pela RLS) ----------------------------------------

create or replace function public.is_professional()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.profiles where id = auth.uid() and role = 'professional');
$$;

-- O profissional atual pode ver esta categoria de dados desta pessoa?
create or replace function public.can_view(p_patient uuid, p_category public.share_category)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.care_links l
    join public.share_grants g on g.care_link_id = l.id
    where l.professional_id = auth.uid()
      and l.patient_id = p_patient
      and l.status = 'active'
      and g.category = p_category
      and g.revoked_at is null
  );
$$;

create or replace function public.owns_link(p_link uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.care_links where id = p_link and professional_id = auth.uid());
$$;

create or replace function public.is_link_patient(p_link uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (select 1 from public.care_links where id = p_link and patient_id = auth.uid());
$$;

-- A pessoa vê esta pergunta? Núcleo, dela mesma, ligada ao seu vínculo,
-- ou (profissional) respondida por um paciente que compartilha com ele.
create or replace function public.can_see_variable(p_var uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.variable_definitions v
    where v.id = p_var and (v.owner_id is null or v.owner_id = auth.uid())
  ) or exists (
    select 1
    from public.link_questions q
    join public.care_links l on l.id = q.care_link_id
    where q.variable_definition_id = p_var and l.patient_id = auth.uid()
  );
$$;

revoke execute on function public.is_professional(), public.can_view(uuid, public.share_category),
  public.owns_link(uuid), public.is_link_patient(uuid), public.can_see_variable(uuid) from public, anon;
grant execute on function public.is_professional(), public.can_view(uuid, public.share_category),
  public.owns_link(uuid), public.is_link_patient(uuid), public.can_see_variable(uuid) to authenticated;

-- RLS -------------------------------------------------------------------------

alter table public.variable_definitions enable row level security;
alter table public.scale_versions enable row level security;
alter table public.daily_records enable row level security;
alter table public.metric_entries enable row level security;
alter table public.record_revisions enable row level security;
alter table public.notes enable row level security;
alter table public.care_links enable row level security;
alter table public.share_grants enable row level security;
alter table public.sessions enable row level security;
alter table public.link_questions enable row level security;
alter table public.invites enable row level security;
alter table public.audit_logs enable row level security;

revoke all on public.variable_definitions, public.scale_versions, public.daily_records, public.metric_entries,
  public.record_revisions, public.notes, public.care_links, public.share_grants, public.sessions,
  public.link_questions, public.invites, public.audit_logs from anon, authenticated;

grant select on public.variable_definitions to authenticated;
grant update (archived_at) on public.variable_definitions to authenticated;
grant select on public.scale_versions to authenticated;
grant select, insert, update, delete on public.daily_records to authenticated;
grant select, insert, update, delete on public.metric_entries to authenticated;
grant select on public.record_revisions to authenticated;
grant select, insert, update, delete on public.notes to authenticated;
grant select on public.care_links to authenticated;
grant update (next_session_on, next_session_time, session_every_days) on public.care_links to authenticated;
grant select on public.share_grants to authenticated;
grant select, insert, delete on public.sessions to authenticated;
grant select, insert on public.link_questions to authenticated;
grant update (disabled_at, enabled_at) on public.link_questions to authenticated;
grant select, insert on public.invites to authenticated;
grant update (canceled_at) on public.invites to authenticated;
grant select on public.audit_logs to authenticated;

-- Perguntas: núcleo para todos; lista própria do profissional; paciente vê as que responde.
-- Profissional também vê as perguntas que seus pacientes responderam (para o resumo).
create policy variables_select on public.variable_definitions for select to authenticated
  using (public.can_see_variable(id));
create policy variables_update on public.variable_definitions for update to authenticated
  using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

create policy versions_select on public.scale_versions for select to authenticated
  using (public.can_see_variable(variable_definition_id));

-- Registro: a pessoa faz tudo no seu; o profissional só lê, se ela compartilhou.
create policy records_own on public.daily_records for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy records_professional on public.daily_records for select to authenticated
  using (public.can_view(user_id, 'daily_records'));

create policy entries_own on public.metric_entries for all to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid())
              and exists (select 1 from public.daily_records r
                          where r.id = daily_record_id and r.user_id = (select auth.uid()))
              and public.can_see_variable(variable_definition_id));
create policy entries_professional on public.metric_entries for select to authenticated
  using (public.can_view(user_id, 'daily_records'));

create policy revisions_own on public.record_revisions for select to authenticated
  using (user_id = (select auth.uid()));

-- Anotações: "só para mim" nunca sai daqui.
create policy notes_own on public.notes for all to authenticated
  using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy notes_professional on public.notes for select to authenticated
  using ((kind = 'session' and public.can_view(user_id, 'session_notes'))
      or (kind = 'day' and public.can_view(user_id, 'day_phrase')));

-- Vínculo: os dois lados veem; só o profissional mexe na agenda.
create policy links_select on public.care_links for select to authenticated
  using (professional_id = (select auth.uid()) or patient_id = (select auth.uid()));
create policy links_update on public.care_links for update to authenticated
  using (professional_id = (select auth.uid()) and status = 'active')
  with check (professional_id = (select auth.uid()));

create policy grants_select on public.share_grants for select to authenticated
  using (public.owns_link(care_link_id) or public.is_link_patient(care_link_id));

create policy sessions_select on public.sessions for select to authenticated
  using (public.owns_link(care_link_id) or public.is_link_patient(care_link_id));
create policy sessions_insert on public.sessions for insert to authenticated
  with check (public.owns_link(care_link_id));
create policy sessions_delete on public.sessions for delete to authenticated
  using (public.owns_link(care_link_id));

create policy link_questions_select on public.link_questions for select to authenticated
  using (public.owns_link(care_link_id) or public.is_link_patient(care_link_id));
create policy link_questions_insert on public.link_questions for insert to authenticated
  with check (public.owns_link(care_link_id)
              and exists (select 1 from public.variable_definitions v
                          where v.id = variable_definition_id and v.owner_id = (select auth.uid())));
create policy link_questions_update on public.link_questions for update to authenticated
  using (public.owns_link(care_link_id)) with check (public.owns_link(care_link_id));

create policy invites_select on public.invites for select to authenticated
  using (professional_id = (select auth.uid()));
create policy invites_insert on public.invites for insert to authenticated
  with check (professional_id = (select auth.uid()) and public.is_professional());
create policy invites_update on public.invites for update to authenticated
  using (professional_id = (select auth.uid()) and used_at is null)
  with check (professional_id = (select auth.uid()));

-- A pessoa vê quem leu os seus dados; o profissional vê o que ele mesmo fez.
create policy audit_select on public.audit_logs for select to authenticated
  using (patient_id = (select auth.uid()) or actor_id = (select auth.uid()));

-- Núcleo do registro (prototipo/index.html) -----------------------------------

do $$
declare
  v uuid;
  s uuid;
  r record;
begin
  for r in
    select * from (values
      ('sono', 'hours'::public.variable_kind, 1, 'Horas de sono', 'Sono', null, null, null::text[]),
      ('acordou', 'scale3', 2, 'Como acordou?', 'Descansado', null, null,
        array['Cansado(a)', 'Mais ou menos', 'Descansado(a)']),
      ('humor', 'scale5', 3, 'Humor', 'Humor', 'muito para baixo', 'muito bem',
        array['Muito para baixo', 'Para baixo', 'Neutro', 'Bem', 'Muito bem']),
      ('energia', 'scale5', 4, 'Energia', 'Energia', 'muito baixa', 'muito alta',
        array['Muito baixa', 'Baixa', 'Média', 'Alta', 'Muito alta']),
      ('ansiedade', 'scale5', 5, 'Ansiedade', 'Ansiedade', 'nenhuma', 'muita',
        array['Nenhuma', 'Pouca', 'Moderada', 'Bastante', 'Muita']),
      ('remedio', 'medication', 6, 'Remédio', 'Remédio', null, null, array['Tomei', 'Esqueci', 'Não uso'])
    ) as t(key, kind, ord, label, short, lo, hi, anchors)
  loop
    insert into public.variable_definitions (owner_id, key, kind, is_core, sort_order)
    values (null, r.key, r.kind, true, r.ord) returning id into v;
    insert into public.scale_versions (variable_definition_id, version, label, short_label, low_label, high_label, anchors)
    values (v, 1, r.label, r.short, r.lo, r.hi, r.anchors) returning id into s;
    update public.variable_definitions set current_version_id = s where id = v;
  end loop;
end;
$$;

-- Perguntas extras iniciais de cada profissional (lista do protótipo). A lista é dele.
create or replace function public.seed_default_questions(p_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v uuid;
  s uuid;
  r record;
begin
  if exists (select 1 from public.variable_definitions where owner_id = p_owner) then
    return;
  end if;
  for r in
    select * from (values
      ('irrit', 'scale5'::public.variable_kind, 1, 'Irritabilidade', null, 'nenhuma', 'muita'),
      ('conc', 'scale5', 2, 'Concentração', null, 'muito difícil', 'muito boa'),
      ('alcool', 'yes_no', 3, 'Álcool ou outras substâncias', 'Álcool/subst.', null, null),
      ('social', 'scale5', 4, 'Contato com outras pessoas', 'Contato social', 'nenhum', 'muito'),
      ('impuls', 'scale5', 5, 'Impulsividade', null, 'nenhuma', 'muita'),
      ('apetite', 'scale5', 6, 'Apetite', null, 'muito pouco', 'muito'),
      ('ativ', 'yes_no', 7, 'Atividade física', 'Ativ. física', null, null),
      ('panico', 'yes_no', 8, 'Crise de pânico', 'Pânico', null, null)
    ) as t(key, kind, ord, label, short, lo, hi)
  loop
    insert into public.variable_definitions (owner_id, key, kind, sort_order)
    values (p_owner, r.key, r.kind, r.ord) returning id into v;
    insert into public.scale_versions (variable_definition_id, version, label, short_label, low_label, high_label)
    values (v, 1, r.label, r.short, r.lo, r.hi) returning id into s;
    update public.variable_definitions set current_version_id = s where id = v;
  end loop;
end;
$$;

revoke execute on function public.seed_default_questions(uuid) from public, anon, authenticated;

-- Virar profissional agora também cria a lista inicial de perguntas.
create or replace function public.become_professional(p_council text, p_number text, p_state text)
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

  insert into public.professional_profiles (id, council, council_number, council_state)
  values (uid, upper(trim(p_council)), trim(p_number), upper(trim(p_state)))
  on conflict (id) do update
    set council        = excluded.council,
        council_number = excluded.council_number,
        council_state  = excluded.council_state,
        verified_at    = case
          when public.professional_profiles.council        = excluded.council
           and public.professional_profiles.council_number = excluded.council_number
           and public.professional_profiles.council_state  = excluded.council_state
          then public.professional_profiles.verified_at
          else null
        end;

  update public.profiles set role = 'professional' where id = uid;
  perform public.seed_default_questions(uid);
end;
$$;

-- Perguntas do profissional: criar e editar o texto (nova versão, mesmo tipo).
-- security definer porque a tabela não aceita insert direto; o dono é sempre quem chama.
create or replace function public.create_question(p_label text, p_kind public.variable_kind)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  v uuid;
  s uuid;
begin
  if not public.is_professional() then
    raise exception 'só profissional cria perguntas' using errcode = '42501';
  end if;
  if p_kind not in ('scale5', 'yes_no') then
    raise exception 'tipo não permitido' using errcode = '22023';
  end if;
  -- "c" + 32 caracteres do uuid: cabe na regra da chave.
  insert into public.variable_definitions (owner_id, key, kind, sort_order)
  values (uid, 'c' || replace(gen_random_uuid()::text, '-', ''), p_kind,
          coalesce((select max(sort_order) + 1 from public.variable_definitions where owner_id = uid), 1))
  returning id into v;
  insert into public.scale_versions (variable_definition_id, version, label, low_label, high_label)
  values (v, 1, trim(p_label),
          case when p_kind = 'scale5' then 'nada' end,
          case when p_kind = 'scale5' then 'muito' end)
  returning id into s;
  update public.variable_definitions set current_version_id = s where id = v;
  return v;
end;
$$;

create or replace function public.rename_question(p_var uuid, p_label text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  atual public.scale_versions;
  s uuid;
begin
  select sv.* into atual
  from public.variable_definitions v
  join public.scale_versions sv on sv.id = v.current_version_id
  where v.id = p_var and v.owner_id = auth.uid();
  if atual.id is null then
    raise exception 'pergunta não encontrada' using errcode = '42501';
  end if;
  -- Ao editar, o rótulo curto (do mapa) deixa de valer, como no protótipo.
  insert into public.scale_versions (variable_definition_id, version, label, low_label, high_label, anchors)
  values (p_var, atual.version + 1, trim(p_label), atual.low_label, atual.high_label, atual.anchors)
  returning id into s;
  update public.variable_definitions set current_version_id = s where id = p_var;
end;
$$;

revoke execute on function public.create_question(text, public.variable_kind), public.rename_question(uuid, text) from public, anon;
grant execute on function public.create_question(text, public.variable_kind), public.rename_question(uuid, text) to authenticated;

-- Convite ---------------------------------------------------------------------

-- O que a tela do convite (P1) pode mostrar antes do login.
create or replace function public.invite_info(p_token text)
returns table (status text, professional_name text, council text, patient_name text)
language sql
stable
security definer
set search_path = ''
as $$
  select
    case
      when i.id is null then 'invalid'
      when i.canceled_at is not null then 'canceled'
      when i.used_at is not null then 'used'
      when i.expires_at < now() then 'expired'
      else 'valid'
    end,
    p.display_name,
    case when pp.id is not null then pp.council || ' ' || pp.council_number || '/' || pp.council_state end,
    i.patient_name
  from (select 1) as um
  left join public.invites i on i.token = p_token
  left join public.profiles p on p.id = i.professional_id
  left join public.professional_profiles pp on pp.id = i.professional_id;
$$;

revoke execute on function public.invite_info(text) from public;
grant execute on function public.invite_info(text) to anon, authenticated;

-- Aceite com consentimento (P3): cria o vínculo, as permissões e as perguntas iniciais.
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

revoke execute on function public.accept_invite(text, text) from public, anon;
grant execute on function public.accept_invite(text, text) to authenticated;

-- Registra a leitura do resumo pelo profissional.
create or replace function public.log_summary_read(p_link uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  paciente uuid;
begin
  select patient_id into paciente from public.care_links
  where id = p_link and professional_id = auth.uid() and status = 'active';
  if paciente is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  insert into public.audit_logs (actor_id, action, patient_id, care_link_id)
  values (auth.uid(), 'read_summary', paciente, p_link);
end;
$$;

revoke execute on function public.log_summary_read(uuid) from public, anon;
grant execute on function public.log_summary_read(uuid) to authenticated;
