-- O paciente confirma presença na sessão marcada; mudar a data ou o horário desfaz. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a3000000-0000-0000-0000-00000000000a', 'p@conf.local', '{"display_name":"Dra. Paula"}'),
  ('c3000000-0000-0000-0000-00000000000c', 'a@conf.local', '{"display_name":"Ana"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select pg_temp.como('a3000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/12345', 'SP');
reset role;
insert into public.invites (professional_id, patient_name, token, next_session_on, next_session_time) values
  ('a3000000-0000-0000-0000-00000000000a', 'Ana', 'conf-ana', current_date + 3, '15:00');
select pg_temp.como('c3000000-0000-0000-0000-00000000000c');
select public.accept_invite('conf-ana', 'v5');
reset role;
create temp table s as select id, next_session_on as dia, next_session_time as hora from public.care_links
  where patient_id = 'c3000000-0000-0000-0000-00000000000c';
grant select on s to authenticated;

select pg_temp.como('a3000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.confirm_session((select id from s), (select dia from s), (select hora from s)) $$,
  '42501', null, 'o profissional não confirma pelo paciente');
select throws_ok($$ update public.care_links set confirmed_on = next_session_on where id = (select id from s) $$,
  '42501', null, 'nem escrevendo direto na tabela');

select pg_temp.como('c3000000-0000-0000-0000-00000000000c');
select throws_ok($$ select public.confirm_session((select id from s), (select dia + 1 from s), (select hora from s)) $$,
  '22023', null, 'não confirma uma data que não é a marcada');
select lives_ok($$ select public.confirm_session((select id from s), (select dia from s), (select hora from s)) $$, 'confirma');
select ok((select confirmed_on = next_session_on and confirmed_time = next_session_time from public.care_links where id = (select id from s)),
  'a confirmação vale para a sessão marcada');

select pg_temp.como('a3000000-0000-0000-0000-00000000000a');
select public.set_next_session((select id from s), (select dia + 1 from s), (select hora from s), 7::smallint);
select ok((select confirmed_on <> next_session_on from public.care_links where id = (select id from s)),
  'mudar a data desfaz a confirmação');

select pg_temp.como('c3000000-0000-0000-0000-00000000000c');
select public.end_sharing((select id from s));
select throws_ok($$ select public.confirm_session((select id from s), (select dia + 1 from s), (select hora from s)) $$,
  '42501', null, 'vínculo encerrado não confirma');

select * from finish();
rollback;
