CREATE OR REPLACE FUNCTION public.place_order(items jsonb)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO ''
AS $function$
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
$function$
