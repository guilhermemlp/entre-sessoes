-- Pedidos de remarcar e cancelar. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(26);

-- P: profissional da Ana (A) e do Bruno (B). Q: outro profissional.
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-00000000000a', 'p@pgtap.local', '{"display_name":"Dra. Paula"}'),
  ('b0000000-0000-0000-0000-00000000000b', 'q@pgtap.local', '{"display_name":"Dr. Quintino"}'),
  ('c0000000-0000-0000-0000-00000000000c', 'a@pgtap.local', '{"display_name":"Ana"}'),
  ('d0000000-0000-0000-0000-00000000000d', 'b@pgtap.local', '{"display_name":"Bruno"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/12345', 'SP');
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select public.become_professional('CRM', '123456', 'RJ');
reset role;

-- H: hoje no fuso dos perfis. A sessão da Ana é em 3 dias, às 15:00, toda semana.
create temp table c as
  select (now() at time zone 'America/Sao_Paulo')::date as h, 'e0000000-0000-0000-0000-00000000000e'::uuid as link;
grant select on c to authenticated;
insert into public.care_links (id, professional_id, patient_id, patient_name, consent_version, next_session_on)
select link, 'a0000000-0000-0000-0000-00000000000a', 'c0000000-0000-0000-0000-00000000000c', 'Ana', 'v1', h + 3 from c;

-- Quem pode pedir, e o quê.
select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select throws_ok($$ select public.request_session_change((select link from c), 'cancel') $$, '42501', null, 'outro paciente não pede');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.request_session_change((select link from c), 'cancel') $$, '42501', null, 'profissional não pede pelo paciente');
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.request_session_change((select link from c), 'reschedule') $$, '22023', null, 'remarcar exige data');
select throws_ok($$ select public.request_session_change((select link from c), 'reschedule', (select h - 1 from c), '10:00') $$, '22023', null, 'não remarca para o passado');
select throws_ok($$ select public.request_session_change((select link from c), 'reschedule', (select h + 3 from c), '15:00') $$, '22023', null, 'não remarca para o mesmo horário');
select lives_ok($$ select public.request_session_change((select link from c), 'reschedule', (select h + 5 from c), '10:00') $$, 'Ana pede para remarcar');
select is((select next_session_on from public.care_links), (select h + 3 from c), 'pedir não muda a sessão');
select throws_ok($$ select public.request_session_change((select link from c), 'cancel') $$, '23505', null, 'só um pedido em aberto por vez');
select throws_ok($$ insert into public.session_requests (care_link_id, kind, session_on, session_time) select link, 'cancel', h, '10:00' from c $$,
  '42501', null, 'não há escrita direta');
select throws_ok($$ select public.answer_session_request((select id from public.session_requests), true) $$, '42501', null, 'paciente não aceita o próprio pedido');

-- Outro profissional não vê nem responde.
reset role;
create temp table p as select id from public.session_requests where care_link_id = (select link from c);
grant select on p to authenticated;
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.session_requests), 0, 'outro profissional não vê o pedido');
select throws_ok($$ select public.answer_session_request((select id from p), true) $$, '42501', null, 'outro profissional não responde');

-- P aceita: muda a data e guarda o dia habitual.
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.answer_session_request((select id from p), true) $$, 'P aceita');
select results_eq('select next_session_on, next_session_time, regular_session_on, regular_session_time from public.care_links',
  $$ select h + 5, '10:00'::time, h + 3, '15:00'::time from c $$, 'a sessão muda e o habitual fica guardado');
select is((select status::text from public.session_requests), 'accepted', 'aceito continua aceito, apesar de a sessão ter mudado');
select throws_ok($$ select public.answer_session_request((select id from p), false) $$, '22023', null, 'não responde duas vezes');

-- Cancelar a sessão remarcada volta ao dia e horário habituais.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.request_session_change((select link from c), 'cancel');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.answer_session_request((select id from public.session_requests where status = 'pending'), true);
select results_eq('select next_session_on, next_session_time, regular_session_on from public.care_links',
  $$ select h + 10, '15:00'::time, null::date from c $$, 'cancelada: a próxima é a da semana seguinte, no horário habitual');

-- Recusar e retirar não mudam nada.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.request_session_change((select link from c), 'cancel');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.answer_session_request((select id from public.session_requests where status = 'pending'), false);
select is((select next_session_on from public.care_links), (select h + 10 from c), 'recusado: a sessão continua');
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.request_session_change((select link from c), 'cancel');
select lives_ok($$ select public.withdraw_session_request((select id from public.session_requests where status = 'pending')) $$, 'Ana retira o pedido');
select is((select count(*)::int from public.session_requests where status = 'withdrawn'), 1, 'o pedido fica como retirado');

-- P muda a sessão por conta própria: o pedido em aberto perde o sentido.
select public.request_session_change((select link from c), 'cancel');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.set_next_session((select link from c), (select h + 12 from c), '15:00', 7::smallint);
select is((select count(*)::int from public.session_requests where status = 'superseded'), 1, 'mudança do profissional encerra o pedido');

-- Sem repetição, cancelar deixa sem data.
select public.set_next_session((select link from c), (select h + 12 from c), '15:00', 0::smallint);
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.request_session_change((select link from c), 'cancel');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.answer_session_request((select id from public.session_requests where status = 'pending'), true);
select is((select next_session_on from public.care_links), null, 'sem repetição, fica sem data');
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.request_session_change((select link from c), 'cancel') $$, '22023', null, 'sem sessão marcada, não há o que pedir');

-- Data proposta que passou antes da resposta.
reset role;
update public.care_links set next_session_on = (select h + 2 from c) where id = (select link from c);
insert into public.session_requests (care_link_id, kind, session_on, session_time, proposed_on, proposed_time)
select link, 'reschedule', h + 2, '15:00', h - 1, '10:00' from c;
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.answer_session_request((select id from public.session_requests where status = 'pending'), true) $$,
  '22023', null, 'não aceita data que já passou');
select is((select count(*)::int from public.session_requests where status = 'pending'), 1, 'e o pedido continua em aberto');

-- Encerrar o compartilhamento fecha o pedido.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.end_sharing((select link from c));
select is((select count(*)::int from public.session_requests where status = 'pending'), 0, 'compartilhamento encerrado: nenhum pedido em aberto');

select * from finish();
rollback;
