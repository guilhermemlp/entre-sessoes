-- O profissional remove um paciente e exclui a própria conta. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(28);

-- P: profissional da Ana (A) e do Bruno (B). Q: outro profissional, também da Ana.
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

-- Perguntas de P: "irrit" vai ter resposta, "conc" foi ligada mas nunca respondida. De Q: "irrit", também respondida.
create temp table c as select
  (select id from public.variable_definitions where owner_id = 'a0000000-0000-0000-0000-00000000000a' and key = 'irrit') as irrit,
  (select id from public.variable_definitions where owner_id = 'a0000000-0000-0000-0000-00000000000a' and key = 'conc') as conc,
  (select id from public.variable_definitions where owner_id = 'b0000000-0000-0000-0000-00000000000b' and key = 'irrit') as irrit_q;
grant select on c to authenticated;

insert into public.invites (token, professional_id, patient_name, next_session_on, next_session_time, question_ids)
select 'token-ana', 'a0000000-0000-0000-0000-00000000000a'::uuid, 'Ana pgtap', current_date + 1, '15:00'::time, array[irrit, conc] from c
union all
select 'token-bruno', 'a0000000-0000-0000-0000-00000000000a', 'Bruno pgtap', current_date + 2, '15:00', '{}' from c
union all
select 'token-ana-q', 'b0000000-0000-0000-0000-00000000000b', 'Ana no Q', current_date + 3, '15:00', array[irrit_q] from c
union all
select 'token-aberto', 'a0000000-0000-0000-0000-00000000000a', 'Carla', null, null, '{}' from c;

select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select public.accept_invite('token-bruno', 'v1');
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.accept_invite('token-ana', 'v1');
select public.accept_invite('token-ana-q', 'v1');
insert into public.daily_records (user_id, record_date) values (auth.uid(), current_date);
insert into public.metric_entries (daily_record_id, variable_definition_id, user_id, scale_version_id, value_numeric)
select r.id, v.id, auth.uid(), v.current_version_id, 4
from public.daily_records r, public.variable_definitions v, c
where r.user_id = auth.uid() and v.id in (c.irrit, c.irrit_q);

reset role;
create temp table v as select id from public.care_links where patient_name = 'Ana pgtap';
grant select on v to authenticated;
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select public.send_message((select id from v), gen_random_uuid(), 'Oi, doutora');
select public.request_session_change((select id from v), 'cancel');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select public.send_message((select id from v), gen_random_uuid(), 'Oi, Ana');
select public.record_session((select id from v), (now() at time zone 'America/Sao_Paulo')::date, null, 'held');
select public.log_summary_read((select id from v));

-- P remove o Bruno do painel. A conta e os dados do Bruno ficam.
reset role;
create temp table b as select id from public.care_links where patient_name = 'Bruno pgtap';
grant select on b to authenticated;
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select throws_ok($$ select public.end_sharing((select id from b)) $$, '42501', null, 'outro profissional não remove');
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.end_sharing((select id from b)) $$, 'P remove o Bruno');
select is(public.can_view('d0000000-0000-0000-0000-00000000000d', 'daily_records'), false, 'e perde o acesso aos registros dele');
select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select is((select ended_by from public.my_care_links()), 'professional', 'Bruno vê quem encerrou');

-- Exclui.
select pg_temp.como('a0000000-0000-0000-0000-00000000000a');
select lives_ok($$ select public.delete_my_account() $$, 'P exclui a própria conta');
reset role;
select is((select count(*)::int from auth.users where id = 'a0000000-0000-0000-0000-00000000000a')
        + (select count(*)::int from public.profiles where id = 'a0000000-0000-0000-0000-00000000000a')
        + (select count(*)::int from public.professional_profiles where id = 'a0000000-0000-0000-0000-00000000000a'), 0,
  'login, perfil e registro no conselho somem');
select is((select count(*)::int from public.invites where token in ('token-ana', 'token-bruno', 'token-aberto')), 0, 'os convites dele também');
select is((select status from public.invite_info('token-aberto')), 'invalid', 'e o link em aberto deixa de valer');
select is((select count(*)::int from public.variable_definitions where id = (select conc from c)), 0, 'pergunta sem resposta some');
select is((select count(*)::int from public.care_links where patient_name in ('Ana pgtap', 'Bruno pgtap') and status = 'ended'
           and professional_id is null and ended_at is not null and next_session_on is null), 2, 'os dois vínculos ficam encerrados, sem sessão marcada');
select is((select count(*)::int from public.share_grants g join public.care_links l on l.id = g.care_link_id
           where l.professional_id is null and g.revoked_at is null), 0, 'e sem permissão ativa');
select is((select count(*)::int from public.session_requests where care_link_id = (select id from v) and status = 'pending'), 0,
  'nenhum pedido fica em aberto');
select throws_ok($$ update public.care_links set status = 'active' where id = (select id from v) $$, '23514', null,
  'vínculo sem profissional não volta a ficar ativo');

-- A Ana continua com o que é dela.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select is((select count(*)::int from public.metric_entries), 2, 'Ana mantém as respostas');
select is((select label from public.scale_versions where variable_definition_id = (select irrit from c)), 'Irritabilidade',
  'e o texto da pergunta que respondeu');
select results_eq($$ select professional_name, council, professional_left, reads::int from public.my_care_links() where id = (select id from v) $$,
  $$ values ('Dra. Paula', null::text, true, 1) $$, 'vê com quem foi, sem o registro no conselho, e que a conta foi excluída');
select is((select count(*)::int from public.messages), 2, 'continua lendo a conversa');
select throws_ok($$ select public.send_message((select id from v), gen_random_uuid(), 'oi') $$, '42501', null, 'mas não envia');
select is((select count(*)::int from public.sessions), 1, 'mantém as sessões feitas');

-- O vínculo dela com Q não muda.
select is((select professional_left from public.my_care_links() where status = 'active'), false, 'o vínculo com Q continua ativo');
select is((select unread from public.my_unread_messages() where care_link_id = (select id from v)), 1, 'a última mensagem de P continua como não lida');

-- Pergunta sem dono não vira pergunta de todo mundo.
select pg_temp.como('d0000000-0000-0000-0000-00000000000d');
select is((select count(*)::int from public.variable_definitions where id = (select irrit from c)), 0, 'Bruno não vê a pergunta da Ana');
select pg_temp.como('b0000000-0000-0000-0000-00000000000b');
select is((select count(*)::int from public.variable_definitions where id = (select irrit from c)), 0, 'nem Q');

-- Q tem uma pergunta com a mesma chave inicial: a segunda exclusão não pode esbarrar na primeira.
select lives_ok($$ select public.delete_my_account() $$, 'Q também exclui');
reset role;
select is((select count(*)::int from public.metric_entries where user_id = 'c0000000-0000-0000-0000-00000000000c'), 2, 'e a Ana ainda tem as duas respostas');

-- Por fim a Ana exclui a dela, e os vínculos sem profissional vão junto.
select pg_temp.como('c0000000-0000-0000-0000-00000000000c');
select lives_ok($$ select public.delete_my_account() $$, 'Ana exclui a conta depois');
reset role;
select is((select count(*)::int from public.care_links where patient_id = 'c0000000-0000-0000-0000-00000000000c')
        + (select count(*)::int from public.messages where care_link_id = (select id from v)), 0, 'não sobra vínculo nem conversa dela');
select is((select count(*)::int from public.variable_definitions where id in (select irrit from c union select irrit_q from c)), 0,
  'nem as perguntas sem dono que só ela respondeu');

select * from finish();
rollback;
