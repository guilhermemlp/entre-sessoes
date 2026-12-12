-- "Como acordou?" passa de 3 para 5 respostas, como na referência visual da tela Hoje.
-- A redação de antes continua guardada na versão 1 (D-011). As respostas já dadas são levadas para os
-- pontos de mesmo sentido (1 → 2, 2 → 3, 3 → 4); o valor anterior fica em record_revisions.

do $$
declare
  v uuid;
  nova uuid;
begin
  select id into v from public.variable_definitions where owner_id is null and key = 'acordou';

  insert into public.scale_versions (variable_definition_id, version, label, short_label, low_label, high_label, anchors)
  select v, 2, label, short_label, 'muito cansado(a)', 'muito disposto(a)',
         array['Muito cansado(a)', 'Cansado(a)', 'Neutro', 'Bem disposto(a)', 'Muito disposto(a)']
  from public.scale_versions where variable_definition_id = v and version = 1
  returning id into nova;

  update public.variable_definitions set kind = 'scale5', current_version_id = nova where id = v;

  update public.metric_entries
  set value_numeric = value_numeric + 1, scale_version_id = nova
  where variable_definition_id = v;
end;
$$;
