-- Horário da sessão feita, para o histórico do paciente. Sessões antigas e as feitas sem data marcada ficam sem horário.
alter table public.sessions add column held_time time;
