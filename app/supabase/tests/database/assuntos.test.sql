-- Cada assunto é para a sessão de um profissional, e só ele vê. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(19);

-- P e Q: psicóloga e psiquiatra da Ana (A). B: outro paciente, com vínculo com P.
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
insert into public.invites (professional_id, patient_name, token) values
  ('a0000000-0000-0000-0000-00000000000a', 'Ana', 'assuntos-ana-p'),
  ('b0000000-0000-0000-0000-00000000000b', 'Ana', 'assuntos-ana-q'),
  ('a0000000-0000-0000-0000-00000000000a', 'Bruno', 'assuntos-bruno-p');

-- Ana anota antes de ter profissional: ninguém vê até ela escolher para quem vai.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
insert into public.notes (user_id, kind, record_date, body) values (auth.uid(), 'session', current_date, 'Antes do convite');
select public.accept_invite('assuntos-ana-p', 'v3');
insert into public.daily_records (user_id, record_date) values (auth.uid(), current_date);
select public.accept_invite('assuntos-ana-q', 'v3');
select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select public.accept_invite('assuntos-bruno-p', 'v3');
reset role;
create temp table v as
  select (select id from public.care_links where patient_id = 'c0000000-0000-0000-0000-00000000000c' and professional_id = 'a0000000-0000-0000-0000-00000000000a') as p,
         (select id from public.care_links where patient_id = 'c0000000-0000-0000-0000-00000000000c' and professional_id = 'b0000000-0000-0000-0000-00000000000b') as q,
         (select id from public.care_links where patient_id = 'd0000000-0000-0000-0000-00000000000d') as b;
grant select on v to authenticated;

select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select is((select care_link_id from public.notes where body = 'Antes do convite'), null, 'vincular não compartilha o que foi anotado antes');
select lives_ok($$ insert into public.notes (user_id, kind, record_date, body, care_link_id)
  values (auth.uid(), 'session', current_date, 'Para a Paula', (select p from v)) $$, 'Ana anota para a sessão com P');
select lives_ok($$ insert into public.notes (user_id, kind, record_date, body, care_link_id)
  values (auth.uid(), 'session', current_date, 'Para o Quintino', (select q from v)) $$, 'Ana anota para a sessão com Q');
select throws_ok($$ insert into public.notes (user_id, kind, record_date, body, care_link_id)
  values (auth.uid(), 'session', current_date, 'X', (select b from v)) $$, '42501', null, 'não anota no vínculo de outra pessoa');
select throws_ok($$ insert into public.notes (user_id, kind, record_date, body, care_link_id)
  values (auth.uid(), 'private', current_date, 'X', (select p from v)) $$, '23514', null, '"só você" não tem destinatário');
insert into public.notes (user_id, kind, record_date, body) values
  (auth.uid(), 'private', current_date, 'Só da Ana'), (auth.uid(), 'day', current_date, 'Voltei a correr');

select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select results_eq($$ select body from public.notes where kind = 'session' $$, array['Para a Paula'], 'P vê só o assunto dela, não o que está sem destinatário');
select is((select count(*)::int from public.notes where kind = 'private'), 0, 'P não vê o "só você"');
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select results_eq($$ select body from public.notes where kind = 'session' $$, array['Para o Quintino'], 'Q vê só os assuntos dele');
select is((select count(*)::int from public.notes where kind = 'day'), 1, 'a frase do dia é dos dois');
select is((select count(*)::int from public.daily_records), 1, 'o registro diário é dos dois');
select is((select count(*)::int from public.notes where body = 'Antes do convite'), 0, 'Q também não vê o que está sem destinatário');

-- Ana escolhe para quem vai o assunto antigo.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select lives_ok($$ update public.notes set care_link_id = (select p from v), record_date = current_date where body = 'Antes do convite' $$, 'Ana compartilha o assunto antigo com P');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.notes where body = 'Antes do convite'), 1, 'e só então P vê');

-- Trocar o destinatário troca quem vê.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
update public.notes set care_link_id = (select q from v) where body = 'Para a Paula';
select throws_ok($$ update public.notes set care_link_id = (select b from v) where body = 'Para a Paula' $$, '42501', null, 'não passa para o vínculo de outra pessoa');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.notes where body = 'Para a Paula'), 0, 'P deixa de ver o assunto que passou para Q');
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.notes where body = 'Para a Paula'), 1, 'e Q passa a ver');

-- Encerrar com Q: ele não vê mais, e o assunto não passa para P.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.end_sharing((select q from v));
select is((select count(*)::int from public.notes where kind = 'session'), 3, 'Ana continua com todos os assuntos');
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.notes), 0, 'encerrado: Q não vê mais nada');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select count(*)::int from public.notes where kind = 'session'), 1, 'os assuntos de Q não aparecem para P');

select * from finish();
rollback;
