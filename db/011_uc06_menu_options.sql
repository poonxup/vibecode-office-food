-- =====================================================================
-- 011_uc06_menu_options.sql  |  UC06 เลือกชนิดเส้นและน้ำ/แห้ง (ก๋วยเตี๋ยว)  |  App v1.6.0
-- apply (Supabase): uc06_menu_options + uc06_menu_options_r2_place_order (แก้ unnest หลายอาร์กิวเมนต์ที่ใส่ pg_catalog. ไม่ได้)
-- ** ถูกปรับต่อโดย db/012_uc06_option_set_key.sql (คำตัดสิน 201 Q1/Q6/Q8 2026-12-09) — สถานะสุดท้ายดูที่ 012 และ Design/Data_Model.md §13 **
--
-- Master (ข้อมูลหลัก แก้ผ่าน SQL โดยผู้ดูแลเท่านั้น — D-UC06-06):
--   - public.menu_option_groups       : กลุ่มตัวเลือก เช่น "ชนิดเส้น", "น้ำ/แห้ง"
--   - public.menu_options             : ตัวเลือกในแต่ละกลุ่ม เช่น "เส้นเล็ก", "น้ำ"
--   - public.menu_item_option_groups  : ตารางเชื่อม M:N เมนู <-> กลุ่มตัวเลือก (เมนูก๋วยเตี๋ยว = เมนูที่มีแถวในตารางนี้)
-- Snapshot ของการสั่ง (สร้างผ่าน place_order เท่านั้น):
--   - public.order_item_option_sets   : 1 แถว = 1 ชุดตัวเลือก (1 บรรทัดในตะกร้า) ของ order_items แถวหนึ่ง พร้อมจำนวน
--   - public.order_item_options       : ตัวเลือกที่เลือกในชุดนั้น (id + snapshot ชื่อกลุ่ม/ชื่อตัวเลือก)
--   เหตุผลที่ใช้ "ชุด" ใต้ order_items: order_items มี UNIQUE (order_id, menu_item_id) อยู่แล้ว และ migration นี้
--   ต้องเป็น additive เท่านั้น (204 ข้อ 6: ห้าม DROP) จึงคง order_items = 1 แถวต่อเมนูต่อบิล (qty รวมทุกชุด)
--   ทำให้รายงาน UC05 (รวมตาม menu_item_id) ไม่เปลี่ยน และบิลเดิมแสดงผลเหมือนเดิม
-- RPC:
--   - public.place_order(items jsonb) : create or replace (ลายเซ็นเดิม) รับ option_ids เพิ่มแบบไม่บังคับ
--     เปลี่ยน search_path เป็น '' + ชื่อเต็มทุกตัว (เกณฑ์ 204 ข้อ 4)
-- ข้อผิดพลาดใหม่: SQLSTATE P0001 + DETAIL = UC06_BAD_OPTIONS (ข้อความไทยทั่วไป ไม่บอกว่าผิดข้อไหน)
-- ไม่แก้/ไม่ลบข้อมูลเดิม: menu_items, orders, order_items, profiles, app_admins
-- =====================================================================

-- ---------- 1) menu_option_groups ----------
create table if not exists public.menu_option_groups (
  id           integer generated always as identity primary key,
  code         text not null unique check (code ~ '^[a-z][a-z0-9_]{1,40}$'),
  name         text not null check (length(btrim(name)) between 1 and 60),
  is_required  boolean not null default true,
  sort_order   integer not null default 0,
  is_active    boolean not null default true,
  created_at   timestamptz not null default now()
);
comment on table public.menu_option_groups is
  'UC06 Master: กลุ่มตัวเลือกของเมนู (เช่น ชนิดเส้น, น้ำ/แห้ง). ทุกกลุ่มเลือกได้ 1 ค่าต่อบรรทัดเท่านั้น (รอบนี้ไม่รองรับหลายค่า). แก้ได้ผ่าน SQL ของผู้ดูแลเท่านั้น; anon/authenticated อ่านได้เฉพาะ is_active = true (RLS) และเขียนไม่ได้';
comment on column public.menu_option_groups.id is 'รหัสกลุ่ม (identity, PK) ใช้อ้างอิงจาก menu_options / ตารางเชื่อม / snapshot';
comment on column public.menu_option_groups.code is 'รหัสอ่านง่ายภาษาอังกฤษไม่ซ้ำ (a-z, 0-9, _) สำหรับ SQL/ทดสอบ เช่น noodle_type, soup_style';
comment on column public.menu_option_groups.name is 'ชื่อกลุ่มที่แสดงใน dialog เช่น "ชนิดเส้น" (ถูก snapshot ลง order_item_options.group_name_snapshot ตอนสั่ง)';
comment on column public.menu_option_groups.is_required is 'true = บังคับเลือก 1 ค่า (ค่าเริ่มต้น; ทั้ง 2 กลุ่มของ UC06 เป็น true ตาม D-UC06-02); false = เลือกหรือไม่เลือกก็ได้ แต่ไม่เกิน 1 ค่า';
comment on column public.menu_option_groups.sort_order is 'ลำดับแสดงกลุ่มใน dialog (น้อยไปมาก) ใช้เมื่อ menu_item_option_groups.sort_order เท่ากัน';
comment on column public.menu_option_groups.is_active is 'สถานะใช้งาน: true = ใช้งาน (แสดงใน dialog และตรวจใน place_order); false = ปิดใช้ (ไม่แสดง ไม่บังคับ และส่งตัวเลือกของกลุ่มนี้มาจะถูกปฏิเสธ). ห้ามลบกลุ่มที่เคยถูกสั่ง ให้ตั้ง false แทน';
comment on column public.menu_option_groups.created_at is 'วันเวลาที่สร้างแถว (ตั้งอัตโนมัติ)';

-- ---------- 2) menu_options ----------
create table if not exists public.menu_options (
  id               integer generated always as identity primary key,
  option_group_id  integer not null references public.menu_option_groups (id) on delete restrict,
  code             text not null check (code ~ '^[a-z][a-z0-9_]{1,40}$'),
  name             text not null check (length(btrim(name)) between 1 and 60),
  sort_order       integer not null default 0,
  is_active        boolean not null default true,
  created_at       timestamptz not null default now(),
  constraint menu_options_group_code_uniq unique (option_group_id, code),
  constraint menu_options_id_group_uniq unique (id, option_group_id)
);
comment on table public.menu_options is
  'UC06 Master: ตัวเลือกในแต่ละกลุ่ม (เช่น เส้นเล็ก, น้ำ). ไม่มีผลต่อราคา (D-UC06-03). แก้ได้ผ่าน SQL ของผู้ดูแลเท่านั้น; anon/authenticated อ่านได้เฉพาะ is_active = true (RLS) และเขียนไม่ได้';
comment on column public.menu_options.id is 'รหัสตัวเลือก (identity, PK) ที่หน้าเว็บส่งให้ place_order ใน option_ids';
comment on column public.menu_options.option_group_id is 'กลุ่มที่ตัวเลือกนี้สังกัด อ้างอิง menu_option_groups(id) ON DELETE RESTRICT';
comment on column public.menu_options.code is 'รหัสอ่านง่ายภาษาอังกฤษ ไม่ซ้ำภายในกลุ่ม เช่น sen_lek, nam';
comment on column public.menu_options.name is 'ชื่อที่แสดงใน dialog/ตะกร้า เช่น "เส้นเล็ก" (ถูก snapshot ลง order_item_options.option_name_snapshot ตอนสั่ง)';
comment on column public.menu_options.sort_order is 'ลำดับแสดงภายในกลุ่ม (น้อยไปมาก)';
comment on column public.menu_options.is_active is 'สถานะใช้งาน: true = แสดงใน dialog และสั่งได้; false = ปิดชั่วคราว (ไม่แสดง และ place_order ปฏิเสธ). บิลเดิมยังแสดงชื่อจาก snapshot. ห้ามลบตัวเลือกที่เคยถูกสั่ง ให้ตั้ง false แทน';
comment on column public.menu_options.created_at is 'วันเวลาที่สร้างแถว (ตั้งอัตโนมัติ)';
comment on constraint menu_options_id_group_uniq on public.menu_options is 'ให้ order_item_options อ้างอิง (option_id, option_group_id) คู่กันได้ เพื่อบังคับว่าตัวเลือกอยู่ในกลุ่มนั้นจริง';
create index if not exists menu_options_group_sort_idx on public.menu_options (option_group_id, sort_order, id);
comment on index public.menu_options_group_sort_idx is 'รองรับ FK option_group_id และการเรียงตัวเลือกใน dialog';

-- ---------- 3) menu_item_option_groups (M:N) ----------
create table if not exists public.menu_item_option_groups (
  menu_item_id     integer not null references public.menu_items (id) on delete cascade,
  option_group_id  integer not null references public.menu_option_groups (id) on delete restrict,
  sort_order       integer not null default 0,
  created_at       timestamptz not null default now(),
  primary key (menu_item_id, option_group_id)
);
comment on table public.menu_item_option_groups is
  'UC06 ตารางเชื่อม M:N ระหว่าง menu_items กับ menu_option_groups: 1 เมนูมีได้หลายกลุ่ม และ 1 กลุ่มใช้กับหลายเมนูได้. เมนูที่มีแถวในตารางนี้ (และกลุ่ม active) = เมนูที่ต้องเลือกตัวเลือกผ่าน dialog. เปิดใช้กับเมนูอื่นภายหลังได้ด้วยการเพิ่มแถว (D-UC06-01). แก้ผ่าน SQL ของผู้ดูแลเท่านั้น; anon/authenticated อ่านได้เฉพาะแถวที่กลุ่ม active';
comment on column public.menu_item_option_groups.menu_item_id is 'เมนู อ้างอิง menu_items(id) ON DELETE CASCADE';
comment on column public.menu_item_option_groups.option_group_id is 'กลุ่มตัวเลือกที่เมนูนี้ใช้ อ้างอิง menu_option_groups(id) ON DELETE RESTRICT';
comment on column public.menu_item_option_groups.sort_order is 'ลำดับแสดงกลุ่มใน dialog ของเมนูนี้ (น้อยไปมาก)';
comment on column public.menu_item_option_groups.created_at is 'วันเวลาที่ผูกเมนูกับกลุ่ม (ตั้งอัตโนมัติ)';
create index if not exists menu_item_option_groups_group_idx on public.menu_item_option_groups (option_group_id);
comment on index public.menu_item_option_groups_group_idx is 'รองรับ FK option_group_id';

-- ---------- 4) order_item_option_sets (snapshot) ----------
create table if not exists public.order_item_option_sets (
  id                      bigint generated always as identity primary key,
  order_item_id           bigint not null references public.order_items (id) on delete cascade,
  qty                     integer not null check (qty > 0 and qty <= 99),
  options_label_snapshot  text not null,
  created_at              timestamptz not null default now()
);
comment on table public.order_item_option_sets is
  'UC06 snapshot: 1 แถว = 1 ชุดตัวเลือก (= 1 บรรทัดในตะกร้า เช่น "เส้นเล็ก · น้ำ") ของรายการ order_items หนึ่งแถว. order_items.qty = ผลรวม qty ของทุกชุดของแถวนั้น. บิลที่ไม่มีตัวเลือก (บิลเดิม/เมนูทั่วไป) ไม่มีแถวในตารางนี้. สร้างผ่าน place_order เท่านั้น; ผู้ใช้อ่านได้เฉพาะของบิลตนเอง (RLS เหมือน order_items); anon เข้าไม่ถึง';
comment on column public.order_item_option_sets.id is 'รหัสชุด (identity) ใช้เรียงชุดตามลำดับบรรทัดในตะกร้า';
comment on column public.order_item_option_sets.order_item_id is 'รายการในบิลที่ชุดนี้สังกัด อ้างอิง order_items(id) ON DELETE CASCADE';
comment on column public.order_item_option_sets.qty is 'จำนวนของชุดตัวเลือกนี้ 1–99 (ราคาต่อหน่วยเท่า order_items.unit_price_snapshot เพราะตัวเลือกไม่มีผลต่อราคา)';
comment on column public.order_item_option_sets.options_label_snapshot is 'ข้อความสรุปตัวเลือก ณ เวลาสั่ง เช่น "เส้นเล็ก · น้ำ" (ประกอบจากชื่อใน Master ฝั่ง DB เรียงตามลำดับกลุ่ม ไม่รับข้อความจาก client)';
comment on column public.order_item_option_sets.created_at is 'วันเวลาที่บันทึก (เท่ากับเวลาสั่ง)';
create index if not exists order_item_option_sets_item_idx on public.order_item_option_sets (order_item_id);
comment on index public.order_item_option_sets_item_idx is 'รองรับ FK และการดึงชุดตัวเลือกของรายการ';

-- ---------- 5) order_item_options (snapshot) ----------
create table if not exists public.order_item_options (
  id                    bigint generated always as identity primary key,
  option_set_id         bigint not null references public.order_item_option_sets (id) on delete cascade,
  option_group_id       integer not null references public.menu_option_groups (id) on delete restrict,
  option_id             integer not null,
  group_name_snapshot   text not null,
  option_name_snapshot  text not null,
  constraint order_item_options_option_fk foreign key (option_id, option_group_id)
    references public.menu_options (id, option_group_id) on delete restrict,
  constraint order_item_options_set_group_uniq unique (option_set_id, option_group_id)
);
comment on table public.order_item_options is
  'UC06 snapshot: ตัวเลือกที่ลูกค้าเลือกในแต่ละชุด (1 แถวต่อกลุ่ม). เก็บทั้ง id อ้างอิง Master และชื่อ ณ เวลาสั่ง เพื่อให้ประวัติแสดงค่าเดิมแม้ Master ถูกเปลี่ยนชื่อ/ปิดภายหลัง (AC10). สร้างผ่าน place_order เท่านั้น; ผู้ใช้อ่านได้เฉพาะของบิลตนเอง (RLS เหมือน order_items); anon เข้าไม่ถึง';
comment on column public.order_item_options.id is 'รหัสแถว (identity)';
comment on column public.order_item_options.option_set_id is 'ชุดตัวเลือกที่แถวนี้สังกัด อ้างอิง order_item_option_sets(id) ON DELETE CASCADE';
comment on column public.order_item_options.option_group_id is 'กลุ่มของตัวเลือก อ้างอิง menu_option_groups(id) ON DELETE RESTRICT; UNIQUE (option_set_id, option_group_id) = กลุ่มละ 1 ค่าต่อชุด';
comment on column public.order_item_options.option_id is 'ตัวเลือกที่เลือก; FK คู่ (option_id, option_group_id) -> menu_options(id, option_group_id) ON DELETE RESTRICT บังคับว่าตัวเลือกอยู่ในกลุ่มนี้จริง';
comment on column public.order_item_options.group_name_snapshot is 'ชื่อกลุ่ม ณ เวลาสั่ง (คัดลอกจาก menu_option_groups.name โดย place_order)';
comment on column public.order_item_options.option_name_snapshot is 'ชื่อตัวเลือก ณ เวลาสั่ง (คัดลอกจาก menu_options.name โดย place_order)';
create index if not exists order_item_options_group_idx on public.order_item_options (option_group_id);
comment on index public.order_item_options_group_idx is 'รองรับ FK option_group_id (และรายงานตามตัวเลือกในอนาคต)';
create index if not exists order_item_options_option_idx on public.order_item_options (option_id, option_group_id);
comment on index public.order_item_options_option_idx is 'รองรับ FK (option_id, option_group_id)';

-- ---------- 6) สิทธิ์ + RLS ----------
alter table public.menu_option_groups      enable row level security;
alter table public.menu_options            enable row level security;
alter table public.menu_item_option_groups enable row level security;
alter table public.order_item_option_sets  enable row level security;
alter table public.order_item_options      enable row level security;

revoke all on table public.menu_option_groups      from public, anon, authenticated;
revoke all on table public.menu_options            from public, anon, authenticated;
revoke all on table public.menu_item_option_groups from public, anon, authenticated;
revoke all on table public.order_item_option_sets  from public, anon, authenticated;
revoke all on table public.order_item_options      from public, anon, authenticated;

grant select on table public.menu_option_groups      to anon, authenticated;
grant select on table public.menu_options            to anon, authenticated;
grant select on table public.menu_item_option_groups to anon, authenticated;
grant select on table public.order_item_option_sets  to authenticated;
grant select on table public.order_item_options      to authenticated;
-- ไม่มี INSERT/UPDATE/DELETE ให้ anon/authenticated และไม่มี write policy (AC9)

drop policy if exists "menu_option_groups_select_active" on public.menu_option_groups;
create policy "menu_option_groups_select_active" on public.menu_option_groups
  for select to anon, authenticated
  using (is_active = true);

drop policy if exists "menu_options_select_active" on public.menu_options;
create policy "menu_options_select_active" on public.menu_options
  for select to anon, authenticated
  using (
    is_active = true
    and exists (select 1 from public.menu_option_groups g
                where g.id = menu_options.option_group_id and g.is_active = true)
  );

drop policy if exists "menu_item_option_groups_select_active" on public.menu_item_option_groups;
create policy "menu_item_option_groups_select_active" on public.menu_item_option_groups
  for select to anon, authenticated
  using (
    exists (select 1 from public.menu_option_groups g
            where g.id = menu_item_option_groups.option_group_id and g.is_active = true)
  );

drop policy if exists "order_item_option_sets_select_own" on public.order_item_option_sets;
create policy "order_item_option_sets_select_own" on public.order_item_option_sets
  for select to authenticated
  using (
    exists (select 1 from public.order_items i
            join public.orders o on o.id = i.order_id
            where i.id = order_item_option_sets.order_item_id
              and o.user_id = (select auth.uid()))
  );

drop policy if exists "order_item_options_select_own" on public.order_item_options;
create policy "order_item_options_select_own" on public.order_item_options
  for select to authenticated
  using (
    exists (select 1 from public.order_item_option_sets s
            join public.order_items i on i.id = s.order_item_id
            join public.orders o on o.id = i.order_id
            where s.id = order_item_options.option_set_id
              and o.user_id = (select auth.uid()))
  );

-- ---------- 7) Master เริ่มต้น (AC1) ----------
insert into public.menu_option_groups (code, name, is_required, sort_order, is_active) values
  ('noodle_type', 'ชนิดเส้น', true, 10, true),
  ('soup_style',  'น้ำ/แห้ง', true, 20, true)
on conflict (code) do nothing;

insert into public.menu_options (option_group_id, code, name, sort_order, is_active)
select g.id, v.code, v.name, v.sort_order, true
from (values
  ('noodle_type', 'sen_lek',       'เส้นเล็ก',   10),
  ('noodle_type', 'sen_yai',       'เส้นใหญ่',   20),
  ('noodle_type', 'bami_klom',     'บะหมี่กลม',  30),
  ('noodle_type', 'bami_baen',     'บะหมี่แบน',  40),
  ('noodle_type', 'wun_sen',       'วุ้นเส้น',    50),
  ('noodle_type', 'sen_mee',       'เส้นหมี่',   60),
  ('soup_style',  'nam',           'น้ำ',        10),
  ('soup_style',  'haeng',         'แห้ง',       20)
) as v(group_code, code, name, sort_order)
join public.menu_option_groups g on g.code = v.group_code
on conflict (option_group_id, code) do nothing;

-- ผูกเฉพาะ "ก๋วยเตี๋ยวเรือ" (เลือกด้วยชื่อ ไม่ hardcode id) — ต้องเจอ 1 แถวพอดี ไม่งั้นยกเลิก migration
do $$
declare v_cnt integer;
begin
  select count(*) into v_cnt from public.menu_items where name = 'ก๋วยเตี๋ยวเรือ';
  if v_cnt <> 1 then
    raise exception 'UC06 seed: expected exactly 1 menu item named ก๋วยเตี๋ยวเรือ, found %', v_cnt;
  end if;
end $$;

insert into public.menu_item_option_groups (menu_item_id, option_group_id, sort_order)
select m.id, g.id, g.sort_order
from public.menu_items m
join public.menu_option_groups g on g.code in ('noodle_type', 'soup_style')
where m.name = 'ก๋วยเตี๋ยวเรือ'
on conflict (menu_item_id, option_group_id) do nothing;

-- ---------- 8) RPC: place_order (UC03 + UC06) ----------
-- รับ: items = [{"menu_item_id": 4, "qty": 2, "option_ids": [1, 7]}, {"menu_item_id": 1, "qty": 1}, ...]
--   option_ids ไม่บังคับ (เมนูที่ไม่มีกลุ่มตัวเลือก: ไม่ส่ง หรือส่ง [] ได้) ฟิลด์อื่น (price, total, user_id, ชื่อ) ถูกละเลย
-- กติกา UC06 (ทุกข้อฝั่ง DB, ไม่ผ่านข้อใด = ปฏิเสธทั้งบิล DETAIL UC06_BAD_OPTIONS):
--   option_ids ต้องเป็น array ของจำนวนเต็ม; ไม่ซ้ำ; ทุก id มีจริง active และกลุ่ม active และกลุ่มผูกกับเมนูนั้น;
--   กลุ่มละไม่เกิน 1 ค่า; ครบทุกกลุ่มบังคับ (is_required) ที่ active ของเมนูนั้น;
--   เมนูที่ไม่มีกลุ่ม active ผูกอยู่ ห้ามส่ง option_ids ที่ไม่ว่าง
-- บรรทัดที่เมนู + ชุดตัวเลือกเดียวกันรวม qty; order_items 1 แถวต่อเมนู (qty รวมทุกชุด ≤ 99)
create or replace function public.place_order(items jsonb)
returns uuid
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_uid        uuid := auth.uid();
  v_elem       jsonb;
  v_id_j       jsonb;
  v_qty_j      jsonb;
  v_opts_j     jsonb;
  v_opt_j      jsonb;
  v_id_n       numeric;
  v_qty_n      numeric;
  v_opt_n      numeric;
  v_opts       integer[];
  v_key        text;
  v_line_menu  integer[] := '{}';
  v_line_key   text[]    := '{}';
  v_line_qty   integer[] := '{}';
  v_ids        integer[] := '{}';
  v_qtys       integer[] := '{}';
  v_pos        integer;
  v_cnt        integer;
  v_i          integer;
  v_order_id   uuid;
  v_item_id    bigint;
  v_set_id     bigint;
  v_total      numeric(10,2);
  v_label      text;
begin
  if v_uid is null then
    raise exception 'กรุณาเข้าสู่ระบบก่อนยืนยันคำสั่งซื้อ' using errcode = 'P0001', detail = 'UC03_NOT_LOGGED_IN';
  end if;

  if items is null or jsonb_typeof(items) <> 'array' then
    raise exception 'รูปแบบรายการสั่งซื้อไม่ถูกต้อง' using errcode = 'P0001', detail = 'UC03_BAD_ITEMS';
  end if;
  v_cnt := jsonb_array_length(items);
  if v_cnt = 0 then
    raise exception 'ตะกร้าว่าง กรุณาเลือกเมนูก่อนยืนยันสั่งซื้อ' using errcode = 'P0001', detail = 'UC03_EMPTY_CART';
  end if;
  if v_cnt > 50 then
    raise exception 'รายการสั่งซื้อมากเกินไป' using errcode = 'P0001', detail = 'UC03_BAD_ITEMS';
  end if;

  -- (ก) ตรวจรูปแบบทุกบรรทัด แล้วรวมบรรทัดที่ (เมนู, ชุดตัวเลือก) เดียวกัน
  for v_elem in select value from pg_catalog.jsonb_array_elements(items) loop
    if jsonb_typeof(v_elem) <> 'object' then
      raise exception 'รูปแบบรายการสั่งซื้อไม่ถูกต้อง' using errcode = 'P0001', detail = 'UC03_BAD_ITEMS';
    end if;
    v_id_j   := v_elem -> 'menu_item_id';
    v_qty_j  := v_elem -> 'qty';
    v_opts_j := v_elem -> 'option_ids';
    if v_id_j is null or jsonb_typeof(v_id_j) <> 'number' then
      raise exception 'รูปแบบรายการสั่งซื้อไม่ถูกต้อง' using errcode = 'P0001', detail = 'UC03_BAD_ITEMS';
    end if;
    if v_qty_j is null or jsonb_typeof(v_qty_j) <> 'number' then
      raise exception 'จำนวนที่สั่งไม่ถูกต้อง' using errcode = 'P0001', detail = 'UC03_BAD_QTY';
    end if;
    v_id_n  := (v_id_j  #>> '{}')::numeric;
    v_qty_n := (v_qty_j #>> '{}')::numeric;
    if v_id_n <> trunc(v_id_n) or v_id_n < 1 or v_id_n > 2147483647 then
      raise exception 'ไม่พบเมนูที่เลือก' using errcode = 'P0001', detail = 'UC03_ITEM_NOT_FOUND';
    end if;
    if v_qty_n <> trunc(v_qty_n) or v_qty_n < 1 or v_qty_n > 99 then
      raise exception 'จำนวนที่สั่งต้องเป็นจำนวนเต็ม 1 ถึง 99' using errcode = 'P0001', detail = 'UC03_BAD_QTY';
    end if;

    -- option_ids: ไม่มี / null / [] = ไม่มีตัวเลือก ; อย่างอื่นต้องเป็น array ของจำนวนเต็มบวก ไม่เกิน 10 ค่า
    v_opts := '{}';
    if v_opts_j is not null and jsonb_typeof(v_opts_j) <> 'null' then
      if jsonb_typeof(v_opts_j) <> 'array' or jsonb_array_length(v_opts_j) > 10 then
        raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
      end if;
      for v_opt_j in select value from pg_catalog.jsonb_array_elements(v_opts_j) loop
        if jsonb_typeof(v_opt_j) <> 'number' then
          raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
        end if;
        v_opt_n := (v_opt_j #>> '{}')::numeric;
        if v_opt_n <> trunc(v_opt_n) or v_opt_n < 1 or v_opt_n > 2147483647 then
          raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
        end if;
        if v_opt_n::integer = any (v_opts) then   -- ส่ง id ซ้ำ
          raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
        end if;
        v_opts := v_opts || v_opt_n::integer;
      end loop;
    end if;
    select coalesce(pg_catalog.string_agg(x::text, ',' order by x), '') into v_key
      from unnest(v_opts) as t(x);

    -- รวมบรรทัดเมนู+ชุดเดียวกัน
    v_pos := null;
    for v_i in 1 .. coalesce(pg_catalog.array_length(v_line_menu, 1), 0) loop
      if v_line_menu[v_i] = v_id_n::integer and v_line_key[v_i] = v_key then v_pos := v_i; exit; end if;
    end loop;
    if v_pos is null then
      v_line_menu := v_line_menu || v_id_n::integer;
      v_line_key  := v_line_key  || v_key;
      v_line_qty  := v_line_qty  || v_qty_n::integer;
    else
      v_line_qty[v_pos] := v_line_qty[v_pos] + v_qty_n::integer;
    end if;

    -- qty รวมต่อเมนู (order_items 1 แถวต่อเมนู) ต้องไม่เกิน 99
    v_pos := pg_catalog.array_position(v_ids, v_id_n::integer);
    if v_pos is null then
      v_ids  := v_ids  || v_id_n::integer;
      v_qtys := v_qtys || v_qty_n::integer;
    else
      v_qtys[v_pos] := v_qtys[v_pos] + v_qty_n::integer;
      if v_qtys[v_pos] > 99 then
        raise exception 'จำนวนที่สั่งต้องเป็นจำนวนเต็ม 1 ถึง 99' using errcode = 'P0001', detail = 'UC03_BAD_QTY';
      end if;
    end if;
  end loop;

  -- (ข) ล็อกแถวเมนู แล้วตรวจว่ามีอยู่จริงและพร้อมขายทุกรายการ
  perform 1 from public.menu_items where id = any (v_ids) for share;
  select count(*) into v_cnt from public.menu_items where id = any (v_ids);
  if v_cnt <> coalesce(pg_catalog.array_length(v_ids, 1), 0) then
    raise exception 'ไม่พบเมนูที่เลือก' using errcode = 'P0001', detail = 'UC03_ITEM_NOT_FOUND';
  end if;
  if exists (select 1 from public.menu_items where id = any (v_ids) and is_available is not true) then
    raise exception 'มีเมนูที่ไม่พร้อมจำหน่ายในขณะนี้' using errcode = 'P0001', detail = 'UC03_ITEM_UNAVAILABLE';
  end if;

  -- (ค) UC06: ตรวจตัวเลือกทุกบรรทัดกับ Master (ล็อก Master กันถูกปิดระหว่างทำรายการ)
  perform 1 from public.menu_options for share;
  for v_i in 1 .. pg_catalog.array_length(v_line_menu, 1) loop
    v_opts := case when v_line_key[v_i] = '' then '{}'::integer[]
                   else pg_catalog.string_to_array(v_line_key[v_i], ',')::integer[] end;
    -- ทุกตัวเลือกต้อง: มีจริง, active, กลุ่ม active, กลุ่มผูกกับเมนูนี้
    select count(*) into v_cnt
      from public.menu_options o
      join public.menu_option_groups g on g.id = o.option_group_id and g.is_active = true
      join public.menu_item_option_groups l on l.option_group_id = g.id and l.menu_item_id = v_line_menu[v_i]
     where o.id = any (v_opts) and o.is_active = true;
    if v_cnt <> coalesce(pg_catalog.array_length(v_opts, 1), 0) then
      raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
    end if;
    -- กลุ่มละไม่เกิน 1 ค่า
    select count(distinct o.option_group_id) into v_cnt
      from public.menu_options o where o.id = any (v_opts);
    if v_cnt <> coalesce(pg_catalog.array_length(v_opts, 1), 0) then
      raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
    end if;
    -- ครบทุกกลุ่มบังคับที่ active ของเมนูนี้
    if exists (
      select 1
        from public.menu_item_option_groups l
        join public.menu_option_groups g on g.id = l.option_group_id and g.is_active = true and g.is_required = true
       where l.menu_item_id = v_line_menu[v_i]
         and not exists (select 1 from public.menu_options o
                          where o.option_group_id = g.id and o.id = any (v_opts))
    ) then
      raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
    end if;
  end loop;

  -- (ง) สร้างบิล (ยอดรวมจากราคาเมนูจริงในฐานข้อมูล ตัวเลือกไม่มีผลต่อราคา)
  select sum(m.price * q.qty) into v_total
    from unnest(v_ids, v_qtys) as q(id, qty)
    join public.menu_items m on m.id = q.id;

  insert into public.orders (user_id, total, status)
  values (v_uid, v_total, 'confirmed')
  returning id into v_order_id;

  insert into public.order_items (order_id, menu_item_id, name_snapshot, unit_price_snapshot, qty, line_total)
  select v_order_id, m.id, m.name, m.price, q.qty, m.price * q.qty
    from unnest(v_ids, v_qtys) with ordinality as q(id, qty, ord)
    join public.menu_items m on m.id = q.id
   order by q.ord;

  -- (จ) snapshot ชุดตัวเลือก (ชื่อมาจาก Master ฝั่ง DB เท่านั้น)
  for v_i in 1 .. pg_catalog.array_length(v_line_menu, 1) loop
    continue when v_line_key[v_i] = '';
    v_opts := pg_catalog.string_to_array(v_line_key[v_i], ',')::integer[];
    select i.id into v_item_id
      from public.order_items i
     where i.order_id = v_order_id and i.menu_item_id = v_line_menu[v_i];
    select pg_catalog.string_agg(o.name, ' · ' order by l.sort_order, g.sort_order, g.id)
      into v_label
      from public.menu_options o
      join public.menu_option_groups g on g.id = o.option_group_id
      join public.menu_item_option_groups l on l.option_group_id = g.id and l.menu_item_id = v_line_menu[v_i]
     where o.id = any (v_opts);
    insert into public.order_item_option_sets (order_item_id, qty, options_label_snapshot)
    values (v_item_id, v_line_qty[v_i], v_label)
    returning id into v_set_id;
    insert into public.order_item_options (option_set_id, option_group_id, option_id, group_name_snapshot, option_name_snapshot)
    select v_set_id, g.id, o.id, g.name, o.name
      from public.menu_options o
      join public.menu_option_groups g on g.id = o.option_group_id
      join public.menu_item_option_groups l on l.option_group_id = g.id and l.menu_item_id = v_line_menu[v_i]
     where o.id = any (v_opts)
     order by l.sort_order, g.sort_order, g.id;
  end loop;

  return v_order_id;
end;
$$;

comment on function public.place_order(jsonb) is
  'UC03+UC06: บันทึกคำสั่งซื้อของผู้ใช้ที่ล็อกอิน (EXECUTE เฉพาะ authenticated). รับ items = [{menu_item_id, qty, option_ids?}]; user_id = auth.uid(); DB อ่านราคา/ชื่อเมนูและชื่อตัวเลือกจากตารางจริงแล้ว snapshot + คำนวณยอดเอง (ตัวเลือกไม่มีผลต่อราคา); ฟิลด์อื่นจาก client ถูกละเลย; ปฏิเสธทั้งบิลเมื่อ: ตะกร้าว่าง, qty ไม่ใช่จำนวนเต็ม 1-99 (รวมต่อเมนู), เมนูไม่มีจริง/ไม่พร้อมขาย, ตัวเลือกไม่ครบ/เกิน 1 ต่อกลุ่ม/ซ้ำ/ไม่ใช่ของเมนูนั้น/ไม่มีจริง/inactive/ส่งให้เมนูที่ไม่มีกลุ่ม (DETAIL UC06_BAD_OPTIONS); order_items 1 แถวต่อเมนู + order_item_option_sets 1 แถวต่อชุดตัวเลือก; คืน uuid ของคำสั่งซื้อ. SECURITY DEFINER, search_path ว่าง';

revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to authenticated;
