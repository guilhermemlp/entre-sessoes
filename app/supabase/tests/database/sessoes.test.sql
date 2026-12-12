-- Registrar, corrigir e desfazer sessões; horário do convite; remarcação aceita já confirmada. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(27);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a4000000-0000-0000-0000-00000000000a', 'p@sess.local', '{"display_name":"Dra. Paula"}'),
  ('b4000000-0000-0000-0000-00000000000b', 'q@sess.local', '{"display_name":"Dr. Quintino"}'),
  ('c4000000-0000-0000-0000-00000000000c', 'a@sess.local', '{"display_name":"Ana"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select pg_temp.como('b4000000-0000-0000-0000-00000000000b');
select public.become_professional('CRM', '123456', 'RJ');
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/12345', 'SP');
reset role;

create temp table h as select (now() at time zone 'America/Sao_Paulo')::date as hoje;
grant select on h to authenticated;

-- Convite: data e horário andam juntos e chegam ao vínculo.
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select throws_ok($$ insert into public.invites (professional_id, patient_name, next_session_on) select auth.uid(), 'Ana', hoje + 1 from h $$,
  '23514', null, 'convite com data exige horário');
reset role;
insert into public.invites (professional_id, patient_name, token, next_session_on, next_session_time, session_every_days)
select 'a4000000-0000-0000-0000-00000000000a', 'Ana', 'sess-ana', hoje + 4, '10:30', 14 from h;
select pg_temp.como('c4000000-0000-0000-0000-00000000000c');
select public.accept_invite('sess-ana', 'v5');
select results_eq('select next_session_on, next_session_time, session_every_days::int from public.care_links',
  $$ select hoje + 4, '10:30'::time, 14 from h $$, 'o paciente vê o horário e a repetição do convite');

reset role;
create temp table v as select id from public.care_links where patient_id = 'c4000000-0000-0000-0000-00000000000c';
grant select on v to authenticated;

-- Quem registra, e o quê.
select pg_temp.como('c4000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.record_session((select id from v), (select hoje from h), null, 'held') $$, '42501', null, 'paciente não registra sessão');
select pg_temp.como('b4000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.record_session((select id from v), (select hoje from h), null, 'held') $$, '42501', null, 'outro profissional não registra');
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.record_session((select id from v), (select hoje + 1 from h), null, 'held') $$, '22023', null, 'sessão futura não se registra');

-- Sessão fora do dia marcado: a próxima continua valendo.
select lives_ok($$ select public.record_session((select id from v), (select hoje - 2 from h), '09:00', 'held') $$, 'registra uma sessão passada');
select is((select next_session_on from public.care_links), (select hoje + 4 from h), 'e a próxima não muda');
select is((select closed_at from public.sessions), (select (hoje - 2 + time '09:00') at time zone 'America/Sao_Paulo' from h), 'fecha no horário da sessão');
select public.record_session((select id from v), (select hoje - 3 from h), null, 'held');
select is((select closed_at from public.sessions where held_on = (select hoje - 3 from h)),
  (select (hoje - 2)::timestamp at time zone 'America/Sao_Paulo' from h), 'sem horário, fecha no fim do dia');

-- A sessão marcada: faltou, corrige, desfaz.
reset role;
update public.care_links set next_session_on = (select hoje - 1 from h), next_session_time = '16:00', session_every_days = 7;
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select public.record_session((select id from v), (select hoje - 1 from h), null, 'missed');
select results_eq($$ select held_time, outcome::text from public.sessions where held_on = (select hoje - 1 from h) $$,
  $$ values ('16:00'::time, 'missed') $$, 'falta registrada, com o horário que estava marcado');
select is((select next_session_on from public.care_links), (select hoje + 6 from h), 'a próxima segue a repetição');
select public.record_session((select id from v), (select hoje - 1 from h), null, 'held');
select is((select count(*)::int from public.sessions where held_on = (select hoje - 1 from h)), 1, 'corrigir não duplica');
select is((select outcome::text from public.sessions where held_on = (select hoje - 1 from h)), 'held', 'a situação é corrigida');
select is((select next_session_on from public.care_links), (select hoje + 6 from h), 'corrigir não avança a agenda de novo');
select lives_ok($$ select public.undo_session((select id from v), (select hoje - 1 from h)) $$, 'desfaz');
select results_eq('select next_session_on, next_session_time from public.care_links',
  $$ select hoje - 1, '16:00'::time from h $$, 'a próxima volta ao que era');
select is((select count(*)::int from public.sessions where held_on = (select hoje - 1 from h)), 0, 'e o registro sai');
select throws_ok($$ select public.undo_session((select id from v), (select hoje - 1 from h)) $$, '22023', null, 'não desfaz duas vezes');

-- Se a próxima já mudou depois, desfazer não mexe nela.
select public.record_session((select id from v), (select hoje - 1 from h), null, 'held');
select public.set_next_session((select id from v), (select hoje + 9 from h), '16:00', 7::smallint);
select public.undo_session((select id from v), (select hoje - 1 from h));
select is((select next_session_on from public.care_links), (select hoje + 9 from h), 'desfazer respeita uma mudança posterior');

-- Remarcada só desta vez: depois dela volta ao dia habitual, e desfazer devolve a remarcação.
reset role;
update public.care_links set next_session_on = (select hoje from h), next_session_time = '08:00',
  regular_session_on = (select hoje - 2 from h), regular_session_time = '15:00';
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select public.record_session((select id from v), (select hoje from h), null, 'held');
select results_eq('select next_session_on, next_session_time, regular_session_on from public.care_links',
  $$ select hoje + 5, '15:00'::time, null::date from h $$, 'volta ao dia habitual');
select public.undo_session((select id from v), (select hoje from h));
select results_eq('select next_session_on, next_session_time, regular_session_on, regular_session_time from public.care_links',
  $$ select hoje, '08:00'::time, hoje - 2, '15:00'::time from h $$, 'desfazer devolve a remarcação');

-- Sessão de hoje marcada como feita antes do horário: fecha no momento do registro, não no futuro.
select public.record_session((select id from v), (select hoje from h), '23:59', 'held');
select ok((select closed_at <= now() from public.sessions where held_on = (select hoje from h)), 'nunca fecha depois do registro');

-- O profissional aceita a data que o paciente propôs: presença já confirmada.
select public.set_next_session((select id from v), (select hoje + 3 from h), '15:00', 7::smallint);
select pg_temp.como('c4000000-0000-0000-0000-00000000000c');
select public.request_session_change((select id from v), 'reschedule', (select hoje + 5 from h), '11:00');
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select public.answer_session_request((select id from public.session_requests where status = 'pending'), true);
select results_eq('select confirmed_on, confirmed_time from public.care_links', $$ select hoje + 5, '11:00'::time from h $$,
  'remarcação proposta pelo paciente e aceita já está confirmada');
select pg_temp.como('c4000000-0000-0000-0000-00000000000c');
select public.request_session_change((select id from v), 'reschedule', (select hoje + 6 from h), '11:00');
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select public.answer_session_request((select id from public.session_requests where status = 'pending'), false);
select is((select confirmed_on from public.care_links), (select hoje + 5 from h), 'recusar não mexe na confirmação');

-- Encerrado o vínculo, nada se registra nem se desfaz.
select pg_temp.como('c4000000-0000-0000-0000-00000000000c');
select public.end_sharing((select id from v));
select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.record_session((select id from v), (select hoje from h), null, 'held') $$, '42501', null, 'encerrado: não registra');
select throws_ok($$ select public.undo_session((select id from v), (select hoje from h)) $$, '42501', null, 'encerrado: não desfaz');
select throws_ok($$ select public.session_closed_at(current_date, null, 'UTC', now()) $$, '42501', null, 'a conta interna não é exposta');

select * from finish();
rollback;
