-- A pessoa escolhe, por profissional, o que ele vê: registros diários, frase do dia e assuntos.
-- Só ela muda, só em vínculo ativo, e cada desligamento fica registrado. Desligar não apaga nada.
create function public.set_share_grant(p_link uuid, p_category public.share_category, p_on boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  uid uuid := auth.uid();
  mudou int;
begin
  if not exists (select 1 from public.care_links where id = p_link and patient_id = uid and status = 'active') then
    raise exception 'vínculo não encontrado' using errcode = '42501';
  end if;

  update public.share_grants
  set revoked_at = case when p_on then null else now() end, granted_at = case when p_on then now() else granted_at end
  where care_link_id = p_link and category = p_category and (revoked_at is null) <> p_on;
  get diagnostics mudou = row_count;

  if mudou > 0 and not p_on then
    insert into public.audit_logs (actor_id, action, patient_id, care_link_id) values (uid, 'grant_revoked', uid, p_link);
  end if;
end;
$$;

revoke execute on function public.set_share_grant(uuid, public.share_category, boolean) from public, anon;
grant execute on function public.set_share_grant(uuid, public.share_category, boolean) to authenticated;
