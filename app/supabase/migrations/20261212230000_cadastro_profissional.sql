-- O cadastro de profissional passa a ser uma operação só.
-- Antes, o conselho era salvo depois de criar a conta e precisava de sessão. Com a confirmação de
-- e-mail ligada não há sessão nesse momento, e o profissional ficava com conta de paciente.
-- Os metadados só são lidos na criação da conta: editá-los depois não muda o papel.

create or replace function public.save_professional(p_uid uuid, p_council text, p_number text, p_state text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.professional_profiles (id, council, council_number, council_state)
  values (p_uid, upper(trim(p_council)), trim(p_number), upper(trim(p_state)))
  on conflict (id) do update
    set council        = excluded.council,
        council_number = excluded.council_number,
        council_state  = excluded.council_state,
        verified_at    = case
          when public.professional_profiles.council        = excluded.council
           and public.professional_profiles.council_number = excluded.council_number
           and public.professional_profiles.council_state  = excluded.council_state
          then public.professional_profiles.verified_at
          else null
        end;

  update public.profiles set role = 'professional' where id = p_uid;
  perform public.seed_default_questions(p_uid);
end;
$$;

-- Recebe o id de quem vai mudar de papel: só as funções abaixo podem chamar.
revoke execute on function public.save_professional(uuid, text, text, text) from public, anon, authenticated;

create or replace function public.become_professional(p_council text, p_number text, p_state text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null then
    raise exception 'sessão necessária' using errcode = '42501';
  end if;
  perform public.save_professional(auth.uid(), p_council, p_number, p_state);
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, display_name)
  values (new.id, nullif(left(trim(coalesce(new.raw_user_meta_data ->> 'display_name', '')), 80), ''));

  if new.raw_user_meta_data ->> 'council' is not null then
    perform public.save_professional(
      new.id,
      new.raw_user_meta_data ->> 'council',
      new.raw_user_meta_data ->> 'council_number',
      new.raw_user_meta_data ->> 'council_state'
    );
  end if;
  return new;
end;
$$;
