-- Compromissos e notas da agenda: só o próprio profissional vê e mexe. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(9);

insert into auth.users (id, email, raw_user_meta_data) values
  ('a4000000-0000-0000-0000-00000000000a', 'p@comp.local', '{"display_name":"Dra. Paula"}'),
  ('b4000000-0000-0000-0000-00000000000b', 'o@comp.local', '{"display_name":"Dr. Otto"}'),
  ('c4000000-0000-0000-0000-00000000000c', 'a@comp.local', '{"display_name":"Ana"}');

create function pg_temp.como(uid text) returns void language sql as $$
  select set_config('role', 'authenticated', true),
         set_config('request.jwt.claims', json_build_object('sub', uid, 'role', 'authenticated')::text, true);
$$;

select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select public.become_professional('CRP', '06/11111', 'SP');
select pg_temp.como('b4000000-0000-0000-0000-00000000000b');
select public.become_professional('CRM', '22222', 'SP');

select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select lives_ok($$ insert into public.agenda_items (professional_id, on_date, at_time, title)
  values ('a4000000-0000-0000-0000-00000000000a', current_date, '14:00', 'Supervisão') $$, 'o profissional anota na própria agenda');
select throws_ok($$ insert into public.agenda_items (professional_id, on_date, title)
  values ('a4000000-0000-0000-0000-00000000000a', current_date, '   ') $$, '23514', null, 'não aceita título vazio');
select throws_ok($$ insert into public.agenda_items (professional_id, on_date, title)
  values ('b4000000-0000-0000-0000-00000000000b', current_date, 'Invasão') $$, '42501', null, 'nem na agenda de outra pessoa');

select pg_temp.como('b4000000-0000-0000-0000-00000000000b');
select is((select count(*) from public.agenda_items), 0::bigint, 'outro profissional não vê');
delete from public.agenda_items;

select pg_temp.como('c4000000-0000-0000-0000-00000000000c');
select is((select count(*) from public.agenda_items), 0::bigint, 'paciente não vê');
select throws_ok($$ insert into public.agenda_items (professional_id, on_date, title)
  values ('c4000000-0000-0000-0000-00000000000c', current_date, 'x') $$, '42501', null, 'paciente não usa a agenda profissional');

select pg_temp.como('a4000000-0000-0000-0000-00000000000a');
select results_eq($$ update public.agenda_items set title = 'Supervisão clínica' returning title $$,
  array['Supervisão clínica'], 'edita o próprio, que continuou lá');
select results_eq($$ delete from public.agenda_items returning title $$, array['Supervisão clínica'], 'e apaga');

insert into public.agenda_items (professional_id, on_date, title)
  values ('a4000000-0000-0000-0000-00000000000a', current_date, 'Fica até excluir a conta');
select public.delete_my_account();
reset role;
select is((select count(*) from public.agenda_items where professional_id = 'a4000000-0000-0000-0000-00000000000a'), 0::bigint,
  'excluir a conta leva a agenda junto');

select * from finish();
rollback;
