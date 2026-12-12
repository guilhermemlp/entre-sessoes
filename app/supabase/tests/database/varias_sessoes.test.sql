-- Várias sessões marcadas, duração e a agenda em outro calendário. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select * from no_plan();

insert into auth.users (id, email, raw_user_meta_data) values
  ('a6000000-0000-0000-0000-00000000000a', 'p@vari.local', '{"display_name":"Dra. Paula"}'),
  ('b6000000-0000-0000-0000-00000000000b', 'q@vari.local', '{"display_name":"Dr. Quintino"}'),
  ('c6000000-0000-0000-0000-00000000000c', 'a@vari.local', '{"display_name":"Ana"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;
create function pg_temp.pro() returns void language sql as $$ select pg_temp.como('a6000000-0000-0000-0000-00000000000a') $$;
create function pg_temp.ana() returns void language sql as $$ select pg_temp.como('c6000000-0000-0000-0000-00000000000c') $$;

select pg_temp.como('b6000000-0000-0000-0000-00000000000b');
select public.become_professional('CRM', '123456', 'RJ');
select pg_temp.pro();
select public.become_professional('CRP', '06/12345', 'SP');
reset role;
create temp table h as select (now() at time zone 'America/Sao_Paulo')::date as hoje;
insert into public.invites (professional_id, patient_name, token, next_session_on, next_session_time, session_every_days)
select 'a6000000-0000-0000-0000-00000000000a', 'Ana Maria Souza', 'vari-ana', hoje + 3, '15:00', 7 from h;
select pg_temp.ana();
select public.accept_invite('vari-ana', 'v5');
reset role;
create temp table v as select id from public.care_links where patient_id = 'c6000000-0000-0000-0000-00000000000c';
grant select on h, v to authenticated;

-- A agenda em uma linha: a próxima (* = avulsa) e a fila (r = a da repetição), em dias a partir de hoje.
create function pg_temp.agenda() returns text language sql as $$
  select coalesce((l.next_session_on - h.hoje)::text, '-') || case when l.next_is_extra then '*' else '' end
    || coalesce('@' || (l.regular_session_on - h.hoje), '') || ' |'
    || coalesce((select string_agg(' ' || (s.on_date - h.hoje) || case when s.is_series then 'r' else '' end || coalesce('@' || (s.regular_on - h.hoje), ''), '' order by s.on_date)
                 from public.planned_sessions s where s.care_link_id = l.id), '')
    || ' /' || l.session_every_days
  from public.care_links l, pg_temp.h where l.id = (select id from pg_temp.v)
$$;
create function pg_temp.mais(d int, t time default '09:00') returns void language sql as $$
  select public.add_session((select id from pg_temp.v), (select hoje + d from pg_temp.h), t) $$;
create function pg_temp.menos(d int) returns void language sql as $$
  select public.remove_session((select id from pg_temp.v), (select hoje + d from pg_temp.h)) $$;
create function pg_temp.proxima(d int, t time default '15:00', cada int default 7) returns void language sql as $$
  select public.set_next_session((select id from pg_temp.v), (select hoje + d from pg_temp.h), t, cada::smallint) $$;

-- Quem pode.
select pg_temp.ana();
select throws_ok('select pg_temp.mais(5)', '42501', null, 'paciente não marca sessão');
select throws_ok('select pg_temp.menos(5)', '42501', null, 'nem desmarca');
select pg_temp.como('b6000000-0000-0000-0000-00000000000b');
select throws_ok('select pg_temp.mais(5)', '42501', null, 'outro profissional não marca');
select pg_temp.pro();
select throws_ok('select pg_temp.mais(-1)', '22023', null, 'não marca no passado');
select throws_ok($$ insert into public.planned_sessions (care_link_id, on_date, at_time) select id, hoje + 5, '09:00' from v, h $$, '42501', null, 'só pela função');
select is(pg_temp.agenda(), '3 | /7', 'começa com a da repetição');

-- Um dia, uma sessão.
select throws_ok('select pg_temp.mais(3)', '22000', null, 'mesmo dia da próxima');
select throws_ok('select pg_temp.mais(17)', '22000', null, 'mesmo dia de uma prevista pela repetição');
select pg_temp.mais(5);
select throws_ok($$ select pg_temp.mais(5, '18:00') $$, '22000', null, 'mesmo dia de uma já marcada');
select throws_ok('select pg_temp.proxima(5)', '22000', null, 'nem mudando a próxima para ele');

-- A fila e a próxima.
select pg_temp.mais(12);
select is(pg_temp.agenda(), '3 | 5 12 /7', 'as outras entram na fila');
select pg_temp.mais(1);
select is(pg_temp.agenda(), '1* | 3r 5 12 /7', 'marcada antes da próxima, passa a ser a próxima, e a da repetição espera');
select pg_temp.proxima(2, '08:00', 0);
select is(pg_temp.agenda(), '2* | 3r 5 12 /7', 'mudar a avulsa não mexe na repetição');
select pg_temp.proxima(4, '08:00', 0);
select is(pg_temp.agenda(), '3 | 4 5 12 /7', 'adiada para depois da próxima, troca de lugar com ela');
select pg_temp.menos(4);
select pg_temp.proxima(6);
select is(pg_temp.agenda(), '5* | 6r 12 /7', 'adiar a da repetição põe a avulsa na frente');

-- Desmarcar.
select public.set_next_session((select id from v), null, null, null);
select is(pg_temp.agenda(), '6 | 12 /7', 'desmarcar a avulsa mantém a repetição');
savepoint s1;
select public.set_next_session((select id from v), null, null, null);
select is(pg_temp.agenda(), '12 | /0', 'desmarcar a da repetição encerra a repetição e mantém as outras');
rollback to s1;
select pg_temp.mais(2);
select pg_temp.menos(6);
select is(pg_temp.agenda(), '2 | 12 /0', 'o mesmo quando ela está na fila');
rollback to s1;

-- O que a Ana vê, e o que é avisada.
select pg_temp.ana();
select is((select count(*)::int from public.planned_sessions), 1, 'a Ana vê as outras marcadas');
select pg_temp.como('b6000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.planned_sessions), 0, 'outra conta não vê');
reset role;
update public.notices set read_at = now();
select pg_temp.pro();
select pg_temp.mais(8);
select pg_temp.ana();
select results_eq($$ select kind, (data ->> 'to_on')::date from public.notices where read_at is null $$, $$ select 'session_added', hoje + 8 from h $$, 'sessão a mais gera aviso');
select pg_temp.pro();
select pg_temp.menos(8);
select pg_temp.ana();
select is((select count(*)::int from public.notices where read_at is null), 0, 'desmarcada antes de ela ver: o aviso some');
select pg_temp.pro();
select pg_temp.menos(12);
select pg_temp.ana();
select results_eq($$ select kind, (data ->> 'from_on')::date from public.notices where read_at is null $$, $$ select 'session_removed', hoje + 12 from h $$, 'desmarcar uma que ela conhecia gera aviso');

-- Pedidos do paciente.
select pg_temp.pro();
select pg_temp.mais(9);
select is(pg_temp.agenda(), '6 | 9 /7', 'cenário dos pedidos');
select pg_temp.ana();
select throws_ok($$ select public.request_session_change((select id from v), 'reschedule', (select hoje + 9 from h), '11:00') $$, '22000', null, 'não propõe um dia em que já tem sessão');
select public.request_session_change((select id from v), 'reschedule', (select hoje + 10 from h), '11:00');
select pg_temp.pro();
select throws_ok('select pg_temp.mais(2)', '55000', null, 'com pedido em aberto, nada passa à frente da próxima');
select lives_ok('select pg_temp.mais(21)', 'mas marcar depois dela é possível');
select pg_temp.menos(21);
savepoint s2;
select public.answer_session_request((select id from public.session_requests where status = 'pending'), true);
select is(pg_temp.agenda(), '9* | 10r@6 /7', 'aceitar uma data depois da avulsa troca a ordem e guarda o dia habitual');
select public.set_next_session((select id from v), null, null, null);
select is(pg_temp.agenda(), '10@6 | /7', 'que volta com a sessão');
rollback to s2;
select pg_temp.ana();
select public.withdraw_session_request((select id from public.session_requests where status = 'pending'));
select public.request_session_change((select id from v), 'cancel');
select pg_temp.pro();
select public.answer_session_request((select id from public.session_requests where status = 'pending'), true);
select is(pg_temp.agenda(), '9* | 13r /7', 'cancelar passa para a avulsa, com a repetição logo depois');

-- Registrar e desfazer: volta exatamente ao que era.
reset role;
create function pg_temp.monta(d int, extra boolean) returns void language sql as $$
  delete from public.planned_sessions where care_link_id = (select id from pg_temp.v);
  delete from public.sessions where care_link_id = (select id from pg_temp.v);
  update public.care_links set next_session_on = (select hoje + d from pg_temp.h), next_session_time = '15:00', next_is_extra = extra,
    session_every_days = 7, regular_session_on = null, regular_session_time = null where id = (select id from pg_temp.v);
$$;
create function pg_temp.fila(d int, serie boolean default false) returns void language sql as $$
  insert into public.planned_sessions (care_link_id, on_date, at_time, is_series) select v.id, h.hoje + d, '09:00', serie from pg_temp.v, pg_temp.h;
$$;
create function pg_temp.registra(d int) returns void language sql as $$
  select public.record_session((select id from pg_temp.v), (select hoje + d from pg_temp.h), null, 'held') $$;
create function pg_temp.volta(d int) returns void language sql as $$
  select public.undo_session((select id from pg_temp.v), (select hoje + d from pg_temp.h)) $$;

select pg_temp.monta(0, false);
select pg_temp.fila(2), pg_temp.fila(20);
select pg_temp.pro();
select pg_temp.registra(0);
select is(pg_temp.agenda(), '2* | 7r 20 /7', 'feita: a avulsa é a próxima e a repetição entra na fila');
select pg_temp.volta(0);
select is(pg_temp.agenda(), '0 | 2 20 /7', 'desfeita');

reset role;
select pg_temp.monta(0, false);
select pg_temp.fila(2), pg_temp.fila(7);
select pg_temp.pro();
select pg_temp.registra(0);
select is(pg_temp.agenda(), '2* | 7r@7 /7', 'avulsa no dia da repetição ocupa o lugar dela');
select pg_temp.volta(0);
select is(pg_temp.agenda(), '0 | 2 7 /7', 'desfeita');

reset role;
select pg_temp.monta(0, false);
select pg_temp.fila(7);
select pg_temp.pro();
select pg_temp.registra(0);
select is(pg_temp.agenda(), '7@7 | /7', 'a próxima cai no dia da repetição');
select is((select next_session_time from public.care_links), '09:00'::time, 'com o horário da avulsa');
select pg_temp.registra(0);
select pg_temp.volta(0);
select is(pg_temp.agenda(), '0 | 7 /7', 'registrar de novo e desfazer ainda volta ao começo');

reset role;
select pg_temp.monta(-2, true);
select pg_temp.fila(-1, true), pg_temp.fila(4);
select pg_temp.pro();
select pg_temp.registra(-1);
select is(pg_temp.agenda(), '4* | 6r /7', 'registrar a da fila passa por cima da anterior em aberto');
select is((select held_time from public.sessions), '09:00'::time, 'com o horário dela');
select pg_temp.volta(-1);
select is(pg_temp.agenda(), '-2* | -1r 4 /7', 'desfeita');
select pg_temp.registra(-1);
select pg_temp.proxima(5);
select pg_temp.volta(-1);
select is(pg_temp.agenda(), '5* | 6r /7', 'a agenda já mudou: desfazer não mexe nela');

-- Duração.
select public.set_next_session((select id from v), (select hoje + 5 from h), '15:00', 7::smallint, 80::smallint);
select is((select session_minutes::int from public.care_links), 80, 'guarda a duração');
select pg_temp.proxima(5);
select is((select session_minutes::int from public.care_links), 80, 'e não a perde quando não é informada');
select throws_ok($$ select public.set_next_session((select id from v), (select hoje + 5 from h), '15:00', 7::smallint, 0::smallint) $$, '23514', null, 'duração impossível é recusada');

-- Agenda em outro calendário.
insert into public.agenda_items (professional_id, on_date, at_time, title, minutes)
select auth.uid(), hoje + 1, '10:00', 'Supervisão da Ana Maria', 90 from h;
insert into public.agenda_items (professional_id, on_date, title) select auth.uid(), hoje + 1, 'Nota' from h;
reset role;
create temp table t (n int, segredo text);
grant select, insert on t to authenticated;
grant select on t to anon;
create function pg_temp.lida(qual int) returns jsonb language sql as $$ select public.calendar_feed((select segredo from pg_temp.t where n = qual)) $$;
create function pg_temp.sem_login() returns void language sql as $$
  select set_config('role', 'anon', true), set_config('request.jwt.claims', '', true) $$;
select pg_temp.pro();
insert into t select 1, public.create_calendar_feed(false);
select throws_ok('select token_hash from public.calendar_feeds', '42501', null, 'nem a impressão do endereço é lida');
select pg_temp.ana();
select throws_ok('select public.create_calendar_feed(false)', '42501', null, 'paciente não cria');
select is((select count(*)::int from (select initials from public.calendar_feeds) x), 0, 'nem vê a de outra pessoa');
select pg_temp.sem_login();
select is(public.calendar_feed('errado'), null, 'endereço errado não mostra nada');
select is(public.calendar_feed(null), null, 'nem vazio');
select is(jsonb_array_length(pg_temp.lida(1) -> 'links'), 1, 'endereço certo mostra as sessões');
select is(jsonb_array_length(pg_temp.lida(1) -> 'items'), 1, 'e os compromissos com horário');
select ok(pg_temp.lida(1)::text !~ '(Ana|Maria|Souza|Supervis)', 'sem nome nem título');
select is(pg_temp.lida(1) -> 'links' -> 0 ->> 'initials', null, 'nem iniciais, se não pedidas');
select pg_temp.pro();
select isnt((select read_at from public.calendar_feeds), null, 'o profissional vê que foi lida');
insert into t select 2, public.create_calendar_feed(true);
select pg_temp.sem_login();
select is(pg_temp.lida(1), null, 'endereço novo desliga o anterior');
select is(pg_temp.lida(2) -> 'links' -> 0 ->> 'initials', 'A. S.', 'iniciais quando pedidas');
select pg_temp.pro();
delete from public.calendar_feeds where professional_id = auth.uid();
select pg_temp.sem_login();
select is(pg_temp.lida(2), null, 'desligada, não mostra nada');

-- Encerrar leva a fila.
select pg_temp.pro();
select public.end_sharing((select id from v));
reset role;
select is((select count(*)::int from public.planned_sessions where care_link_id = (select id from v)), 0, 'encerrado: nada marcado');

select * from finish();
rollback;
