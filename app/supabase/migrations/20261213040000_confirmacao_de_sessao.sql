-- O paciente confirma presença. A confirmação guarda a data e o horário confirmados: se a sessão mudar,
-- ela deixa de valer sozinha. Só a função escreve nestas colunas (não há grant de update).
alter table public.care_links add column confirmed_on date, add column confirmed_time time;

create function public.confirm_session(p_link uuid, p_on date, p_time time)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not exists (select 1 from public.care_links where id = p_link and patient_id = auth.uid() and status = 'active') then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;

  update public.care_links set confirmed_on = p_on, confirmed_time = p_time
  where id = p_link and next_session_on = p_on and next_session_time = p_time;
  if not found then
    raise exception 'a sessão mudou' using errcode = '22023';
  end if;
end;
$$;

revoke execute on function public.confirm_session(uuid, date, time) from public, anon;
grant execute on function public.confirm_session(uuid, date, time) to authenticated;
