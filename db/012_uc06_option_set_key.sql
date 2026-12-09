-- =====================================================================
-- 012_uc06_option_set_key.sql  |  UC06 (ต่อจาก 011) ตามคำตัดสิน 201 วันที่ 2026-12-09  |  App v1.6.0
-- apply (Supabase): uc06_option_set_key
--
-- คำตัดสินที่ implement:
--   Q1  1 ชุดตัวเลือก = 1 แถว order_items: เพิ่ม order_items.option_set_key (text not null default '' — บิลเดิมได้ '')
--       แล้วสร้าง UNIQUE INDEX (order_id, menu_item_id, option_set_key) "ก่อน" แล้วจึงลบ UNIQUE เดิม (order_id, menu_item_id)
--       ใน transaction เดียวกัน (ไม่มีช่วงเวลาที่ซ้ำได้) — ไม่ลบ/ไม่แก้ข้อมูลเดิม; เมนูไม่มีตัวเลือกยังเป็น 1 แถวต่อบิลเหมือนเดิม
--   Q2  ชุดเดียวกันส่งซ้ำใน payload = รวมเป็นแถวเดียว (qty รวม)   Q3 เพดาน 1–99 ต่อแถว (ต่อชุด)
--   Q4  เมนูไม่มีกลุ่ม: option_ids ไม่ส่ง / null / [] ผ่าน         Q5 id ซ้ำ = ปฏิเสธ
--   Q6  กลุ่มไม่มี is_active (ลบคอลัมน์ที่ 011 เพิ่งสร้าง); ถ้ากลุ่มบังคับไม่เหลือตัวเลือก active => RPC ปฏิเสธ
--   Q8  ห้ามลบตัวเลือกรอบนี้ FK RESTRICT ทั้งหมด snapshot เก็บชื่อเป็นข้อความ
--   Q16/Q17 place_order atomic ทั้งบิล, ข้อความไทยทั่วไป, รหัส UC06_* อยู่ใน DETAIL
-- ปรับโครงสร้าง snapshot ของ 011 (ยังไม่เคยมีข้อมูล 0 แถว, ไม่มีเวอร์ชันเว็บใดใช้): ลบ order_item_option_sets / order_item_options
--   ชุดแรก แล้วสร้าง order_item_options ใหม่ที่อ้างอิง order_items(id) ตรง (1 แถวต่อกลุ่มต่อรายการ)
--   มีการตรวจในสคริปต์ว่าทั้งสองตารางว่างก่อนลบ ไม่ว่างจะยกเลิกทั้ง migration
-- ไม่แตะข้อมูลจริง: menu_items, orders, order_items (แค่เพิ่มคอลัมน์ค่า ''), profiles, app_admins
-- =====================================================================

-- ---------- 0) ตรวจว่าตาราง snapshot ชุดแรกยังว่าง ----------
do $$
begin
  if exists (select 1 from public.order_item_options) or exists (select 1 from public.order_item_option_sets) then
    raise exception 'UC06 r3: snapshot tables from 011 are not empty; abort';
  end if;
end $$;

-- ---------- 1) Q6: กลุ่มตัวเลือกไม่มี is_active ----------
drop policy if exists "menu_options_select_active" on public.menu_options;
drop policy if exists "menu_item_option_groups_select_active" on public.menu_item_option_groups;
drop policy if exists "menu_option_groups_select_active" on public.menu_option_groups;
alter table public.menu_option_groups drop column if exists is_active;

comment on table public.menu_option_groups is
  'UC06 Master: กลุ่มตัวเลือกของเมนู (เช่น ชนิดเส้น, น้ำ/แห้ง). ทุกกลุ่มเลือกได้ 1 ค่าต่อรายการเท่านั้น (รอบนี้ไม่รองรับหลายค่า). กลุ่มไม่มีสถานะเปิด/ปิด (201 Q6): ถ้าจะเลิกใช้กับเมนูใด ให้ลบแถวในตารางเชื่อม; ถ้ากลุ่มบังคับไม่เหลือตัวเลือก active เมนูนั้นสั่งไม่ได้ชั่วคราว. แก้ได้ผ่าน SQL ของผู้ดูแลเท่านั้น; anon/authenticated อ่านได้อย่างเดียว';

create policy "menu_option_groups_select_all" on public.menu_option_groups
  for select to anon, authenticated using (true);
create policy "menu_options_select_active" on public.menu_options
  for select to anon, authenticated using (is_active = true);
create policy "menu_item_option_groups_select_all" on public.menu_item_option_groups
  for select to anon, authenticated using (true);

comment on column public.menu_option_groups.is_required is 'true = บังคับเลือก 1 ค่า (ค่าเริ่มต้น; ทั้ง 2 กลุ่มของ UC06 เป็น true ตาม D-UC06-02); false = เลือกหรือไม่เลือกก็ได้ แต่ไม่เกิน 1 ค่า';
comment on column public.menu_options.is_active is 'สถานะใช้งาน: true = แสดงใน dialog และสั่งได้; false = ปิดชั่วคราว (ไม่แสดง และ place_order ปฏิเสธ). บิลเดิมยังแสดงชื่อจาก snapshot. รอบนี้ห้ามลบตัวเลือก (FK RESTRICT) ให้ตั้ง false แทน (201 Q8)';
comment on table public.menu_item_option_groups is
  'UC06 ตารางเชื่อม M:N ระหว่าง menu_items กับ menu_option_groups: 1 เมนูมีได้หลายกลุ่ม และ 1 กลุ่มใช้กับหลายเมนูได้. เมนูที่มีแถวในตารางนี้ = เมนูที่ต้องเลือกตัวเลือกผ่าน dialog (D-UC06-01). แก้ผ่าน SQL ของผู้ดูแลเท่านั้น; anon/authenticated อ่านได้อย่างเดียว';

-- ---------- 2) ลบตาราง snapshot ชุดแรก (ว่าง) ----------
drop table if exists public.order_item_options;
drop table if exists public.order_item_option_sets;

-- ---------- 3) Q1: order_items.option_set_key + unique ใหม่ ----------
alter table public.order_items
  add column if not exists option_set_key text not null default ''
  constraint order_items_option_set_key_chk check (option_set_key ~ '^([0-9]+(,[0-9]+)*)?$');
comment on column public.order_items.option_set_key is
  'UC06: กุญแจชุดตัวเลือกแบบ canonical = menu_options.id ที่เลือก เรียงน้อยไปมาก คั่นด้วยจุลภาค เช่น "1,7"; '''' (ว่าง) = ไม่มีตัวเลือก (บิลเดิมทั้งหมดและเมนูทั่วไป). ใช้ใน UNIQUE (order_id, menu_item_id, option_set_key) เพื่อให้ 1 ชุดตัวเลือก = 1 แถว. ตั้งโดย place_order เท่านั้น';

create unique index if not exists order_items_order_menu_optset_uniq
  on public.order_items (order_id, menu_item_id, option_set_key);
comment on index public.order_items_order_menu_optset_uniq is
  'UC06 (แทน UNIQUE เดิม order_items_order_menu_uniq): ในบิลเดียว เมนู + ชุดตัวเลือกเดียวกันมีได้ 1 แถว; เมนูไม่มีตัวเลือก (key '''') ยังมีได้ 1 แถวต่อบิลเหมือนเดิม';
-- สร้าง unique ใหม่แล้วจึงลบของเดิม (transaction เดียวกัน)
alter table public.order_items drop constraint if exists order_items_order_menu_uniq;

comment on table public.order_items is
  'รายการอาหารในบิล (UC03, ปรับ UC06). ความสัมพันธ์ M:N: 1 บิลมีหลายเมนู และ 1 เมนูอยู่ได้หลายบิล. 1 แถว = 1 เมนู + 1 ชุดตัวเลือก (option_set_key) ในบิล; เมนูที่ไม่มีตัวเลือกมี 1 แถวต่อบิล. ชื่อ ราคา และตัวเลือก (order_item_options) ถูก snapshot ณ เวลาสั่ง. สร้างผ่าน RPC place_order เท่านั้น. ผู้ใช้อ่านได้เฉพาะรายการของบิลตนเอง (RLS). anon เข้าไม่ถึง';
comment on column public.order_items.qty is
  'จำนวนที่สั่ง จำนวนเต็ม 1–99 ต่อแถว (ต่อเมนู + ชุดตัวเลือก ตาม 201 Q3)';

-- ---------- 4) snapshot ตัวเลือก: order_item_options ----------
create table public.order_item_options (
  id                    bigint generated always as identity primary key,
  order_item_id         bigint not null references public.order_items (id) on delete cascade,
  option_group_id       integer not null references public.menu_option_groups (id) on delete restrict,
  option_id             integer not null,
  group_name_snapshot   text not null,
  option_name_snapshot  text not null,
  constraint order_item_options_option_fk foreign key (option_id, option_group_id)
    references public.menu_options (id, option_group_id) on delete restrict,
  constraint order_item_options_item_group_uniq unique (order_item_id, option_group_id)
);
comment on table public.order_item_options is
  'UC06 snapshot: ตัวเลือกที่ลูกค้าเลือกของรายการ order_items หนึ่งแถว (1 แถวต่อกลุ่ม). เก็บ id อ้างอิง Master และชื่อเป็นข้อความ ณ เวลาสั่ง เพื่อให้ประวัติแสดงค่าเดิมแม้ Master ถูกเปลี่ยนชื่อ/ปิดภายหลัง (AC10). เมนูที่ไม่มีตัวเลือก/บิลเดิม = ไม่มีแถว. สร้างผ่าน place_order เท่านั้น; ผู้ใช้อ่านได้เฉพาะของบิลตนเอง (RLS เหมือน order_items); anon เข้าไม่ถึง';
comment on column public.order_item_options.id is 'รหัสแถว (identity) เรียงตามลำดับกลุ่มที่ place_order บันทึก (ใช้เรียงข้อความ "เส้นเล็ก · น้ำ")';
comment on column public.order_item_options.order_item_id is 'รายการในบิล อ้างอิง order_items(id) ON DELETE CASCADE (ลบบิล mock แล้วแถวนี้หายตาม)';
comment on column public.order_item_options.option_group_id is 'กลุ่มของตัวเลือก อ้างอิง menu_option_groups(id) ON DELETE RESTRICT; UNIQUE (order_item_id, option_group_id) = กลุ่มละ 1 ค่าต่อรายการ';
comment on column public.order_item_options.option_id is 'ตัวเลือกที่เลือก; FK คู่ (option_id, option_group_id) -> menu_options(id, option_group_id) ON DELETE RESTRICT บังคับว่าตัวเลือกอยู่ในกลุ่มนั้นจริง และลบตัวเลือกที่เคยถูกสั่งไม่ได้';
comment on column public.order_item_options.group_name_snapshot is 'ชื่อกลุ่ม ณ เวลาสั่ง (คัดลอกจาก menu_option_groups.name ฝั่ง DB)';
comment on column public.order_item_options.option_name_snapshot is 'ชื่อตัวเลือก ณ เวลาสั่ง (คัดลอกจาก menu_options.name ฝั่ง DB ไม่รับข้อความจาก client)';
create index order_item_options_group_idx on public.order_item_options (option_group_id);
comment on index public.order_item_options_group_idx is 'รองรับ FK option_group_id (และรายงานตามตัวเลือกในอนาคต)';
create index order_item_options_option_idx on public.order_item_options (option_id, option_group_id);
comment on index public.order_item_options_option_idx is 'รองรับ FK (option_id, option_group_id)';

alter table public.order_item_options enable row level security;
revoke all on table public.order_item_options from public, anon, authenticated;
grant select on table public.order_item_options to authenticated;
create policy "order_item_options_select_own" on public.order_item_options
  for select to authenticated
  using (
    exists (select 1 from public.order_items i
            join public.orders o on o.id = i.order_id
            where i.id = order_item_options.order_item_id
              and o.user_id = (select auth.uid()))
  );

-- ---------- 5) RPC: place_order (UC03 + UC06 ฉบับสุดท้าย) ----------
-- รับ: items = [{"menu_item_id": 4, "qty": 2, "option_ids": [1, 7]}, {"menu_item_id": 1, "qty": 1}, ...]
-- กติกา UC06 (ไม่ผ่านข้อใด = ปฏิเสธทั้งบิล DETAIL UC06_BAD_OPTIONS ข้อความไทยทั่วไป):
--   option_ids: ไม่ส่ง/null/[] = ไม่มีตัวเลือก; อย่างอื่นต้องเป็น array จำนวนเต็มบวก ≤ 10 ค่า ไม่ซ้ำ;
--   ทุก id มีจริง, is_active, และกลุ่มของมันผูกกับเมนูนั้น; กลุ่มละไม่เกิน 1; ครบทุกกลุ่ม is_required ของเมนู;
--   เมนูที่ไม่มีกลุ่มผูก ห้ามส่งตัวเลือก
-- (เมนู, ชุดตัวเลือก) เดียวกันรวม qty (Q2) แล้วต้อง ≤ 99 ต่อแถว (Q3)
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
  v_pos        integer;
  v_cnt        integer;
  v_i          integer;
  v_order_id   uuid;
  v_item_id    bigint;
  v_total      numeric(10,2) := 0;
  v_price      numeric(10,2);
  v_name       text;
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
        if v_opt_n::integer = any (v_opts) then
          raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
        end if;
        v_opts := v_opts || v_opt_n::integer;
      end loop;
    end if;
    select coalesce(pg_catalog.string_agg(x::text, ',' order by x), '') into v_key
      from unnest(v_opts) as t(x);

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
      if v_line_qty[v_pos] > 99 then
        raise exception 'จำนวนที่สั่งต้องเป็นจำนวนเต็ม 1 ถึง 99' using errcode = 'P0001', detail = 'UC03_BAD_QTY';
      end if;
    end if;
    if not (v_id_n::integer = any (v_ids)) then v_ids := v_ids || v_id_n::integer; end if;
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
    select count(*) into v_cnt
      from public.menu_options o
      join public.menu_item_option_groups l on l.option_group_id = o.option_group_id and l.menu_item_id = v_line_menu[v_i]
     where o.id = any (v_opts) and o.is_active = true;
    if v_cnt <> coalesce(pg_catalog.array_length(v_opts, 1), 0) then
      raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
    end if;
    select count(distinct o.option_group_id) into v_cnt
      from public.menu_options o where o.id = any (v_opts);
    if v_cnt <> coalesce(pg_catalog.array_length(v_opts, 1), 0) then
      raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
    end if;
    if exists (
      select 1
        from public.menu_item_option_groups l
        join public.menu_option_groups g on g.id = l.option_group_id and g.is_required = true
       where l.menu_item_id = v_line_menu[v_i]
         and not exists (select 1 from public.menu_options o
                          where o.option_group_id = g.id and o.id = any (v_opts))
    ) then
      raise exception 'ตัวเลือกของเมนูไม่ถูกต้องหรือไม่ครบ' using errcode = 'P0001', detail = 'UC06_BAD_OPTIONS';
    end if;
  end loop;

  -- (ง) สร้างบิล: ยอดรวมจากราคาเมนูจริง (ตัวเลือกไม่มีผลต่อราคา)
  select coalesce(sum(m.price * q.qty), 0) into v_total
    from unnest(v_line_menu, v_line_qty) as q(id, qty)
    join public.menu_items m on m.id = q.id;

  insert into public.orders (user_id, total, status)
  values (v_uid, v_total, 'confirmed')
  returning id into v_order_id;

  -- (จ) 1 แถว order_items ต่อ (เมนู, ชุดตัวเลือก) ตามลำดับบรรทัด + snapshot ตัวเลือก (ชื่อจาก Master ฝั่ง DB)
  for v_i in 1 .. pg_catalog.array_length(v_line_menu, 1) loop
    select m.name, m.price into v_name, v_price from public.menu_items m where m.id = v_line_menu[v_i];
    insert into public.order_items (order_id, menu_item_id, name_snapshot, unit_price_snapshot, qty, line_total, option_set_key)
    values (v_order_id, v_line_menu[v_i], v_name, v_price, v_line_qty[v_i], v_price * v_line_qty[v_i], v_line_key[v_i])
    returning id into v_item_id;
    continue when v_line_key[v_i] = '';
    v_opts := pg_catalog.string_to_array(v_line_key[v_i], ',')::integer[];
    insert into public.order_item_options (order_item_id, option_group_id, option_id, group_name_snapshot, option_name_snapshot)
    select v_item_id, g.id, o.id, g.name, o.name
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
  'UC03+UC06: บันทึกคำสั่งซื้อของผู้ใช้ที่ล็อกอิน (EXECUTE เฉพาะ authenticated). รับ items = [{menu_item_id, qty, option_ids?}]; user_id = auth.uid(); DB อ่านราคา/ชื่อเมนูและชื่อตัวเลือกจากตารางจริงแล้ว snapshot + คำนวณยอดเอง (ตัวเลือกไม่มีผลต่อราคา); ฟิลด์อื่นจาก client ถูกละเลย; (เมนู, ชุดตัวเลือก) เดียวกันรวม qty เป็น 1 แถว order_items (option_set_key = id เรียงคั่นจุลภาค); ปฏิเสธทั้งบิล (atomic) เมื่อ: ตะกร้าว่าง, qty ไม่ใช่จำนวนเต็ม 1-99 ต่อแถว, เมนูไม่มีจริง/ไม่พร้อมขาย, ตัวเลือกไม่ครบ/เกิน 1 ต่อกลุ่ม/ซ้ำ/ไม่ใช่ของเมนูนั้น/ไม่มีจริง/inactive/ส่งให้เมนูที่ไม่มีกลุ่ม (DETAIL UC06_BAD_OPTIONS); คืน uuid ของคำสั่งซื้อ. SECURITY DEFINER, search_path ว่าง';

revoke all on function public.place_order(jsonb) from public, anon, authenticated;
grant execute on function public.place_order(jsonb) to authenticated;
