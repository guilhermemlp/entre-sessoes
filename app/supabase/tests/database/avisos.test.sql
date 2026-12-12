-- Avisos ao paciente quando o profissional muda a agenda, responde um pedido ou encerra. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(24);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a5000000-0000-0000-0000-00000000000a', 'p@avis.local', '{"display_name":"Dra. Paula"}'),
  ('b5000000-0000-0000-0000-00000000000b', 'q@avis.local', '{"display_name":"Dr. Quintino"}'),
  ('c5000000-0000-0000-0000-00000000000c', 'a@avis.local', '{"display_name":"Ana"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select pg_temp.como('b5000000-0000-0000-0000-00000000000b');
select public.become_professional('CRM', '123456', 'RJ');
select pg_temp.como('a5000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/12345', 'SP');
reset role;
create temp table h as select (now() at time zone 'America/Sao_Paulo')::date as hoje;
insert into public.invites (professional_id, patient_name, token, next_session_on, next_session_time)
select 'a5000000-0000-0000-0000-00000000000a', 'Ana', 'avis-ana', hoje + 3, '15:00' from h;
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select public.accept_invite('avis-ana', 'v5');
reset role;
create temp table v as select id from public.care_links where patient_id = 'c5000000-0000-0000-0000-00000000000c';
grant select on h, v to authenticated;

-- Quem pode mudar, e o quê.
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.notices), 0, 'aceitar o convite não gera aviso');
select throws_ok($$ select public.set_next_session((select id from v), (select hoje + 4 from h), '15:00', 7::smallint) $$, '42501', null, 'paciente não muda a agenda');
select pg_temp.como('b5000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.set_next_session((select id from v), (select hoje + 4 from h), '15:00', 7::smallint) $$, '42501', null, 'outro profissional não muda');
select pg_temp.como('a5000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.set_next_session((select id from v), (select hoje - 1 from h), '15:00', 7::smallint) $$, '22023', null, 'não marca em dia passado');
select throws_ok($$ select public.set_next_session((select id from v), (select hoje + 4 from h), '15:00', 3::smallint) $$, '22023', null, 'repetição desconhecida é recusada');
select throws_ok($$ update public.care_links set next_session_on = next_session_on + 1 $$, '42501', null, 'mudar direto na tabela, sem avisar, não é possível');

-- Mudança de horário.
select public.set_next_session((select id from v), (select hoje + 3 from h), '15:00', 14::smallint);
select is((select session_every_days::int from public.care_links), 14, 'só a repetição muda');
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.notices), 0, 'e não há o que avisar');
select pg_temp.como('a5000000-0000-0000-0000-00000000000a');
select public.set_next_session((select id from v), (select hoje + 4 from h), '15:00', 7::smallint);
select public.set_next_session((select id from v), (select hoje + 5 from h), '16:00', 7::smallint);
select is((select count(*)::int from public.notices), 0, 'o profissional não vê os avisos do paciente');
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select results_eq($$ select kind, (data ->> 'from_on')::date, (data ->> 'from_time')::time, (data ->> 'to_on')::date, (data ->> 'to_time')::time from public.notices $$,
  $$ select 'session_set', hoje + 3, '15:00'::time, hoje + 5, '16:00'::time from h $$, 'duas mudanças viram um aviso só, do que a Ana conhecia para o que vale');
select pg_temp.como('a5000000-0000-0000-0000-00000000000a');
select public.set_next_session((select id from v), (select hoje + 3 from h), '15:00', 7::smallint);
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.notices), 0, 'voltou ao que era: o aviso some');

-- Marcar como visto.
select pg_temp.como('a5000000-0000-0000-0000-00000000000a');
select public.set_next_session((select id from v), null, null, null);
select is((select next_session_on from public.care_links), null, 'desmarca');
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select is((select data ->> 'to_on' from public.notices), null, 'aviso de sessão desmarcada');
select throws_ok($$ update public.notices set data = '{}' $$, '42501', null, 'o conteúdo do aviso não se altera');
select throws_ok($$ insert into public.notices (user_id, care_link_id, kind) select auth.uid(), id, 'session_set' from v $$, '42501', null, 'nem se cria um aviso');
select lives_ok($$ update public.notices set read_at = now() $$, 'a Ana marca como visto');
select is((select count(*)::int from public.notices where read_at is null), 0, 'e ele deixa de estar pendente');
select pg_temp.como('a5000000-0000-0000-0000-00000000000a');
select public.set_next_session((select id from v), (select hoje + 7 from h), '10:00', 7::smallint);
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.notices where read_at is null), 1, 'a mudança seguinte gera outro aviso');
update public.notices set read_at = now();

-- Resposta a um pedido.
select public.request_session_change((select id from v), 'reschedule', (select hoje + 8 from h), '11:00');
select pg_temp.como('a5000000-0000-0000-0000-00000000000a');
select public.answer_session_request((select id from public.session_requests where status = 'pending'), true);
select pg_temp.como('c5000000-0000-0000-0000-00000000000c');
select results_eq($$ select kind, data ->> 'request', (data ->> 'accepted')::boolean, (data ->> 'to_on')::date from public.notices where read_at is null $$,
  $$ select 'request_answered', 'reschedule', true, hoje + 8 from h $$, 'pedido respondido gera aviso, e só ele');
select public.request_session_change((select id from v), 'cancel');
select public.withdraw_session_request((select id from public.session_requests where status = 'pending'));
select is((select count(*)::int from public.notices where read_at is null), 1, 'retirar o próprio pedido não gera aviso');

-- Ninguém lê o aviso de outra pessoa.
select pg_temp.como('b5000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.notices), 0, 'outra conta não vê os avisos');
update public.notices set read_at = now();
reset role;
select is((select count(*)::int from public.notices where read_at is null), 1, 'nem os marca como vistos');

-- Vínculo encerrado.
create function pg_temp.encerra(quem public.user_role) returns void language sql as $$
  update public.care_links set status = 'ended', ended_at = now(), ended_by = quem where id = (select id from v);
$$;
savepoint antes;
select pg_temp.encerra('professional');
select results_eq($$ select kind from public.notices where read_at is null $$, $$ values ('sharing_ended') $$, 'encerrado pelo profissional: fica só esse aviso');
rollback to antes;
select pg_temp.encerra('patient');
select is((select count(*)::int from public.notices where read_at is null), 0, 'encerrado pelo paciente: nada pendente');

select * from finish();
rollback;
