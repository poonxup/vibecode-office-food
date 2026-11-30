// UC03 Run 1 phase 1 (203): empty state, guards, mock orders v1.2, RPC/REST negative tests, history/detail/IDOR, 360px
import fs from 'fs';
import {URL,SB,K,EV,A,B,rec,fmt,bkk,token,rest,rpc,myOrders,browser,allConsole,open,login,add,sum,confirmAndWait,openHistory,openDetail,overflowX,save} from './uc03_common.mjs';
const state={extras:[]};const tA=await token(A),tB=await token(B);
const nA=async()=>(await myOrders(tA)).length;
// ---- UC03-09 empty state (B and A before any order)
let {ctx,page}=await open();await login(page,B);let h=await openHistory(page);
await page.screenshot({path:EV+'UC03-09_empty_state_B.png',fullPage:true});
rec('UC03-09',h.cards.length===0&&/ยังไม่มี/.test(h.msg)?'Pass':'Fail','B (ยังไม่มีออเดอร์) เปิดประวัติ: แสดงข้อความสถานะว่างภาษาไทย ไม่มีรายการ',`msg="${h.msg}", cards=${h.cards.length}`,'UC03-09_empty_state_B.png');
await ctx.close();
// ---- UC03-03 unauth (UI + anon RPC + #history logged out)
({ctx,page}=await open());await add(page,1);let s=await sum(page);
if(!s.confirmDisabled)await page.click('#btn-confirm');await page.waitForTimeout(1500);const s3=await sum(page);
await page.evaluate(()=>{location.hash='#history'});await page.waitForTimeout(1500);const histHidden=await page.evaluate(()=>document.getElementById('history').hidden);
await page.screenshot({path:EV+'UC03-03_unauth_guard.png',fullPage:true});
const anonRpc=await rpc(null,[{menu_item_id:1,qty:1}]);
const a0=await nA();
rec('UC03-03',s3.guard&&/เข้าสู่ระบบ/.test(s3.guard)&&histHidden&&[401,403].includes(anonRpc.status)&&a0===0?'Pass':'Fail','ไม่ล็อกอิน: กดยืนยัน → แจ้งให้ล็อกอิน ไม่บันทึก; เปิด #history ไม่แสดงประวัติ; RPC ด้วย anon ถูกปฏิเสธ; ไม่มีแถวใหม่',`ปุ่ม disabled=${s.confirmDisabled}; guard="${s3.guard}"; ตะกร้า=${s3.total}; #history panel hidden=${histHidden}; anon RPC=${anonRpc.status} ${JSON.stringify(anonRpc.body).slice(0,160)}; orders ของ A=${a0}`,'UC03-03_unauth_guard.png');
await ctx.close();
// ---- A UI session
({ctx,page}=await open());await login(page,A);
// UC03-02 empty cart
s=await sum(page);const rEmpty=await rpc(tA,[]);const rNull=await rpc(tA,null);
await page.screenshot({path:EV+'UC03-02_empty_cart_disabled.png',clip:{x:0,y:0,width:1280,height:900}});
rec('UC03-02',s.confirmDisabled&&rEmpty.status>=400&&rNull.status>=400&&(await nA())===0?'Pass':'Fail','ล็อกอิน ตะกร้าว่าง: ปุ่ม "ยืนยันสั่งซื้อ" disabled; RPC items=[] / null ถูกปฏิเสธ ไม่มีแถวใหม่',`confirmDisabled=${s.confirmDisabled} text="${s.confirmText}"; RPC []=${rEmpty.status} ${JSON.stringify(rEmpty.body).slice(0,140)}; RPC null=${rNull.status} ${JSON.stringify(rNull.body).slice(0,100)}`,'UC03-02_empty_cart_disabled.png');
// UC03-01 (mock A#1)
await add(page,1,2);await add(page,5,1);const before1=await sum(page);
const btnTxt=await page.textContent('#btn-confirm');
let after=await confirmAndWait(page);let o=await myOrders(tA);const A1=o[0];state.A1=A1.id;
await page.screenshot({path:EV+'UC03-01_success_cart_cleared.png',clip:{x:0,y:0,width:1280,height:900}});
const it=Object.fromEntries(A1.order_items.map(i=>[i.menu_item_id,i]));
const ok1=after.success&&after.total.startsWith('0.00')&&after.qty==='0 ชิ้น'&&after.lines===0&&o.length===1&&Number(A1.total)===155.5&&Number(it[1].line_total)===110&&Number(it[5].line_total)===45.5&&it[1].name_snapshot==='ข้าวกะเพราหมูสับไข่ดาว'&&Number(it[1].unit_price_snapshot)===55&&it[5].name_snapshot==='ส้มตำไทย'&&Number(it[5].unit_price_snapshot)===45.5&&it[1].qty===2&&A1.user_id===A.id&&A1.status==='confirmed';
rec('UC03-01',ok1?'Pass':'Fail','A: id1x2 + id5x1 กดยืนยัน → ข้อความสำเร็จ ตะกร้า 0 ชิ้น 0.00; DB total 155.50, line 110.00/45.50, snapshot ชื่อ+ราคาตรงเมนู, user_id=A, status confirmed',`ปุ่ม="${btnTxt.trim()}"; ก่อน=${before1.total}; หลัง: success="${after.success}", ${after.qty}, ${after.total}, lines=${after.lines}; DB: ${JSON.stringify(A1)}`,'UC03-01_success_cart_cleared.png');
// UC03-05 (mock A#2) boundary 2,501.00
await add(page,8,1);await add(page,10,2);after=await confirmAndWait(page);o=await myOrders(tA);const A2=o[0];state.A2=A2.id;
rec('UC03-05',after.success&&Number(A2.total)===2501&&A2.order_items.length===2&&after.total.startsWith('0.00')?'Pass':'Fail','id8 (1.00) x1 + id10 (1,250.00) x2 → total 2,501.00',`UI หลังสั่ง ${after.total}; DB total=${A2.total}; items=${JSON.stringify(A2.order_items)}`);
// UC03-04 double/triple click -> exactly one order
let c0=await nA();await add(page,9,1);
await page.evaluate(()=>{const b=document.getElementById('btn-confirm');b.click();b.click();b.click();});
await page.dblclick('#btn-confirm').catch(()=>{});
await page.waitForFunction(()=>!document.getElementById('order-success').hidden,null,{timeout:20000});await page.waitForTimeout(2500);
o=await myOrders(tA);let c1=o.length;state.extras.push(...o.slice(0,c1-c0).map(x=>x.id));
rec('UC03-04',c1-c0===1&&Number(o[0].total)===35?'Pass':'Fail','กดยืนยัน 3 ครั้งติดกัน (synchronous) + dblclick → บันทึก 1 ออเดอร์เท่านั้น',`ออเดอร์เพิ่ม ${c1-c0} (total ${o[0].total})`);
// UC03-06 all available x1 -> 1,781.25 (extra)
for(const id of [1,2,3,4,5,6,7,8,9,10])await add(page,id);after=await confirmAndWait(page);o=await myOrders(tA);state.extras.push(o[0].id);
rec('UC03-06',after.success&&Number(o[0].total)===1781.25&&o[0].order_items.length===10?'Pass':'Fail','ทุกเมนู available x1 → total 1,781.25',`DB total=${o[0].total}, lines=${o[0].order_items.length}`);
// ---- RPC negative/forgery tests (A token)
c0=await nA();
const r14=await rpc(tA,[{menu_item_id:1,qty:1,price:0.01,unit_price:0.01,unit_price_snapshot:0.01,line_total:0.01,total:0.01,name_snapshot:'HACK'}]);
const r14b=await rpc(tA,[{menu_item_id:1,qty:1}],{total:0.01,price:0.01});
o=await myOrders(tA);let o14=o.find(x=>x.id===r14.body);if(r14.status<300)state.extras.push(r14.body);
rec('UC03-14',r14.status<300?(o14&&Number(o14.total)===55&&Number(o14.order_items[0].unit_price_snapshot)===55&&o14.order_items[0].name_snapshot!=='HACK'?'Pass':'Fail'):'Pass','ส่ง price/unit_price/line_total/total/name ปลอมใน items → DB ใช้ราคาจริง (55.00) หรือปฏิเสธ; ส่ง total ระดับบนสุด → ถูกปฏิเสธ/ไม่มีผล',`items ปลอม: ${r14.status} ${JSON.stringify(r14.body)} → DB ${o14?JSON.stringify({total:o14.total,items:o14.order_items}):'-'}; arg total ระดับบน: ${r14b.status} ${JSON.stringify(r14b.body).slice(0,160)}`);
if(r14b.status<300)state.extras.push(r14b.body);
const r15=await rpc(tA,[{menu_item_id:8,qty:1,user_id:B.id}]);const r15b=await rpc(tA,[{menu_item_id:8,qty:1}],{user_id:B.id});
const own=await (async()=>{if(r15.status>=300)return null;const q=await rest(`orders?select=id,user_id&id=eq.${r15.body}`,{tok:tA});return q.body[0]})();
const bSee=await rest(`orders?select=id`,{tok:tB});
if(r15.status<300)state.extras.push(r15.body);if(r15b.status<300)state.extras.push(r15b.body);
rec('UC03-15',(r15.status>=300||own?.user_id===A.id)&&(r15b.status>=300)&&bSee.body.length===0?'Pass':'Fail','ส่ง user_id ของ B ใน items / เป็น arg → ออเดอร์เป็นของ A (auth.uid()) หรือถูกปฏิเสธ; B ไม่เห็นออเดอร์ใหม่',`items.user_id=B: ${r15.status} owner=${own?.user_id===A.id?'A':own?.user_id}; arg user_id: ${r15b.status} ${JSON.stringify(r15b.body).slice(0,120)}; orders ที่ B เห็น=${bSee.body.length}`);
c0=await nA();
const r16=[await rpc(tA,[{menu_item_id:11,qty:1}]),await rpc(tA,[{menu_item_id:12,qty:1}]),await rpc(tA,[{menu_item_id:1,qty:1},{menu_item_id:11,qty:1}])];
const cards16=await page.evaluate(()=>[...document.querySelectorAll('.menu-card')].map(c=>c.dataset.id));
c1=await nA();
rec('UC03-16',r16.every(r=>r.status>=400)&&c1===c0&&!cards16.includes('11')&&!cards16.includes('12')?'Pass':'Fail','RPC สั่ง id11/id12 (is_available=false) และผสม id1+id11 → ถูกปฏิเสธทั้งบิล ไม่มีแถวค้าง; UI ไม่มีเมนู 11/12 ให้เลือก',`${r16.map(r=>r.status+' '+JSON.stringify(r.body).slice(0,90)).join(' | ')}; orders A ก่อน/หลัง=${c0}/${c1}; การ์ดบน UI=${cards16.join(',')}`);
const bad=[['qty 0',[{menu_item_id:1,qty:0}]],['qty -1',[{menu_item_id:1,qty:-1}]],['qty 1.5',[{menu_item_id:1,qty:1.5}]],['qty "a"',[{menu_item_id:1,qty:'a'}]],['qty 100',[{menu_item_id:1,qty:100}]],['qty 1e12',[{menu_item_id:1,qty:1e12}]],['qty null',[{menu_item_id:1,qty:null}]],['no qty',[{menu_item_id:1}]],['id 999',[{menu_item_id:999,qty:1}]],['id "1;drop"',[{menu_item_id:'1; drop table orders',qty:1}]],['items object',{menu_item_id:1,qty:1}],['items string','abc'],['valid+bad',[{menu_item_id:1,qty:1},{menu_item_id:2,qty:0}]]];
c0=await nA();const r17=[];for(const [n,items] of bad){const r=await rpc(tA,items);r17.push({n,status:r.status,body:JSON.stringify(r.body).slice(0,110)})}c1=await nA();
// boundary valid: qty 99 accepted; duplicate lines merged
const r99=await rpc(tA,[{menu_item_id:8,qty:99}]);const rdup=await rpc(tA,[{menu_item_id:1,qty:1},{menu_item_id:1,qty:2}]);
if(r99.status<300)state.extras.push(r99.body);if(rdup.status<300)state.extras.push(rdup.body);
o=await myOrders(tA);const o99=o.find(x=>x.id===r99.body),odup=o.find(x=>x.id===rdup.body);
// UI: tampered request (qty 0) -> friendly message, no raw detail
await page.route('**/rest/v1/rpc/place_order',async r=>{const b=JSON.parse(r.request().postData());b.items=b.items.map(i=>({...i,qty:0}));await r.continue({postData:JSON.stringify(b)})});
await add(page,2,1);const ui17=await confirmAndWait(page);await page.unroute('**/rest/v1/rpc/place_order');
await page.screenshot({path:EV+'UC03-17_ui_bad_qty_message.png',clip:{x:0,y:0,width:1280,height:900}});
const c2=await nA();
const ok17=r17.every(x=>x.status>=400)&&c1===c0&&c2===c0&&o99&&Number(o99.total)===99&&odup&&odup.order_items.length===1&&odup.order_items[0].qty===3&&Number(odup.total)===165&&ui17.guard&&!/UC03_|P0001|22023|sql|exception|place_order/i.test(ui17.guard)&&!ui17.success;
rec('UC03-17',ok17?'Pass':'Fail','qty 0/-1/1.5/"a"/100/1e12/null/ไม่มี, id ไม่มีจริง, ข้อมูลผิดรูป, ผสมดี+เสีย → ถูกปฏิเสธทั้งหมด ไม่มีแถวค้าง; qty 99 ผ่าน (boundary); รายการซ้ำรวมเป็นบรรทัดเดียว; UI แสดงข้อความไทยไม่เผยรายละเอียดระบบ',`${r17.map(x=>`${x.n}→${x.status}`).join(', ')}; orders ก่อน/หลัง=${c0}/${c1}/${c2}; qty99→${r99.status} total=${o99?.total}; dup→${rdup.status} lines=${odup?.order_items.length} qty=${odup?.order_items[0]?.qty} total=${odup?.total}; UI guard="${ui17.guard}" ตะกร้ายังอยู่=${ui17.total}`,'UC03-17_ui_bad_qty_message.png');
fs.writeFileSync(EV+'UC03-17_rpc_responses.json',JSON.stringify(r17,null,1));
await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#btn-logout');
// ---- direct writes (UC03-13) & anon (UC03-12)
const w=[];
w.push(['A INSERT orders',await rest('orders',{tok:tA,method:'POST',body:{user_id:A.id,total:1,status:'confirmed'},prefer:'return=representation'})]);
w.push(['A INSERT order_items',await rest('order_items',{tok:tA,method:'POST',body:{order_id:state.A1,menu_item_id:8,name_snapshot:'x',unit_price_snapshot:0,qty:1,line_total:0},prefer:'return=representation'})]);
w.push(['A UPDATE orders total',await rest(`orders?id=eq.${state.A1}`,{tok:tA,method:'PATCH',body:{total:0.01},prefer:'return=representation'})]);
w.push(['A UPDATE order_items price',await rest(`order_items?order_id=eq.${state.A1}`,{tok:tA,method:'PATCH',body:{unit_price_snapshot:0.01},prefer:'return=representation'})]);
w.push(['A DELETE orders',await rest(`orders?id=eq.${state.A1}`,{tok:tA,method:'DELETE',prefer:'return=representation'})]);
w.push(['A DELETE order_items',await rest(`order_items?order_id=eq.${state.A1}`,{tok:tA,method:'DELETE',prefer:'return=representation'})]);
const a1now=(await myOrders(tA)).find(x=>x.id===state.A1);
const wOk=w.every(([,r])=>r.status>=400||(Array.isArray(r.body)&&r.body.length===0))&&a1now&&Number(a1now.total)===155.5&&a1now.order_items.length===2&&Number(a1now.order_items.find(i=>i.menu_item_id===1).unit_price_snapshot)===55;
rec('UC03-13',wOk?'Pass':'Fail','A เรียก REST INSERT/UPDATE/DELETE ตรงบน orders/order_items → ถูกปฏิเสธ ข้อมูลเดิมไม่เปลี่ยน (เขียนผ่าน RPC เท่านั้น)',w.map(([n,r])=>`${n}: ${r.status} ${JSON.stringify(r.body).slice(0,70)}`).join(' | ')+` ; A#1 หลังทดสอบ total=${a1now?.total} lines=${a1now?.order_items.length}`);
fs.writeFileSync(EV+'UC03-13_direct_write_responses.json',JSON.stringify(w,null,1));
const an=[['anon GET orders',await rest('orders?select=*')],['anon GET order_items',await rest('order_items?select=*')],['anon GET orders by id',await rest(`orders?id=eq.${state.A1}`)],['anon INSERT orders',await rest('orders',{method:'POST',body:{user_id:A.id,total:1}})],['anon RPC',await rpc(null,[{menu_item_id:1,qty:1}])]];
rec('UC03-12',an.every(([,r])=>r.status===401||r.status===403||(Array.isArray(r.body)&&r.body.length===0))?'Pass':'Fail','anon เรียก orders/order_items/RPC → 401/42501 หรือ []',an.map(([n,r])=>`${n}: ${r.status} ${JSON.stringify(r.body).slice(0,70)}`).join(' | '));
await ctx.close();
// ---- B mock order via UI with special names (UC03-19 part 1) — B's only order
({ctx,page}=await open());await login(page,B);await add(page,6,1);await add(page,7,1);after=await confirmAndWait(page);
const bo=await myOrders(tB);state.B1=bo[0].id;
rec('UC03-B1',bo.length===1&&Number(bo[0].total)===209.75&&after.success?'Pass':'Fail','(mock data v1.2) B สั่ง id6 x1 + id7 x1 ผ่าน UI → 1 ออเดอร์ total 209.75',`B orders=${bo.length}, total=${bo[0]?.total}, success="${after.success}"`);
// UC03-10 IDOR UI: B opens A's bill
let d=await openDetail(page,state.A1);
await page.screenshot({path:EV+'UC03-10_B_opens_A_order.png',fullPage:true});
const d2=await openDetail(page,'00000000-0000-0000-0000-000000000000');const d3=await openDetail(page,'not-a-uuid<script>');
const leak=JSON.stringify(d).includes('ข้าวกะเพรา')||JSON.stringify(d).includes('155.50');
await ctx.close();
// ---- A: history (UC03-07), detail (UC03-08), A opens B's bill (UC03-10b), REST IDOR (UC03-11)
({ctx,page}=await open());await login(page,A);
h=await openHistory(page);await page.screenshot({path:EV+'UC03-07_history_A.png',fullPage:true});
const dbA=await myOrders(tA);
const sortedOk=h.cards.length===dbA.length&&h.cards.every((c,i)=>c.id===dbA[i].id);
const times=dbA.map(x=>+new Date(x.created_at));const descOk=times.every((t,i)=>i===0||times[i-1]>=t);
const dateOk=h.cards.every((c,i)=>c.date.startsWith(bkk(dbA[i].created_at)));
const moneyRe=/^\d{1,3}(,\d{3})*\.\d{2}/;const totOk=h.cards.every((c,i)=>c.total.startsWith(fmt(dbA[i].total))&&moneyRe.test(c.total));
const c2501=h.cards.find(c=>c.id===state.A2);
const linesOk=c2501&&c2501.lines.some(l=>/ชุดสุกี้รวมมิตร/.test(l)&&/1,250\.00/.test(l)&&/2/.test(l));
rec('UC03-07',sortedOk&&descOk&&dateOk&&totOk&&linesOk?'Pass':'Fail','ประวัติ A: เรียงใหม่→เก่า, วันเวลา Asia/Bangkok (ตรงกับ created_at +07:00), แต่ละบิลมีรายการ จำนวน ราคาต่อหน่วย ยอดรวม รูปแบบ 1,250.00',`msg="${h.msg}"; cards=${h.cards.length}/DB ${dbA.length}; ลำดับตรง DB desc=${sortedOk}/${descOk}; วันที่ UI[0]="${h.cards[0]?.date}" vs DB→BKK "${bkk(dbA[0].created_at)}" (UTC ${dbA[0].created_at}); totals=${h.cards.map(c=>c.total).join(' / ')}; บิล 2,501: ${JSON.stringify(c2501?.lines)}`,'UC03-07_history_A.png');
// detail of A#1 by clicking
await page.click(`.order-card[data-order-id="${state.A1}"]`);await page.waitForSelector('#history-detail:not([hidden]) .detail-line',{timeout:15000});await page.waitForTimeout(300);
const det=await page.evaluate(()=>{const d=document.getElementById('history-detail');return {hash:location.hash,text:d.innerText.replace(/\s+/g,' ').trim(),lines:[...d.querySelectorAll('.detail-line')].map(l=>({name:l.querySelector('.detail-name')?.textContent.trim(),calc:l.querySelector('.detail-calc')?.textContent.replace(/\s+/g,' ').trim(),total:l.querySelector('.detail-total')?.textContent.trim()})),grand:d.querySelector('.detail-grand b')?.textContent.trim()}});
await page.screenshot({path:EV+'UC03-08_detail_A1.png',fullPage:true});
const a1=dbA.find(x=>x.id===state.A1);
const detOk=det.hash===`#order/${state.A1}`&&det.lines.length===a1.order_items.length&&a1.order_items.every(i=>det.lines.some(l=>l.name===i.name_snapshot&&l.calc.includes(fmt(i.unit_price_snapshot))&&l.calc.includes(String(i.qty))&&l.total.startsWith(fmt(i.line_total))))&&det.grand.startsWith('155.50')&&det.text.includes(bkk(a1.created_at))&&det.text.includes('ยืนยันแล้ว');
rec('UC03-08',detOk?'Pass':'Fail','คลิกบิล → #order/<uuid> แสดงรายการ จำนวน ราคาต่อหน่วย ยอดรวมบรรทัด ยอดรวมบิล วันเวลา ตรงกับ order_items; สถานะ "ยืนยันแล้ว"',JSON.stringify(det),'UC03-08_detail_A1.png');
const dA=await openDetail(page,state.B1);await page.screenshot({path:EV+'UC03-10_A_opens_B_order.png',fullPage:true});
const leakB=JSON.stringify(dA).includes('ไก่ทอดหาดใหญ่')||JSON.stringify(dA).includes('209.75');
rec('UC03-10',/ไม่พบคำสั่งซื้อนี้/.test(d.msg)&&!d.shown&&!leak&&/ไม่พบคำสั่งซื้อนี้/.test(dA.msg)&&!dA.shown&&!leakB&&/ไม่พบ/.test(d2.msg)&&/ไม่พบ/.test(d3.msg)?'Pass':'Fail','B เปิด #order/<uuid ของ A> และ A เปิด #order/<uuid ของ B> → "ไม่พบคำสั่งซื้อนี้" ไม่เห็นข้อมูลอีกฝ่าย; uuid ไม่มีจริง/ผิดรูปก็ไม่พบ',`B→A: msg="${d.msg}", detailShown=${d.shown}, leak=${leak}; A→B: msg="${dA.msg}", shown=${dA.shown}, leak=${leakB}; uuid ศูนย์: "${d2.msg}"; ผิดรูป: "${d3.msg}"`,'UC03-10_B_opens_A_order.png, UC03-10_A_opens_B_order.png');
const i1=[['A orders?id=eq.B1',await rest(`orders?select=*&id=eq.${state.B1}`,{tok:tA})],['A order_items?order_id=eq.B1',await rest(`order_items?select=*&order_id=eq.${state.B1}`,{tok:tA})],['A orders?user_id=eq.B',await rest(`orders?select=*&user_id=eq.${B.id}`,{tok:tA})],['A order_items (all)',await rest(`order_items?select=order_id`,{tok:tA})],['B orders?id=eq.A1',await rest(`orders?select=*&id=eq.${state.A1}`,{tok:tB})],['B order_items?order_id=eq.A1',await rest(`order_items?select=*&order_id=eq.${state.A1}`,{tok:tB})],['B orders (all)',await rest(`orders?select=id,user_id`,{tok:tB})]];
const aIds=new Set(dbA.map(x=>x.id));
const okIdor=i1[0][1].body.length===0&&i1[1][1].body.length===0&&i1[2][1].body.length===0&&i1[3][1].body.every(r=>aIds.has(r.order_id))&&i1[4][1].body.length===0&&i1[5][1].body.length===0&&i1[6][1].body.length===1&&i1[6][1].body[0].user_id===B.id;
rec('UC03-11',okIdor?'Pass':'Fail','REST: A ขอ orders/order_items ของ B → []; A อ่าน order_items ทั้งหมดได้เฉพาะของตัวเอง; B ขอของ A → []; B เห็นแค่ 1 บิลของตน',i1.map(([n,r])=>`${n}: ${r.status} rows=${Array.isArray(r.body)?r.body.length:JSON.stringify(r.body).slice(0,60)}`).join(' | '));
fs.writeFileSync(EV+'UC03-11_rest_idor.json',JSON.stringify(i1.map(([n,r])=>({n,status:r.status,rows:Array.isArray(r.body)?r.body.length:r.body})),null,1));
// UC03-20 360px history A
await ctx.close();({ctx,page}=await open(360,780));await login(page,A);h=await openHistory(page);
await page.evaluate(()=>document.getElementById('history').scrollIntoView());await page.waitForTimeout(500);
const ox20=await overflowX(page);await page.screenshot({path:EV+'UC03-20_history_360.png',fullPage:true});
const det360=await openDetail(page,state.A2);const ox20b=await overflowX(page);await page.screenshot({path:EV+'UC03-20_detail_360.png',fullPage:true});
rec('UC03-20',!ox20&&!ox20b&&h.cards.length===dbA.length&&det360.shown?'Pass':'Fail','หน้าประวัติ/รายละเอียดที่ 360px อ่านได้ ไม่ล้นแนวนอน',`overflowX list=${ox20}, detail=${ox20b}; cards=${h.cards.length}`,'UC03-20_history_360.png, UC03-20_detail_360.png');
await ctx.close();
// UC03-19 special names: B history at 360px
({ctx,page}=await open(360,780));await login(page,B);h=await openHistory(page);const ox19=await overflowX(page);
await page.evaluate(()=>document.getElementById('history').scrollIntoView());await page.waitForTimeout(400);await page.screenshot({path:EV+'UC03-19_special_names_B_360.png',fullPage:true});
const dB=await openDetail(page,state.B1);const ox19b=await overflowX(page);await page.screenshot({path:EV+'UC03-19_special_names_detail_360.png',fullPage:true});
const lh=h.cards[0]?.linesHTML.join(' ')||'';const lt=h.cards[0]?.lines.join(' ')||'';
const ok19=lt.includes('ไก่ทอดหาดใหญ่ (3 ชิ้น) & ข้าวเหนียว')&&lh.includes('&amp;')&&lt.includes('(ชื่อยาวมากเพื่อทดสอบการตัดบรรทัด)')&&!ox19&&!ox19b&&dB.lines.some(l=>l.name==='ไก่ทอดหาดใหญ่ (3 ชิ้น) & ข้าวเหนียว'&&l.total.startsWith('89.75'))&&dB.grand.startsWith('209.75');
rec('UC03-19',ok19?'Pass':'Fail','B สั่ง id6 (มี & ()) และ id7 (ชื่อยาว) → ประวัติ/รายละเอียดแสดงชื่อถูกต้อง & ถูก escape ไม่ render HTML ไม่ล้นที่ 360px',`list text="${lt.slice(0,160)}"; html มี &amp;=${lh.includes('&amp;')}; overflowX list=${ox19}, detail=${ox19b}; detail grand=${dB.grand}`,'UC03-19_special_names_B_360.png, UC03-19_special_names_detail_360.png');
await ctx.close();
fs.writeFileSync('uc03_state.json',JSON.stringify(state,null,1));
const csp=allConsole.filter(e=>/CSPVIOLATION|Content Security Policy|DIALOG/i.test(e));
rec('UC03-CSP',csp.length===0?'Pass':'Fail','ไม่มี CSP violation / dialog แปลกปลอมระหว่างทดสอบ UC03',`CSP/dialog=${csp.length}; console errors=${allConsole.length}: ${JSON.stringify(allConsole).slice(0,600)}`);
await browser.close();save('results_uc03_run1.json');
