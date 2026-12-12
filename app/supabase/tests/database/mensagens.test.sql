-- Mensagens entre paciente e profissional. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(34);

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

create temp table c as select 'e0000000-0000-0000-0000-00000000000e'::uuid as ana, 'f0000000-0000-0000-0000-00000000000f'::uuid as bruno;
grant select on c to authenticated;
insert into public.care_links (id, professional_id, patient_id, patient_name, consent_version)
select ana, 'a0000000-0000-0000-0000-00000000000a'::uuid, 'c0000000-0000-0000-0000-00000000000c'::uuid, 'Ana', 'v1' from c
union all
select bruno, 'a0000000-0000-0000-0000-00000000000a', 'd0000000-0000-0000-0000-00000000000d', 'Bruno', 'v1' from c;

-- Os dois lados enviam.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select lives_ok($$ select public.send_message((select ana from c), '10000000-0000-0000-0000-000000000001', '  Oi, doutora  ') $$, 'Ana envia');
select results_eq('select body, from_patient from public.messages', $$ values ('Oi, doutora', true) $$, 'sem espaços nas pontas, e como paciente');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.send_message((select ana from c), '10000000-0000-0000-0000-000000000002', 'Oi, Ana') $$, 'P responde');
select is((select from_patient from public.messages where body = 'Oi, Ana'), false, 'como profissional');

-- Reenviar a mesma mensagem (resposta perdida no caminho) não duplica.
select lives_ok($$ select public.send_message((select ana from c), '10000000-0000-0000-0000-000000000002', 'Oi, Ana') $$, 'reenvio não dá erro');
select is((select count(*)::int from public.messages), 2, 'nem duplica');
select throws_ok($$ select public.send_message((select ana from c), '10000000-0000-0000-0000-000000000001', 'outra') $$,
  '22023', null, 'o identificador de uma mensagem do outro lado não serve');

-- Texto vazio ou longo demais.
select throws_ok($$ select public.send_message((select ana from c), gen_random_uuid(), E' \n ') $$, '23514', null, 'não envia vazio');
select throws_ok($$ select public.send_message((select ana from c), gen_random_uuid(), repeat('a', 2001)) $$, '23514', null, 'não envia acima de 2000');

-- Nada se apaga, edita ou grava por fora da função, nem se troca o lado de quem enviou.
select throws_ok($$ update public.messages set body = 'x' $$, '42501', null, 'não edita');
select throws_ok($$ delete from public.messages $$, '42501', null, 'não apaga');
select throws_ok($$ insert into public.messages (care_link_id, client_id, from_patient, body) select ana, gen_random_uuid(), true, 'falsa' from c $$,
  '42501', null, 'não há escrita direta');

-- Quem não é da conversa não lê, não envia e não marca.
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.messages), 0, 'outro profissional não lê');
select throws_ok($$ select public.send_message((select ana from c), gen_random_uuid(), 'oi') $$, '42501', null, 'nem envia');
select throws_ok($$ select public.mark_messages_read((select ana from c), 1) $$, '42501', null, 'nem marca como lida');
select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select is((select count(*)::int from public.messages), 0, 'outro paciente não lê');
select throws_ok($$ select public.send_message((select ana from c), gen_random_uuid(), 'oi') $$, '42501', null, 'nem envia');

-- Sem sessão, nada.
reset role;
select ok(not has_table_privilege('anon', 'public.messages', 'select'), 'sem entrar, não lê');
select ok(not has_function_privilege('anon', 'public.my_unread_messages()', 'execute'), 'nem conta');

-- Não lidas: só as do outro lado.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select results_eq('select care_link_id, unread from public.my_unread_messages()', $$ select ana, 1 from c $$, 'Ana tem 1 não lida');
select lives_ok($$ select public.mark_messages_read((select ana from c), (select max(id) from public.messages)) $$, 'Ana abre a conversa');
select is((select count(*)::int from public.my_unread_messages()), 0, 'e fica sem não lidas');
select lives_ok($$ select public.mark_messages_read((select ana from c), (select min(id) from public.messages)) $$, 'marcar uma anterior');
select is((select count(*)::int from public.my_unread_messages()), 0, 'não volta atrás');
select public.mark_messages_read((select ana from c), 9223372036854775807);
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select is((select unread from public.my_unread_messages()), 1, 'P tem 1 não lida');
select is((select count(*)::int from public.message_reads), 0, 'e não fica sabendo se a Ana leu');
select public.send_message((select ana from c), gen_random_uuid(), 'Até sexta');
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select is((select unread from public.my_unread_messages()), 1, 'marcar além da última não esconde as próximas');

-- Fim do compartilhamento: ninguém envia, a Ana lê, P perde o acesso.
select public.end_sharing((select ana from c));
select throws_ok($$ select public.send_message((select ana from c), gen_random_uuid(), 'oi') $$, '42501', null, 'encerrado: Ana não envia');
select is((select count(*)::int from public.messages), 3, 'mas continua lendo');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select throws_ok($$ select public.send_message((select ana from c), gen_random_uuid(), 'oi') $$, '42501', null, 'P não envia');
select is((select count(*)::int from public.messages), 0, 'P não lê mais');
select is((select count(*)::int from public.my_unread_messages()), 0, 'nem vê que há não lidas');

-- Excluir a conta apaga a conversa. A do Bruno continua.
select public.send_message((select bruno from c), gen_random_uuid(), 'Oi, Bruno');
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.delete_my_account();
reset role;
select is((select count(*)::int from public.messages where care_link_id = (select ana from c))
        + (select count(*)::int from public.message_reads where care_link_id = (select ana from c)), 0, 'a conversa da Ana some');
select is((select count(*)::int from public.messages where care_link_id = (select bruno from c)), 1, 'a do Bruno continua');

select * from finish();
rollback;
