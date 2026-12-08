-- =====================================================================
-- 008_uc05_seed_owner_admin.sql  |  UC05  |  App v1.5.0
-- Seed admin คนแรกตาม D-UC05-02: บัญชี Google ของเจ้าของ poonxup@gmail.com
--
-- เงื่อนไข (D-UC05-02, 201 อนุมัติตามข้อเสนอ hardening ของ 204):
--   - เลือกเฉพาะแถว auth.users ที่ lower(email) = 'poonxup@gmail.com'
--     AND email_confirmed_at IS NOT NULL
--     AND มี identity provider = 'google' ใน auth.identities
--   - Fail-safe: นับจำนวนที่ตรง ถ้าเท่ากับ 1 พอดีจึง insert (on conflict do nothing = รันซ้ำได้)
--     ถ้า 0 หรือมากกว่า 1 ไม่ insert อะไรเลย และ RAISE NOTICE
--   - รันซ้ำแบบ MANUAL เท่านั้น (ไม่มี trigger / cron / อัตโนมัติ)
--     หลังจาก 201 ประกาศในห้องว่าเจ้าของล็อกอินแล้ว (และ 201 สั่งให้รัน)
--   - ก่อนรัน: รัน pre-check ด้านล่าง ถ้าผลไม่ใช่ 1 พอดี ให้หยุดและแจ้ง 201
--
-- สถานะ 2026-12-08: ถูก apply ไปแล้ว 1 ครั้ง (migration uc05_seed_owner_admin) ก่อนคำสั่ง 201
--   ให้รอ — ผลเป็น no-op: นับได้ 0 แถว ไม่ insert อะไร (app_admins = 0 แถว) เพราะยังไม่มีบัญชี
--   poonxup@gmail.com ใน auth.users. ครั้งถัดไป = PENDING รอ 201 สั่ง/ประกาศในห้องเท่านั้น
--
-- Pre-check (รันก่อนทุกครั้ง; ต้องได้ matches = 1):
--   select count(*) as matches
--   from auth.users u
--   where lower(u.email) = 'poonxup@gmail.com'
--     and u.email_confirmed_at is not null
--     and exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'google');
-- =====================================================================

do $$
declare
  v_count int;
  v_uid   uuid;
begin
  select count(*), min(u.id::text)::uuid
    into v_count, v_uid
  from auth.users u
  where lower(u.email) = 'poonxup@gmail.com'
    and u.email_confirmed_at is not null
    and exists (
      select 1 from auth.identities i
      where i.user_id = u.id and i.provider = 'google'
    );

  if v_count = 1 then
    insert into public.app_admins (user_id, note)
    values (v_uid, 'owner (D-UC05-02) poonxup@gmail.com Google')
    on conflict (user_id) do nothing;
    raise notice 'UC05 seed: owner admin ensured (1 match)';
  else
    raise notice 'UC05 seed: % matching accounts (need exactly 1) - nothing inserted; stop and notify 201', v_count;
  end if;
end;
$$;
