-- Isolamento entre usuários na camada de identidade (doc 04, seção 11).
-- Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(14);

insert into auth.users (id, email, raw_user_meta_data) values
  ('11111111-1111-1111-1111-111111111111', 'ana@pgtap.local', '{"display_name":"Ana"}'),
  ('22222222-2222-2222-2222-222222222222', 'bruno@pgtap.local', '{}');

select is(
  (select count(*)::int from public.profiles where id in ('11111111-1111-1111-1111-111111111111', '22222222-2222-2222-2222-222222222222')),
  2, 'criar conta cria o perfil');
select is(
  (select role::text from public.profiles where id = '11111111-1111-1111-1111-111111111111'),
  'patient', 'conta nova começa como paciente');

-- Agindo como Ana
set local role authenticated;
set local request.jwt.claims = '{"sub":"11111111-1111-1111-1111-111111111111","role":"authenticated"}';

select is((select count(*)::int from public.profiles), 1, 'Ana vê só o próprio perfil');
select is((select count(*)::int from public.profiles where id = '22222222-2222-2222-2222-222222222222'), 0, 'Ana não lê o perfil de Bruno');

select is((select onboarded_at from public.profiles), null, 'conta nova ainda não viu as boas-vindas');
select lives_ok($$ update public.profiles set onboarded_at = now(), reminder_time = '20:30' where id = '11111111-1111-1111-1111-111111111111' $$, 'Ana conclui as boas-vindas e guarda o lembrete');
update public.profiles set onboarded_at = now() where id = '22222222-2222-2222-2222-222222222222';
update public.profiles set display_name = 'Invasão' where id = '22222222-2222-2222-2222-222222222222';
select lives_ok($$ update public.profiles set display_name = 'Ana Souza' where id = '11111111-1111-1111-1111-111111111111' $$, 'Ana altera o próprio nome');
select throws_ok($$ update public.profiles set role = 'professional' where id = '11111111-1111-1111-1111-111111111111' $$, '42501', null, 'Ana não muda o próprio papel direto na tabela');
select throws_ok($$ insert into public.professional_profiles (id, council, council_number, council_state) values ('11111111-1111-1111-1111-111111111111', 'CRP', '06/1', 'SP') $$, '42501', null, 'perfil profissional não se cria direto na tabela');

select lives_ok($$ select public.become_professional('crp', '06/12345', 'sp') $$, 'Ana se cadastra como profissional pela função');
select is((select role::text from public.profiles where id = '11111111-1111-1111-1111-111111111111'), 'professional', 'o papel passa a profissional');

-- Conferência sem RLS
reset role;
select is((select display_name from public.profiles where id = '22222222-2222-2222-2222-222222222222'), null, 'o perfil de Bruno não foi alterado');
select is((select onboarded_at from public.profiles where id = '22222222-2222-2222-2222-222222222222'), null, 'nem as boas-vindas dele');

-- Sem sessão
set local role anon;
select throws_ok($$ select * from public.profiles $$, '42501', null, 'sem login não lê perfis');

select * from finish();
rollback;
