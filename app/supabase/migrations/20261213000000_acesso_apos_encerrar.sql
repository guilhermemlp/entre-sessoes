-- Depois de encerrado o compartilhamento, o profissional ainda lia, criava e apagava sessões, lia os pedidos
-- e mudava as perguntas do vínculo pela API: a função não conferia se o vínculo estava ativo.
-- As regras de sessions, session_requests, link_questions e share_grants passam por ela.
-- O paciente continua vendo o histórico dele (is_link_patient).
create or replace function public.owns_link(p_link uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.care_links
    where id = p_link and professional_id = auth.uid() and status = 'active'
  );
$$;
