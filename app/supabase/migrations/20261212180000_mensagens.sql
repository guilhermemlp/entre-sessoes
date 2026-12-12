-- Mensagens: uma conversa por vínculo, só texto. O que foi enviado não muda nem sai,
-- para os dois verem sempre a mesma conversa.

create table public.messages (
  id           bigint generated always as identity primary key,
  care_link_id uuid not null references public.care_links (id) on delete cascade,
  -- Criado no aparelho: reenviar depois de uma falha de conexão não duplica a mensagem.
  client_id    uuid not null,
  from_patient boolean not null,
  body         text not null check (char_length(body) between 1 and 2000),
  created_at   timestamptz not null default now(),
  unique (care_link_id, client_id)
);

create index messages_link_idx on public.messages (care_link_id, id);

-- Até onde cada pessoa leu. Serve só para o número dela: o outro lado nunca vê.
create table public.message_reads (
  care_link_id uuid not null references public.care_links (id) on delete cascade,
  user_id      uuid not null references public.profiles (id) on delete cascade,
  last_read_id bigint not null,
  primary key (care_link_id, user_id)
);

-- O paciente lê sempre, mesmo depois de encerrar. O profissional, só com o vínculo ativo.
create or replace function public.can_read_messages(p_link uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.care_links
    where id = p_link
      and (patient_id = auth.uid() or (professional_id = auth.uid() and status = 'active'))
  );
$$;

alter table public.messages enable row level security;
alter table public.message_reads enable row level security;
revoke all on public.messages, public.message_reads from anon, authenticated;
-- Só leitura: enviar e marcar como lida passam pelas funções abaixo.
grant select on public.messages, public.message_reads to authenticated;

create policy messages_select on public.messages for select to authenticated
  using (public.can_read_messages(care_link_id));
create policy message_reads_select_own on public.message_reads for select to authenticated
  using (user_id = (select auth.uid()));

-- Envia em nome de quem chama. O vínculo fica travado até o fim: as mensagens de uma conversa
-- entram uma por vez, na ordem do id, e nenhuma passa depois de um encerramento.
create or replace function public.send_message(p_link uuid, p_client_id uuid, p_body text)
returns public.messages
language plpgsql
security definer
set search_path = ''
as $$
declare
  l public.care_links;
  m public.messages;
  paciente boolean;
begin
  select * into l from public.care_links
  where id = p_link and status = 'active' and auth.uid() in (patient_id, professional_id)
  for update;
  if l.id is null then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  paciente := l.patient_id = auth.uid();

  select * into m from public.messages where care_link_id = p_link and client_id = p_client_id;
  if m.id is not null then
    if m.from_patient <> paciente then
      raise exception 'identificador já usado' using errcode = '22023';
    end if;
    return m;
  end if;

  insert into public.messages (care_link_id, client_id, from_patient, body)
  values (p_link, p_client_id, paciente, btrim(p_body, E' \t\r\n'))
  returning * into m;
  return m;
end;
$$;

-- Marca como lidas as mensagens até p_upto. Nunca volta atrás nem passa da última que existe.
create or replace function public.mark_messages_read(p_link uuid, p_upto bigint)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  ate bigint;
begin
  if not public.can_read_messages(p_link) then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;
  select max(id) into ate from public.messages where care_link_id = p_link and id <= p_upto;
  if ate is null then
    return;
  end if;
  insert into public.message_reads as r (care_link_id, user_id, last_read_id)
  values (p_link, auth.uid(), ate)
  on conflict (care_link_id, user_id) do update
    set last_read_id = greatest(r.last_read_id, excluded.last_read_id);
end;
$$;

-- Conversas com mensagens do outro lado que a pessoa ainda não leu.
create or replace function public.my_unread_messages()
returns table (care_link_id uuid, unread integer)
language sql
stable
security definer
set search_path = ''
as $$
  select l.id, count(*)::int
  from public.care_links l
  join public.messages m on m.care_link_id = l.id
  left join public.message_reads r on r.care_link_id = l.id and r.user_id = auth.uid()
  where (l.patient_id = auth.uid() or (l.professional_id = auth.uid() and l.status = 'active'))
    and m.from_patient <> (l.patient_id = auth.uid())
    and m.id > coalesce(r.last_read_id, 0)
  group by l.id;
$$;

revoke execute on function public.can_read_messages(uuid), public.send_message(uuid, uuid, text),
  public.mark_messages_read(uuid, bigint), public.my_unread_messages() from public, anon;
grant execute on function public.can_read_messages(uuid), public.send_message(uuid, uuid, text),
  public.mark_messages_read(uuid, bigint), public.my_unread_messages() to authenticated;
