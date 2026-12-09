-- SEC204 UC06-124 (rollback-only, approved by 201): soup_style options 7,8 inactive inside tx; place_order must reject; then abort.
do $$
declare
  A uuid := 'a8d807b4-…(uuid shortened in evidence)';
  r jsonb := '{}'; v_st text; v_msg text; v_det text; v_hint text; n int; oid_ uuid;
begin
  update public.menu_options set is_active=false where id in (7,8);
  get diagnostics n = row_count;
  r := r || jsonb_build_object('updated_rows_in_tx', n, 'active_in_tx', (select count(*) from public.menu_options where is_active));
  perform set_config('role','authenticated',true);
  perform set_config('request.jwt.claims', json_build_object('sub',A,'role','authenticated')::text, true);
  r := r || jsonb_build_object('who', current_user, 'uid', left(auth.uid()::text,8),
                               'anon_view_options_visible_as_A', (select jsonb_agg(id order by id) from public.menu_options));
  begin
    oid_ := public.place_order('[{"menu_item_id":4,"qty":1,"option_ids":[1,7]}]');
    r := r || jsonb_build_object('call_1_7', 'ACCEPTED '||left(oid_::text,8));
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_msg=message_text, v_det=pg_exception_detail, v_hint=pg_exception_hint;
    r := r || jsonb_build_object('call_1_7', jsonb_build_object('sqlstate',v_st,'message',v_msg,'detail',v_det,'hint',v_hint));
  end;
  begin
    oid_ := public.place_order('[{"menu_item_id":4,"qty":1,"option_ids":[1,8]}]');
    r := r || jsonb_build_object('call_1_8', 'ACCEPTED '||left(oid_::text,8));
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_msg=message_text, v_det=pg_exception_detail, v_hint=pg_exception_hint;
    r := r || jsonb_build_object('call_1_8', jsonb_build_object('sqlstate',v_st,'message',v_msg,'detail',v_det,'hint',v_hint));
  end;
  begin
    oid_ := public.place_order('[{"menu_item_id":4,"qty":1,"option_ids":[1]}]');
    r := r || jsonb_build_object('call_1_only', 'ACCEPTED '||left(oid_::text,8));
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_msg=message_text, v_det=pg_exception_detail, v_hint=pg_exception_hint;
    r := r || jsonb_build_object('call_1_only', jsonb_build_object('sqlstate',v_st,'message',v_msg,'detail',v_det,'hint',v_hint));
  end;
  begin
    oid_ := public.place_order('[{"menu_item_id":1,"qty":1}]');
    r := r || jsonb_build_object('control_menu1_no_options', 'ACCEPTED (rolled back) '||left(oid_::text,8));
  exception when others then get stacked diagnostics v_st=returned_sqlstate, v_det=pg_exception_detail;
    r := r || jsonb_build_object('control_menu1_no_options', v_st||' '||v_det);
  end;
  perform set_config('role','none',true);
  r := r || jsonb_build_object('orders_in_tx', (select count(*) from public.orders), 'oio_in_tx', (select count(*) from public.order_item_options));
  raise exception 'SEC204_ROLLBACK %', r::text;
end $$;
