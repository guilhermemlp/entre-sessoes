-- Verificação em duas etapas valendo no banco, não só na tela: quem ligou só lê e grava depois do segundo passo.
-- O PostgREST chama esta função antes de cada pedido, então ela cobre as tabelas e todas as funções.
create function public.require_second_factor()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if auth.uid() is not null
     and coalesce(auth.jwt() ->> 'aal', 'aal1') <> 'aal2'
     and exists (select 1 from auth.mfa_factors where user_id = auth.uid() and status = 'verified') then
    raise sqlstate 'PT403' using message = 'falta a segunda etapa';
  end if;
end;
$$;

revoke execute on function public.require_second_factor() from public;
grant execute on function public.require_second_factor() to anon, authenticated, service_role;

alter role authenticator set pgrst.db_pre_request = 'public.require_second_factor';
notify pgrst, 'reload config';
