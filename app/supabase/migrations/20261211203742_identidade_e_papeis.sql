-- Identidade e papéis (doc 13, seção 8; doc 03, camada 1; doc 04, seções 2 e 3).
-- Identidade fica em auth.users; aqui só o perfil e o papel.
-- O papel nunca vem de metadado editável pelo usuário: muda só pela função become_professional.

create type public.user_role as enum ('patient', 'professional');

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- Perfil -------------------------------------------------------------------

create table public.profiles (
  id            uuid primary key references auth.users (id) on delete cascade,
  display_name  text check (char_length(display_name) between 1 and 80),
  role          public.user_role not null default 'patient',
  timezone      text not null default 'America/Sao_Paulo',
  reminder_time time,
  created_at    timestamptz not null default now(),
  updated_at    timestamptz not null default now()
);

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

alter table public.profiles enable row level security;

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
-- Só estas colunas podem ser alteradas pelo próprio usuário; o papel não.
grant update (display_name, timezone, reminder_time) on public.profiles to authenticated;

create policy profiles_select_own on public.profiles
  for select to authenticated
  using ((select auth.uid()) = id);

create policy profiles_update_own on public.profiles
  for update to authenticated
  using ((select auth.uid()) = id)
  with check ((select auth.uid()) = id);

-- Cria o perfil quando a conta é criada. O nome vem do cadastro e serve só para exibição.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80), ''));
  return new;
end;
$$;

revoke execute on function public.handle_new_user() from public, anon, authenticated;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Perfil profissional ------------------------------------------------------

create table public.professional_profiles (
  id             uuid primary key references public.profiles (id) on delete cascade,
  council        text not null check (council in ('CRP', 'CRM')),
  council_number text not null check (char_length(council_number) between 2 and 20),
  council_state  char(2) not null check (council_state ~ '^[A-Z]{2}$'),
  -- Preenchido só depois da verificação manual do registro no conselho.
  verified_at    timestamptz,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);

create trigger professional_profiles_updated_at
  before update on public.professional_profiles
  for each row execute function public.set_updated_at();

alter table public.professional_profiles enable row level security;

revoke all on public.professional_profiles from anon, authenticated;
grant select on public.professional_profiles to authenticated;

create policy professional_profiles_select_own on public.professional_profiles
  for select to authenticated
  using ((select auth.uid()) = id);

-- Único caminho para virar profissional. Alterar conselho ou número zera a verificação.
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
end;
$$;

revoke execute on function public.become_professional(text, text, text) from public, anon;
grant execute on function public.become_professional(text, text, text) to authenticated;
