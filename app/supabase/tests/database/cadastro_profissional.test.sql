-- Com confirmação de e-mail ligada, o cadastro termina sem sessão.
-- O registro no conselho vai junto com a criação da conta, então o papel já nasce certo.
begin;
create extension if not exists pgtap with schema extensions;
select plan(8);

insert into auth.users (id, email, raw_user_meta_data) values
  ('c0000000-0000-0000-0000-000000000001', 'cad-pro@teste.local',
   '{"display_name": "Clara", "council": "crp", "council_number": " 06/12345 ", "council_state": "sp"}'),
  ('c0000000-0000-0000-0000-000000000002', 'cad-pac@teste.local', '{"display_name": "Davi"}'),
  ('c0000000-0000-0000-0000-000000000003', 'cad-papel@teste.local', '{"role": "professional"}');

select is((select role::text from public.profiles where id = 'c0000000-0000-0000-0000-000000000001'),
  'professional', 'cadastro com conselho cria conta de profissional, mesmo sem sessão');
select is((select display_name from public.profiles where id = 'c0000000-0000-0000-0000-000000000001'),
  'Clara', 'o nome do cadastro é mantido');
select results_eq(
  $$select council, council_number, council_state::text from public.professional_profiles
    where id = 'c0000000-0000-0000-0000-000000000001'$$,
  $$values ('CRP', '06/12345', 'SP')$$, 'conselho, número e estado ficam salvos');
select is((select verified_at from public.professional_profiles where id = 'c0000000-0000-0000-0000-000000000001'),
  null, 'o registro nasce sem verificação');
select is((select role::text from public.profiles where id = 'c0000000-0000-0000-0000-000000000002'),
  'patient', 'cadastro sem conselho continua sendo de paciente');
select is((select role::text from public.profiles where id = 'c0000000-0000-0000-0000-000000000003'),
  'patient', 'pedir o papel nos metadados não muda o papel');

-- Mudar os metadados depois do cadastro não promove ninguém.
update auth.users
  set raw_user_meta_data = '{"council": "CRM", "council_number": "123", "council_state": "RJ"}'
  where id = 'c0000000-0000-0000-0000-000000000002';
select is((select role::text from public.profiles where id = 'c0000000-0000-0000-0000-000000000002'),
  'patient', 'editar os metadados depois não muda o papel');

select throws_ok(
  $$insert into auth.users (id, email, raw_user_meta_data) values
    ('c0000000-0000-0000-0000-000000000004', 'cad-ruim@teste.local',
     '{"council": "XYZ", "council_number": "123", "council_state": "SP"}')$$,
  '23514', null, 'conselho inválido impede o cadastro, sem conta pela metade');

select * from finish();
rollback;
