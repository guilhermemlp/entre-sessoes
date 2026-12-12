-- "Como acordou?" em cinco pontos. Rodar com: npx supabase test db
begin;
create extension if not exists pgtap with schema extensions;
select plan(4);

select is(
  (select kind::text from public.variable_definitions where owner_id is null and key = 'acordou'),
  'scale5', 'a pergunta aceita de 1 a 5');
select is(
  (select array_length(s.anchors, 1) from public.variable_definitions v
   join public.scale_versions s on s.id = v.current_version_id
   where v.owner_id is null and v.key = 'acordou'),
  5, 'a redação atual tem uma palavra para cada ponto');
select is(
  (select array_length(s.anchors, 1) from public.variable_definitions v
   join public.scale_versions s on s.variable_definition_id = v.id and s.version = 1
   where v.owner_id is null and v.key = 'acordou'),
  3, 'a redação anterior continua guardada');
select ok(
  public.kind_accepts('scale5', 5::smallint) and not public.kind_accepts('scale5', 6::smallint),
  'cinco vale, seis não');

select * from finish();
rollback;
