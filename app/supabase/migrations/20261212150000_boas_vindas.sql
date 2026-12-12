-- Boas-vindas do paciente: aparecem uma vez. Nulo = ainda não viu.
-- O horário do lembrete já existe em profiles.reminder_time.
alter table public.profiles add column onboarded_at timestamptz;

-- Quem já tem conta já conhece o app.
update public.profiles set onboarded_at = now();

grant update (onboarded_at) on public.profiles to authenticated;
