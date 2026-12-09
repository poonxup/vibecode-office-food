with r as (select * from (values ('today','2026-12-09','2026-12-09'),('R9','2026-11-30','2026-11-30'),('R6','2026-10-17','2026-10-19'),('R1','2026-10-15','2026-10-15')) v(k,f,t)),
b as (select r.k,o.* from r join public.orders o on o.status<>'cancelled' and (o.created_at at time zone 'Asia/Bangkok')::date between r.f::date and r.t::date)
select jsonb_object_agg(k, x) from (
 select r.k, jsonb_build_object(
  's', jsonb_build_array((select count(*) from b where b.k=r.k),(select count(distinct user_id) from b where b.k=r.k),(select coalesce(sum(total),0) from b where b.k=r.k)),
  'c', (select coalesce(jsonb_agg(jsonb_build_array(c.name,c.email,c.n,c.tot) order by c.tot desc,c.email),'[]') from (select coalesce(nullif(trim(p.display_name),''),'') name,u.email,count(*) n,sum(b.total) tot from b join auth.users u on u.id=b.user_id left join public.profiles p on p.id=b.user_id where b.k=r.k group by p.display_name,u.email) c),
  'm', (select coalesce(jsonb_agg(jsonb_build_array(m.menu_item_id,m.q,m.tot) order by m.q desc,m.menu_item_id),'[]') from (select i.menu_item_id,sum(i.qty) q,sum(i.line_total) tot from b join public.order_items i on i.order_id=b.id where b.k=r.k group by i.menu_item_id) m),
  'menu4_combos', (select count(distinct i.option_set_key) from b join public.order_items i on i.order_id=b.id where b.k=r.k and i.menu_item_id=4),
  'at_ict', to_char(now() at time zone 'Asia/Bangkok','YYYY-MM-DD HH24:MI:SS')) x from r) z;
