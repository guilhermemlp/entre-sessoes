-- Encerrar compartilhamento e excluir conta. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(21);

-- P: profissional. A: Ana, vinculada a P. B: Bruno, também vinculado a P.
insert into auth.users (id, email, raw_user_meta_data) values
  ('a0000000-0000-0000-0000-00000000000a', 'p@pgtap.local', '{"display_name":"Dra. Paula"}'),
  ('c0000000-0000-0000-0000-00000000000c', 'a@pgtap.local', '{"display_name":"Ana"}'),
  ('d0000000-0000-0000-0000-00000000000d', 'b@pgtap.local', '{"display_name":"Bruno"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/12345', 'SP');

reset role;
insert into public.invites (token, professional_id, patient_name, next_session_on) values
  ('token-ana', 'a0000000-0000-0000-0000-00000000000a', 'Ana pgtap', current_date + 1),
  ('token-bruno', 'a0000000-0000-0000-0000-00000000000a', 'Bruno pgtap', current_date + 2);

select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select public.accept_invite('token-bruno', 'v1');
insert into public.daily_records (user_id, record_date) values (auth.uid(), current_date);

select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.accept_invite('token-ana', 'v1');
insert into public.daily_records (user_id, record_date) values (auth.uid(), current_date);
insert into public.metric_entries (daily_record_id, variable_definition_id, user_id, scale_version_id, value_numeric)
select r.id, v.id, auth.uid(), v.current_version_id, 4
from public.daily_records r, public.variable_definitions v
where r.user_id = auth.uid() and v.key = 'humor' and v.owner_id is null;
update public.metric_entries set value_numeric = 2 where user_id = auth.uid();
insert into public.notes (user_id, kind, record_date, body) values
  (auth.uid(), 'session', current_date, 'Assunto'), (auth.uid(), 'private', current_date, 'Só meu');

-- O que cada um vê em my_care_links.
select is((select count(*)::int from public.my_care_links()), 1, 'Ana vê só o próprio vínculo');
select is((select professional_name from public.my_care_links()), 'Dra. Paula', 'com o nome do profissional');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.log_summary_read((select id from public.care_links where patient_name = 'Ana pgtap'));
select is((select count(*)::int from public.my_care_links()), 0, 'profissional não aparece como paciente');
select is((select count(*)::int from public.daily_records), 2, 'antes: P vê os registros da Ana e do Bruno');

-- Só a própria pessoa encerra.
select throws_ok($$ select public.end_sharing((select id from public.care_links where patient_name = 'Ana pgtap')) $$,
  '42501', null, 'profissional não encerra pelo paciente');
reset role;
create temp table v as select id from public.care_links where patient_name = 'Ana pgtap';
grant select on v to authenticated;
select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select throws_ok($$ select public.end_sharing((select id from v)) $$, '42501', null, 'outro paciente não encerra');

select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select is((select reads::int from public.my_care_links()), 1, 'Ana vê que o resumo foi aberto uma vez');
select lives_ok($$ select public.end_sharing((select id from v)) $$, 'Ana encerra');
select is((select status::text from public.my_care_links()), 'ended', 'o vínculo fica encerrado');
select is((select count(*)::int from public.daily_records) + (select count(*)::int from public.notes), 3,
  'Ana continua com tudo o que registrou');
select is((select count(*)::int from public.share_grants where revoked_at is null), 0, 'as permissões foram revogadas');
select throws_ok($$ select public.end_sharing((select id from v)) $$, '42501', null, 'não encerra duas vezes');

select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.daily_records), 1, 'depois: P só vê os registros do Bruno');
select is((select count(*)::int from public.notes), 0, 'P não vê mais nenhuma anotação da Ana');
select throws_ok($$ select public.delete_my_account() $$, '42501', null, 'profissional não exclui a conta por aqui');

-- Ana exclui a conta, com correção no histórico e convite usado.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select lives_ok($$ select public.delete_my_account() $$, 'Ana exclui a conta');
reset role;
select is((select count(*)::int from auth.users where id = 'c0000000-0000-0000-0000-00000000000c'), 0, 'o login some');
select is((select count(*)::int from public.daily_records where user_id = 'c0000000-0000-0000-0000-00000000000c')
        + (select count(*)::int from public.metric_entries where user_id = 'c0000000-0000-0000-0000-00000000000c')
        + (select count(*)::int from public.record_revisions where user_id = 'c0000000-0000-0000-0000-00000000000c')
        + (select count(*)::int from public.notes where user_id = 'c0000000-0000-0000-0000-00000000000c'), 0,
  'registros, correções e anotações somem');
select is((select count(*)::int from public.care_links where patient_name = 'Ana pgtap')
        + (select count(*)::int from public.invites where patient_name = 'Ana pgtap'), 0,
  'o nome dela some do lado do profissional');
select is((select count(*)::int from public.daily_records where user_id = 'd0000000-0000-0000-0000-00000000000d'), 1,
  'os dados do Bruno continuam');
select is((select count(*)::int from auth.users where id = 'a0000000-0000-0000-0000-00000000000a'), 1,
  'a conta do profissional continua');

select * from finish();
rollback;
