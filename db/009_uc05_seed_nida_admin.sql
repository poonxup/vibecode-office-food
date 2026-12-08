-- 009_uc05_seed_nida_admin.sql  (UC05, D-UC05-02 revised by 201 on 2026-12-08 15:22 per owner)
-- MANUAL ONE-OFF. Not a migration, no trigger/cron. Run only after 201 orders it in the room.
-- Grants admin to the owner's NIDA Google account ONLY if exactly 1 row matches ALL conditions:
--   id = 7d98acb3-5276-457d-9ff5-2cd6569ba535, email ends with @as.nida.ac.th,
--   email_confirmed_at IS NOT NULL, has an auth.identities row with provider 'google'.
-- Otherwise inserts nothing and raises a NOTICE (stop and report to 201).
-- Pre-check (must return 1):
--   select count(*) from auth.users u where u.id='7d98acb3-5276-457d-9ff5-2cd6569ba535'
--     and lower(u.email) like '%@as.nida.ac.th' and u.email_confirmed_at is not null
--     and exists(select 1 from auth.identities i where i.user_id=u.id and i.provider='google');
do $$
declare v_count int; v_id uuid := '7d98acb3-5276-457d-9ff5-2cd6569ba535';
begin
  select count(*) into v_count from auth.users u
   where u.id = v_id and lower(u.email) like '%@as.nida.ac.th'
     and u.email_confirmed_at is not null
     and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google');
  if v_count <> 1 then
    raise notice 'UC05 NIDA admin seed: % matching rows (need exactly 1) - nothing inserted', v_count;
    return;
  end if;
  insert into public.app_admins(user_id, note)
  values (v_id, 'owner NIDA Google account (D-UC05-02 revised 2026-12-08, ordered by 201)')
  on conflict (user_id) do nothing;
end $$;
