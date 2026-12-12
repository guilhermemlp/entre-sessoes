-- Quem vê o quê: paciente, profissional do vínculo, outro profissional e outro paciente (doc 04, seção 11).
-- Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(35);

-- P: profissional da Ana. Q: outro profissional. A: Ana. B: Bruno, sem vínculo.
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-00000000000a', 'p@pgtap.local', '{"display_name":"Dra. Paula"}'),
  ('b0000000-0000-0000-0000-00000000000b', 'q@pgtap.local', '{"display_name":"Dr. Quintino"}'),
  ('c0000000-0000-0000-0000-00000000000c', 'ana@pgtap.local', '{"display_name":"Ana"}'),
  ('d0000000-0000-0000-0000-00000000000d', 'bruno@pgtap.local', '{"display_name":"Bruno"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

-- Os dois profissionais se cadastram.
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/12345', 'SP');
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select public.become_professional('CRM', '123456', 'RJ');

select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.variable_definitions where owner_id = auth.uid()), 8,
  'profissional começa com as 8 perguntas extras do protótipo');

-- P convida a Ana com a pergunta de irritabilidade.
insert into public.invites (professional_id, patient_name, next_session_on, next_session_time, question_ids)
select auth.uid(), 'Ana', current_date + 1, '15:00', array[(select id from public.variable_definitions where owner_id = auth.uid() and key = 'irrit')];

select is((select status from public.invite_info((select token from public.invites limit 1))), 'valid',
  'convite novo é válido');

-- Ana aceita.
reset role;
create temp table t as select token from public.invites where professional_id = 'a0000000-0000-0000-0000-00000000000a';
grant select on t to authenticated;
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select isnt(public.accept_invite((select token from t), 'v1'), null, 'Ana aceita o convite');
select throws_ok(format('select public.accept_invite(%L, %L)', (select token from t), 'v1'), '22023', null,
  'convite usado não vale de novo');
select is((select count(*)::int from public.share_grants), 3, 'aceite cria as três permissões');
select is((select count(*)::int from public.link_questions), 1, 'aceite liga a pergunta inicial');
select is((select count(*)::int from public.variable_definitions where owner_id is not null), 1,
  'Ana vê só a pergunta extra que responde');

-- Ana registra o dia.
insert into public.daily_records (user_id, record_date) values (auth.uid(), current_date);
insert into public.metric_entries (daily_record_id, variable_definition_id, user_id, scale_version_id, value_numeric)
select r.id, v.id, auth.uid(), v.current_version_id, 4
from public.daily_records r, public.variable_definitions v
where v.key = 'humor' and v.owner_id is null;
insert into public.metric_entries (daily_record_id, variable_definition_id, user_id, scale_version_id, value_numeric)
select r.id, v.id, auth.uid(), v.current_version_id, 2
from public.daily_records r, public.variable_definitions v
where v.key = 'irrit' and v.owner_id is not null;
insert into public.notes (user_id, kind, record_date, body, care_link_id)
values (auth.uid(), 'session', current_date, 'Como dizer não no trabalho',
  (select id from public.care_links where patient_id = auth.uid()));
insert into public.notes (user_id, kind, record_date, body) values
  (auth.uid(), 'private', current_date, 'Pensei muito na minha mãe hoje'),
  (auth.uid(), 'day', current_date, 'Voltei a correr');

select throws_ok($$
  insert into public.metric_entries (daily_record_id, variable_definition_id, user_id, scale_version_id, value_numeric)
  select r.id, v.id, auth.uid(), v.current_version_id, 9
  from public.daily_records r, public.variable_definitions v where v.key = 'energia'
$$, '23514', null, 'valor fora da escala é recusado');

update public.metric_entries set value_numeric = 3
where variable_definition_id = (select id from public.variable_definitions where key = 'humor' and owner_id is null);
select is((select count(*)::int from public.record_revisions), 1, 'correção guarda o valor anterior');

select is((select count(*)::int from public.care_links where next_session_on is not null), 1, 'Ana vê a próxima sessão');
select throws_ok($$ update public.care_links set next_session_on = current_date + 30 $$, '42501', null, 'Ana não muda a agenda do profissional');

-- P vê o que foi compartilhado, menos o "só para mim".
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.daily_records), 1, 'P vê o registro da Ana');
select is((select count(*)::int from public.metric_entries), 2, 'P vê os valores da Ana');
select is((select count(*)::int from public.notes where kind = 'session'), 1, 'P vê o assunto para a sessão');
select is((select count(*)::int from public.notes where kind = 'day'), 1, 'P vê a frase do dia');
select is((select count(*)::int from public.notes where kind = 'private'), 0, 'P NÃO vê o "só para mim"');
select is((select count(*)::int from public.record_revisions), 0, 'P não vê o histórico de correções');
select lives_ok($$ select public.log_summary_read((select id from public.care_links)) $$, 'leitura do resumo é registrada');

-- Q e Bruno não veem nada da Ana.
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.daily_records) + (select count(*)::int from public.metric_entries)
        + (select count(*)::int from public.notes) + (select count(*)::int from public.care_links), 0,
  'outro profissional não vê nada da Ana');
select throws_ok($$ select public.log_summary_read((select id from public.care_links limit 1)) $$, '42501', null,
  'outro profissional não registra leitura de vínculo alheio');

select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select is((select count(*)::int from public.daily_records) + (select count(*)::int from public.notes)
        + (select count(*)::int from public.care_links) + (select count(*)::int from public.invites), 0,
  'outro paciente não vê nada da Ana');
select throws_ok($$ insert into public.invites (professional_id, patient_name) values (auth.uid(), 'X') $$, '42501', null,
  'paciente não cria convite');

-- Ana vê quem leu os dados dela.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.audit_logs where action = 'read_summary'), 1, 'Ana vê a leitura do profissional');

-- Vínculo encerrado: P deixa de ver e de mudar. Antes, com o vínculo ativo, P marca uma sessão como feita.
reset role;
create temp table v as select id from public.care_links where patient_id = 'c0000000-0000-0000-0000-00000000000c';
grant select on v to authenticated;
insert into public.session_requests (care_link_id, kind, session_on, session_time, status, resolved_at)
select id, 'cancel', current_date + 1, '15:00', 'declined', now() from v;
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.record_session((select id from v), current_date - 1, null, 'held') $$,
  'com o vínculo ativo, P marca a sessão como feita');
reset role;
update public.care_links set status = 'ended', ended_at = now(), ended_by = 'patient';
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.daily_records) + (select count(*)::int from public.notes), 0,
  'com o vínculo encerrado, P não vê mais nada');
select is((select count(*)::int from public.sessions), 0, 'encerrado: P não vê as sessões');
select is((select count(*)::int from public.session_requests), 0, 'encerrado: P não vê os pedidos');
select is((select count(*)::int from public.link_questions), 0, 'encerrado: P não vê as perguntas do vínculo');
select throws_ok($$ select public.record_session((select id from v), current_date - 2, null, 'held') $$, '42501', null,
  'encerrado: P não marca sessão');
select throws_ok($$ insert into public.link_questions (care_link_id, variable_definition_id)
  select v.id, d.id from v, public.variable_definitions d where d.owner_id = auth.uid() and d.key <> 'irrit' limit 1 $$, '42501', null,
  'encerrado: P não acrescenta pergunta');
update public.link_questions set disabled_at = now();
select throws_ok($$ delete from public.sessions $$, '42501', null, 'ninguém apaga sessão direto na tabela');
reset role;
select is((select count(*)::int from public.link_questions where care_link_id = (select id from v) and disabled_at is null), 1, 'encerrado: P não desliga pergunta');
select is((select count(*)::int from public.sessions where care_link_id = (select id from v)), 1, 'encerrado: P não apaga sessão');

-- A Ana continua vendo o histórico dela.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.sessions), 1, 'encerrado: Ana continua vendo as sessões');
select is((select count(*)::int from public.session_requests), 1, 'encerrado: Ana continua vendo os pedidos');

select * from finish();
rollback;
