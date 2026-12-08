-- Helpers are only for RLS of signed-in (incl. guest) users.
revoke execute on function public.is_member(uuid), public.is_admin(uuid), public.can_edit(uuid) from public, anon;
grant execute on function public.is_member(uuid), public.is_admin(uuid), public.can_edit(uuid) to authenticated;
