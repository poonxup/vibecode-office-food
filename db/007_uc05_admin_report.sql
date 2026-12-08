-- =====================================================================
-- 007_uc05_admin_report.sql  |  UC05 รายงานการสั่งอาหารของลูกค้าทั้งหมด  |  App v1.5.0
--   - public.app_admins                       : รายชื่อผู้ดูแลระบบ (admin) — client อ่าน/เขียนตรงไม่ได้
--   - public.is_admin()                       : boolean ผู้ใช้ปัจจุบันเป็น admin หรือไม่ (ใช้ซ่อน/แสดงลิงก์ในหน้าเว็บ)
--   - public.admin_order_report(p_from, p_to) : รายงานสรุป/ตามลูกค้า/ตามเมนู ของช่วงวันที่ (เฉพาะ admin)
-- หลักการ (204): SECURITY DEFINER + search_path = '' + ชื่อเต็มทุกตัว; EXECUTE ให้ authenticated เท่านั้น;
--   ตรวจ auth.uid() ใน app_admins ก่อนอ่านข้อมูลทุกครั้ง; ตรวจพารามิเตอร์ฝั่ง DB เอง
-- ไม่ผ่อน RLS ของ orders / order_items / profiles และไม่แก้ข้อมูลเมนู baseline
-- ไม่ใส่แถว admin ในไฟล์นี้ (D-UC05-02: seed บัญชีเจ้าของแยกใน db/008_uc05_seed_owner_admin.sql)
-- apply: uc05_admin_report (ครั้งแรก) และ uc05_admin_report_r2 (ปรับตามคำตัดสิน 201: ชื่อ/เมนู/tie-break; create or replace)
-- ข้อผิดพลาด: SQLSTATE P0001 + DETAIL เป็นรหัส (หน้าเว็บแปลงเป็นข้อความไทย ไม่แสดงข้อความดิบ)
--   UC05_NOT_LOGGED_IN, UC05_FORBIDDEN, UC05_BAD_DATE, UC05_RANGE_ORDER, UC05_RANGE_TOO_LONG
-- =====================================================================

-- ---------- 1) app_admins ----------
create table if not exists public.app_admins (
  user_id     uuid primary key references auth.users (id) on delete cascade,
  created_at  timestamptz not null default now(),
  note        text
);

comment on table public.app_admins is
  'UC05: รายชื่อผู้ดูแลระบบ (admin) 1 แถว = ผู้ใช้ 1 คนที่ดูรายงานการสั่งอาหารของลูกค้าทั้งหมดได้. เพิ่ม/ลบได้ทาง migration หรือ SQL ของผู้ดูแลฐานข้อมูลเท่านั้น; anon/authenticated ไม่มีสิทธิ์ใดๆ บนตารางนี้ (RLS เปิด ไม่มี policy). หน้าเว็บตรวจสิทธิ์ผ่าน public.is_admin()';
comment on column public.app_admins.user_id is
  'ผู้ใช้ที่เป็น admin อ้างอิง auth.users(id) ON DELETE CASCADE (ค่าเดียวกับ auth.uid() / profiles.id)';
comment on column public.app_admins.created_at is
  'วันเวลาที่ให้สิทธิ์ admin (ตั้งอัตโนมัติ)';
comment on column public.app_admins.note is
  'หมายเหตุว่าใคร/ทำไมจึงให้สิทธิ์ (เช่น "owner Google account per D-UC05-02", "203 mock admin ลบหลังทดสอบ")';

alter table public.app_admins enable row level security;
revoke all on table public.app_admins from public, anon, authenticated;
-- ตั้งใจไม่มี policy ใดๆ: client SELECT/INSERT/UPDATE/DELETE ไม่ได้ (ถูกปฏิเสธทั้งระดับ GRANT และ RLS)

-- ---------- 2) is_admin() ----------
create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select auth.uid() is not null
     and exists (select 1 from public.app_admins a where a.user_id = auth.uid());
$$;

comment on function public.is_admin() is
  'UC05: คืน true ถ้าผู้ใช้ที่ล็อกอิน (auth.uid()) อยู่ใน public.app_admins, ไม่เช่นนั้น false. ใช้แค่ซ่อน/แสดงลิงก์รายงานในหน้าเว็บ; การป้องกันข้อมูลจริงอยู่ที่ admin_order_report ซึ่งตรวจสิทธิ์ซ้ำทุกครั้ง. EXECUTE เฉพาะ authenticated';

revoke all on function public.is_admin() from public, anon, authenticated;
grant execute on function public.is_admin() to authenticated;

-- ---------- 3) index รองรับรายงานตามช่วงเวลา ----------
create index if not exists orders_created_at_idx
  on public.orders (created_at);
comment on index public.orders_created_at_idx is
  'UC05: เร่งรายงานตามช่วงวันที่ (ค้นด้วยช่วง created_at ของวันตามเวลา Asia/Bangkok)';

-- ---------- 4) admin_order_report(p_from, p_to) ----------
-- รับ: p_from, p_to เป็นข้อความ 'YYYY-MM-DD' = วันตามปฏิทิน Asia/Bangkok (รวมทั้งสองวัน)
--      (รับเป็น text เพื่อให้วันที่ผิดรูปถูกปฏิเสธด้วยรหัส UC05_BAD_DATE แทน error ดิบของ Postgres)
-- คืน jsonb:
--   { "from": "YYYY-MM-DD", "to": "YYYY-MM-DD", "timezone": "Asia/Bangkok",
--     "summary":     { "bill_count": int, "customer_count": int, "total_amount": numeric },
--     "by_customer": [ { "user_id", "full_name", "email", "bill_count", "total_amount" } ]  -- ยอดรวมมาก→น้อย แล้วอีเมล A–Z
--     "by_menu":     [ { "menu_item_id", "name", "total_qty", "total_amount" } ] }          -- จำนวนมาก→น้อย แล้ว menu_item_id น้อย→มาก
-- ไม่นับบิล status = 'cancelled' (นับทุกสถานะอื่น: confirmed / preparing / completed)
-- จุดเดียวที่กำหนดการเรียงตารางเมนู (201 ยืนยัน: จำนวนรวมมาก→น้อย แล้ว menu_item_id น้อย→มาก, ไม่ใช้ยอดเงิน):
--   บรรทัด `order by m.total_qty desc, m.menu_item_id asc` ใน by_menu ด้านล่าง
-- การเรียงตารางลูกค้า: ยอดรวมมาก→น้อย แล้วอีเมล A–Z (แล้ว user_id กันค่าซ้ำ)
-- ชื่อ-สกุล = profiles.display_name ปัจจุบัน ถ้าไม่มีใช้อีเมล; ตารางเมนูรวมตาม menu_item_id
create or replace function public.admin_order_report(p_from text, p_to text)
returns jsonb
language plpgsql
stable
security definer
set search_path = ''
as $$
declare
  v_uid      uuid := auth.uid();
  v_from     date;
  v_to       date;
  v_start    timestamptz;
  v_end      timestamptz;
  v_result   jsonb;
begin
  -- 1) สิทธิ์ก่อนเสมอ (ผู้ไม่มีสิทธิ์ไม่ได้รู้แม้แต่ผลการตรวจพารามิเตอร์)
  if v_uid is null then
    raise exception 'กรุณาเข้าสู่ระบบก่อนดูรายงาน' using errcode = 'P0001', detail = 'UC05_NOT_LOGGED_IN';
  end if;
  if not exists (select 1 from public.app_admins a where a.user_id = v_uid) then
    raise exception 'ไม่มีสิทธิ์ดูรายงาน' using errcode = 'P0001', detail = 'UC05_FORBIDDEN';
  end if;

  -- 2) พารามิเตอร์: ต้องเป็นวันที่จริงรูปแบบ YYYY-MM-DD
  if p_from is null or p_to is null
     or p_from !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$'
     or p_to   !~ '^[0-9]{4}-[0-9]{2}-[0-9]{2}$' then
    raise exception 'วันที่ไม่ถูกต้อง' using errcode = 'P0001', detail = 'UC05_BAD_DATE';
  end if;
  begin
    v_from := to_date(p_from, 'YYYY-MM-DD');
    v_to   := to_date(p_to,   'YYYY-MM-DD');
  exception when others then
    raise exception 'วันที่ไม่ถูกต้อง' using errcode = 'P0001', detail = 'UC05_BAD_DATE';
  end;
  -- to_date ยอมรับวันเกินเดือน (เช่น 2026-02-30) จึงตรวจว่าแปลงกลับได้ค่าเดิม
  if to_char(v_from, 'YYYY-MM-DD') <> p_from or to_char(v_to, 'YYYY-MM-DD') <> p_to
     or v_from < date '2000-01-01' or v_to > date '2999-12-31' then
    raise exception 'วันที่ไม่ถูกต้อง' using errcode = 'P0001', detail = 'UC05_BAD_DATE';
  end if;
  if v_from > v_to then
    raise exception 'วันที่เริ่มต้องไม่เกินวันที่สิ้นสุด' using errcode = 'P0001', detail = 'UC05_RANGE_ORDER';
  end if;
  if (v_to - v_from) + 1 > 92 then
    raise exception 'ช่วงวันที่ยาวได้ไม่เกิน 92 วัน' using errcode = 'P0001', detail = 'UC05_RANGE_TOO_LONG';
  end if;

  -- 3) ขอบเวลา: 00:00:00 ของ p_from ถึงก่อน 00:00:00 ของวันถัดจาก p_to (เวลา Asia/Bangkok)
  --    เทียบเท่า (created_at at time zone 'Asia/Bangkok')::date between v_from and v_to
  v_start := (v_from::timestamp) at time zone 'Asia/Bangkok';
  v_end   := ((v_to + 1)::timestamp) at time zone 'Asia/Bangkok';

  with bills as (
    select o.id, o.user_id, o.total, o.created_at
    from public.orders o
    where o.created_at >= v_start
      and o.created_at <  v_end
      and o.status <> 'cancelled'
  ),
  cust as (
    select b.user_id,
           count(*)::int  as bill_count,
           sum(b.total)   as total_amount
    from bills b
    group by b.user_id
  ),
  cust_named as (
    -- ชื่อ-สกุล = profiles.display_name ปัจจุบัน (trim; ค่าว่าง/"undefined"/"null" นับว่าไม่มี) ถ้าไม่มีใช้อีเมลแทน
    -- อีเมล = auth.users.email (ถ้าไม่มีใช้ profiles.email)
    select c.user_id, c.bill_count, c.total_amount,
           coalesce(n.display_name, n.email, '') as full_name,
           coalesce(n.email, '') as email
    from cust c
    left join lateral (
      select
        nullif(case when lower(t.dn) in ('undefined', 'null') then '' else t.dn end, '') as display_name,
        nullif(t.em, '') as email
      from (
        select
          regexp_replace(coalesce(p.display_name, ''), '^\s+|\s+$', '', 'g') as dn,
          btrim(coalesce(u.email, p.email, '')) as em
        from (select 1) one
        left join auth.users u on u.id = c.user_id
        left join public.profiles p on p.id = c.user_id
      ) t
    ) n on true
  ),
  menu as (
    -- รวมตาม menu_item_id; ชื่อ = name_snapshot ของบิลล่าสุดในช่วง (ปกติทุกแถวเท่ากัน)
    select i.menu_item_id,
           (array_agg(i.name_snapshot order by b.created_at desc, i.id desc))[1] as name,
           sum(i.qty)::int   as total_qty,
           sum(i.line_total) as total_amount
    from public.order_items i
    join bills b on b.id = i.order_id
    group by i.menu_item_id
  )
  select jsonb_build_object(
    'from', to_char(v_from, 'YYYY-MM-DD'),
    'to',   to_char(v_to,   'YYYY-MM-DD'),
    'timezone', 'Asia/Bangkok',
    'summary', jsonb_build_object(
      'bill_count',     (select count(*)::int from bills),
      'customer_count', (select count(distinct b.user_id)::int from bills b),
      'total_amount',   (select coalesce(sum(b.total), 0)::numeric(12,2) from bills b)
    ),
    'by_customer', coalesce((
      select jsonb_agg(jsonb_build_object(
               'user_id', cn.user_id,
               'full_name', cn.full_name,
               'email', cn.email,
               'bill_count', cn.bill_count,
               'total_amount', cn.total_amount::numeric(12,2))
             order by cn.total_amount desc, cn.email asc, cn.user_id asc)
      from cust_named cn), '[]'::jsonb),
    'by_menu', coalesce((
      select jsonb_agg(jsonb_build_object(
               'menu_item_id', m.menu_item_id,
               'name', m.name,
               'total_qty', m.total_qty,
               'total_amount', m.total_amount::numeric(12,2))
             order by m.total_qty desc, m.menu_item_id asc)
      from menu m), '[]'::jsonb)
  ) into v_result;

  return v_result;
end;
$$;

comment on function public.admin_order_report(text, text) is
  'UC05: รายงานการสั่งอาหารของลูกค้าทั้งหมดตามช่วงวันที่ (เฉพาะ admin ใน public.app_admins; ตรวจทุกครั้งก่อนอ่านข้อมูล). p_from/p_to = YYYY-MM-DD วันตาม Asia/Bangkok รวมทั้งสองวัน, p_from <= p_to, ยาวไม่เกิน 92 วัน. ไม่นับบิล cancelled. คืน jsonb {from,to,timezone,summary{bill_count,customer_count,total_amount},by_customer[{user_id,full_name(=profiles.display_name หรืออีเมล),email,bill_count,total_amount}] เรียงยอดรวมมาก→น้อย แล้วอีเมล A–Z, by_menu[{menu_item_id,name(snapshot ล่าสุดในช่วง),total_qty,total_amount}] รวมตาม menu_item_id เรียงจำนวนมาก→น้อย แล้ว menu_item_id น้อย→มาก}. error P0001 + DETAIL: UC05_NOT_LOGGED_IN/UC05_FORBIDDEN/UC05_BAD_DATE/UC05_RANGE_ORDER/UC05_RANGE_TOO_LONG. EXECUTE เฉพาะ authenticated';

revoke all on function public.admin_order_report(text, text) from public, anon, authenticated;
grant execute on function public.admin_order_report(text, text) to authenticated;
