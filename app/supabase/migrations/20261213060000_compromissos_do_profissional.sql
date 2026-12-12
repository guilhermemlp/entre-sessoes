-- Compromissos e notas que o profissional põe na própria agenda. Ninguém além dele vê: não é prontuário
-- nem chega ao paciente. Sem horário, é uma nota do dia.
create table public.agenda_items (
  id              uuid primary key default gen_random_uuid(),
  professional_id uuid not null references public.profiles (id) on delete cascade,
  on_date         date not null,
  at_time         time,
  title           text not null check (char_length(btrim(title)) between 1 and 120),
  details         text check (char_length(details) <= 2000),
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create index agenda_items_dia_idx on public.agenda_items (professional_id, on_date);

create trigger agenda_items_updated_at
  before update on public.agenda_items
  for each row execute function public.set_updated_at();

alter table public.agenda_items enable row level security;
revoke all on public.agenda_items from anon, authenticated;
grant select, insert, update, delete on public.agenda_items to authenticated;

create policy agenda_items_do_dono on public.agenda_items for all to authenticated
  using (professional_id = (select auth.uid()))
  with check (professional_id = (select auth.uid()) and public.is_professional());
