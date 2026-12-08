-- 010_uc05_seed_owner_admins_2.sql  (UC05, D-UC05-02 final per 201 on 2026-12-08 15:33)
-- MANUAL ONE-OFF, not a migration, no trigger/cron. Supersedes db/008 and db/009 (do not use 008).
-- Adds 2 owner accounts to public.app_admins. Each must match EXACTLY 1 row on its own, else that
-- account is skipped with a NOTICE (stop and report to 201). Idempotent (on conflict do nothing).
--  (1) id 7d98acb3-5276-457d-9ff5-2cd6569ba535, email ends with @as.nida.ac.th
--  (2) email = 'poonxup@gmail.com' exactly (expected id 952fe9a8-...)
--  both: email_confirmed_at IS NOT NULL and an auth.identities row with provider 'google'.
do $$
declare v_n int; v_id uuid;
begin
  select count(*), max(u.id::text)::uuid into v_n, v_id from auth.users u
   where u.id = '7d98acb3-5276-457d-9ff5-2cd6569ba535' and lower(u.email) like '%@as.nida.ac.th'
     and u.email_confirmed_at is not null
     and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google');
  if v_n = 1 then
    insert into public.app_admins(user_id, note)
    values (v_id, 'owner NIDA Google account (D-UC05-02, ordered by 201 2026-12-08)')
    on conflict (user_id) do nothing;
  else raise notice 'NIDA: % matches (need 1) - skipped', v_n; end if;

  select count(*), max(u.id::text)::uuid into v_n, v_id from auth.users u
   where u.email = 'poonxup@gmail.com'
     and u.email_confirmed_at is not null
     and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google');
  if v_n = 1 then
    insert into public.app_admins(user_id, note)
    values (v_id, 'owner Gmail Google account (D-UC05-02, ordered by 201 2026-12-08)')
    on conflict (user_id) do nothing;
  else raise notice 'Gmail: % matches (need 1) - skipped', v_n; end if;
end $$;
