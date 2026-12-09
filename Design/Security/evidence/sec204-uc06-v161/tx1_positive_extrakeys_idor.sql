-- SEC204 UC06 TX1 (rollback-only): positive control, snapshot/price integrity, extra keys, order_item_options IDOR fixture
-- Ends with RAISE EXCEPTION => whole transaction is rolled back; nothing can be committed.
do $$
declare
  A uuid := 'a8d807b4-…(uuid shortened in evidence)';
  B uuid := 'a75d00df-…(uuid shortened in evidence)';
  r jsonb := '{}'; o1 uuid; o2 uuid; o3 uuid; ob uuid; bitem bigint; v_st text; v_msg text; v_det text; j jsonb;
begin
  r := r || jsonb_build_object('menu_price', (select jsonb_object_agg(id, price) from public.menu_items where id in (1,4)),
                               'master_names', (select jsonb_object_agg(o.id, g.name||'/'||o.name) from public.menu_options o join public.menu_option_groups g on g.id=o.option_group_id));
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims', json_build_object('sub',A,'role','authenticated')::text, true);
  r := r || jsonb_build_object('who', current_user, 'uid', left(auth.uid()::text,8));
  -- P1 valid: [7,1] qty2 + [1,7] qty1 (permuted => merge to qty 3, key "1,7") + menu 1 no options
  o1 := public.place_order('[{"menu_item_id":4,"qty":2,"option_ids":[7,1]},{"menu_item_id":4,"qty":1,"option_ids":[1,7]},{"menu_item_id":1,"qty":1}]');
  -- P2 extra keys (client-supplied price/total/name/snapshots/key/user_id/order_id must be ignored)
  o2 := public.place_order(jsonb_build_array(jsonb_build_object('menu_item_id',4,'qty',1,'option_ids',jsonb_build_array(3,8),
         'price',0.01,'unit_price',0.01,'total',0.01,'name','HACK','option_name_snapshot','<img src=x onerror=alert(1)>',
         'group_name_snapshot','HACKG','option_set_key','9,9','user_id',B,'order_id','f10caf72-0000-…(fake uuid, shortened)')));
  -- P3 numeric-equivalent floats qty 1.0, option 2.0 (behaviour record)
  begin
    o3 := public.place_order('[{"menu_item_id":4,"qty":1.0,"option_ids":[2.0,7]}]');
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_msg=message_text, v_det=pg_exception_detail; r := r || jsonb_build_object('P3_err', v_st||' '||v_det);
  end;
  select jsonb_agg(jsonb_build_object('order',left(x.id::text,8),'user',left(x.user_id::text,8),'total',x.total,'status',x.status,
     'items',(select jsonb_agg(jsonb_build_object('menu',i.menu_item_id,'name',i.name_snapshot,'unit',i.unit_price_snapshot,'qty',i.qty,'line',i.line_total,'key',i.option_set_key,
        'opts',(select jsonb_agg(jsonb_build_object('g',oo.option_group_id,'o',oo.option_id,'gname',oo.group_name_snapshot,'oname',oo.option_name_snapshot) order by oo.id) from public.order_item_options oo where oo.order_item_id=i.id)) order by i.id)
       from public.order_items i where i.order_id=x.id)) order by x.created_at, x.id)
    into j from public.orders x where x.id in (o1,o2,o3);
  r := r || jsonb_build_object('A_orders_visible_via_RLS', j);
  r := r || jsonb_build_object('A_oio_visible', (select count(*) from public.order_item_options));
  -- direct write attempts as authenticated (A)
  begin
    insert into public.order_item_options(order_item_id,option_group_id,option_id,group_name_snapshot,option_name_snapshot)
      select id,1,2,'x','x' from public.order_items where order_id=o1 limit 1;
    r := r || jsonb_build_object('A_direct_insert','ALLOWED');
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_msg=message_text; r := r || jsonb_build_object('A_direct_insert', v_st||' '||v_msg);
  end;
  begin
    update public.order_item_options set option_name_snapshot='tamper';
    r := r || jsonb_build_object('A_direct_update','ALLOWED');
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_msg=message_text; r := r || jsonb_build_object('A_direct_update', v_st||' '||v_msg);
  end;
  begin
    delete from public.order_item_options;
    r := r || jsonb_build_object('A_direct_delete','ALLOWED');
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_msg=message_text; r := r || jsonb_build_object('A_direct_delete', v_st||' '||v_msg);
  end;
  -- B creates an order with options (fixture), then A tries to read it
  perform set_config('request.jwt.claims', json_build_object('sub',B,'role','authenticated')::text, true);
  ob := public.place_order('[{"menu_item_id":4,"qty":1,"option_ids":[6,8]}]');
  select min(id) into bitem from public.order_items where order_id=ob;
  r := r || jsonb_build_object('B_uid',left(auth.uid()::text,8),'B_oio_visible',(select count(*) from public.order_item_options),'B_item_has_bitem', bitem is not null);
  perform set_config('request.jwt.claims', json_build_object('sub',A,'role','authenticated')::text, true);
  r := r || jsonb_build_object('A_read_B_oio_by_item', (select count(*) from public.order_item_options where order_item_id=bitem),
                               'A_read_B_item', (select count(*) from public.order_items where id=bitem),
                               'A_read_B_order', (select count(*) from public.orders where id=ob),
                               'A_oio_visible_after_B', (select count(*) from public.order_item_options));
  perform set_config('role','none',true);
  r := r || jsonb_build_object('total_oio_in_tx_as_postgres',(select count(*) from public.order_item_options),'orders_in_tx',(select count(*) from public.orders));
  raise exception 'SEC204_ROLLBACK %', r::text;
end $$;
