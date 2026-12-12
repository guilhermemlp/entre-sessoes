-- O que a pessoa escreve sobre o dia deixa de ser "uma frase": até 5.000 caracteres.
-- Assuntos e notas pessoais continuam em 1.000.
alter table public.notes drop constraint notes_body_check;
alter table public.notes add constraint notes_body_check
  check (char_length(body) between 1 and case when kind = 'day' then 5000 else 1000 end);
