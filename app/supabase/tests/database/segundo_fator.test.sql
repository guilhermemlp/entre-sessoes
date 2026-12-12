-- Verificação em duas etapas cobrada no banco. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(7);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a6000000-0000-0000-0000-00000000000a', 'p@seg.local', '{"display_name":"Dra. Paula"}'),
  ('c6000000-0000-0000-0000-00000000000c', 'a@seg.local', '{"display_name":"Ana"}');

create function pg_temp.como(uid text, nivel text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated', 'aal', nivel)::text, true);
$$;

select pg_temp.como('a6000000-0000-0000-0000-00000000000a', 'aal1');
select lives_ok($$ select public.require_second_factor() $$, 'quem não ligou segue normal');

reset role;
insert into auth.mfa_factors (id, user_id, factor_type, status, secret, created_at, updated_at)
values (gen_random_uuid(), 'a6000000-0000-0000-0000-00000000000a', 'totp', 'unverified', 'x', now(), now());
select pg_temp.como('a6000000-0000-0000-0000-00000000000a', 'aal1');
select lives_ok($$ select public.require_second_factor() $$, 'ligar pela metade não tranca a conta');

reset role;
update auth.mfa_factors set status = 'verified' where user_id = 'a6000000-0000-0000-0000-00000000000a';
select pg_temp.como('a6000000-0000-0000-0000-00000000000a', 'aal1');
select throws_ok($$ select public.require_second_factor() $$, 'PT403', null, 'ligado: só a senha não basta');
select pg_temp.como('a6000000-0000-0000-0000-00000000000a', 'aal2');
select lives_ok($$ select public.require_second_factor() $$, 'com a segunda etapa, passa');
select pg_temp.como('c6000000-0000-0000-0000-00000000000c', 'aal1');
select lives_ok($$ select public.require_second_factor() $$, 'a escolha de uma pessoa não afeta outra');

select set_config('role', 'anon', true), set_config('request.jwt.claims', '{"role":"anon"}', true);
select lives_ok($$ select public.require_second_factor() $$, 'sem conta (convite), passa');
reset role;

select ok(exists (select 1 from pg_db_role_setting s, pg_roles r
  where r.oid = s.setrole and r.rolname = 'authenticator' and 'pgrst.db_pre_request=public.require_second_factor' = any (s.setconfig)),
  'a API chama a conferência antes de cada pedido');

select * from finish();
rollback;
