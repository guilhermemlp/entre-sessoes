-- A pessoa liga e desliga, por profissional, o que cada um vê. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(13);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a1000000-0000-0000-0000-00000000000a', 'p@perm.local', '{"display_name":"Dra. Paula"}'),
  ('b1000000-0000-0000-0000-00000000000b', 'q@perm.local', '{"display_name":"Dr. Quintino"}'),
  ('c1000000-0000-0000-0000-00000000000c', 'a@perm.local', '{"display_name":"Ana"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select pg_temp.como('a1000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/12345', 'SP');
select pg_temp.como('b1000000-0000-0000-0000-00000000000b');
select public.become_professional('CRM', '123456', 'RJ');
reset role;
insert into public.invites (professional_id, patient_name, token) values
  ('a1000000-0000-0000-0000-00000000000a', 'Ana', 'perm-ana-p'),
  ('b1000000-0000-0000-0000-00000000000b', 'Ana', 'perm-ana-q');

select pg_temp.como('c1000000-0000-0000-0000-00000000000c');
select public.accept_invite('perm-ana-p', 'v5');
select public.accept_invite('perm-ana-q', 'v5');
reset role;
create temp table v as
  select (select id from public.care_links where patient_id = 'c1000000-0000-0000-0000-00000000000c' and professional_id = 'a1000000-0000-0000-0000-00000000000a') as p;
grant select on v to authenticated;

select pg_temp.como('c1000000-0000-0000-0000-00000000000c');
insert into public.daily_records (user_id, record_date) values (auth.uid(), current_date);
insert into public.notes (user_id, kind, record_date, body, care_link_id)
  values (auth.uid(), 'session', current_date, 'Para a Paula', (select p from v)), (auth.uid(), 'day', current_date, 'Voltei a correr', null);

select lives_ok($$ select public.set_share_grant((select p from v), 'daily_records', false) $$, 'Ana desliga os registros para P');
select pg_temp.como('a1000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.daily_records), 0, 'P não vê mais os registros');
select is((select count(*)::int from public.notes), 2, 'mas continua vendo a frase e o assunto');
select pg_temp.como('b1000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.daily_records), 1, 'para Q nada mudou');

select pg_temp.como('c1000000-0000-0000-0000-00000000000c');
select public.set_share_grant((select p from v), 'day_phrase', false);
select public.set_share_grant((select p from v), 'session_notes', false);
select is((select count(*)::int from public.daily_records) + (select count(*)::int from public.notes), 3, 'Ana continua com tudo');
select is((select count(*)::int from public.audit_logs where action = 'grant_revoked'), 3, 'cada desligamento fica registrado');
select pg_temp.como('a1000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.notes), 0, 'P não vê frase nem assunto');

select pg_temp.como('c1000000-0000-0000-0000-00000000000c');
select public.set_share_grant((select p from v), 'daily_records', true);
select pg_temp.como('a1000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.daily_records), 1, 'ligado de novo, P volta a ver');

select throws_ok($$ select public.set_share_grant((select p from v), 'daily_records', true) $$, '42501', null, 'o profissional não liga o próprio acesso');
select pg_temp.como('b1000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.set_share_grant((select p from v), 'daily_records', false) $$, '42501', null, 'outra pessoa não mexe');
select pg_temp.como('c1000000-0000-0000-0000-00000000000c');
select public.end_sharing((select p from v));
select throws_ok($$ select public.set_share_grant((select p from v), 'daily_records', true) $$, '42501', null, 'encerrado não religa');
reset role;
select is((select count(*)::int from public.share_grants where care_link_id = (select p from v) and revoked_at is null), 0, 'tudo continua desligado depois de encerrar');
select is(has_function_privilege('anon', 'public.set_share_grant(uuid,public.share_category,boolean)', 'execute'), false, 'quem não entrou não chama');

select * from finish();
rollback;
