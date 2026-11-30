// BUG-UC02-01 Run 1 (203): regression on v1.3.1 — UC02 core login/logout (not signup), UC03 order/history/IDOR (user A only; test order deleted afterwards by exact id via SQL), UC04 header. User B NOT used (reserved for 204).
import fs from 'fs';
import {URL,SB,K,A,B,rec,ict,token,browser,open,login,logout,header,storage,save} from './uc04_common.mjs';
const EV='evidence_bug0201_r1/';const r=[];const ok=(n,c,d)=>{r.push({n,ok:!!c,d});console.log(c?'✔':'✘',n,String(d??'').slice(0,160))};
let {ctx,page}=await open();
await page.click('#btn-login-toggle');await page.click('#btn-login');await page.waitForTimeout(500);ok('UC02-M1 ไม่กรอกแล้วกดเข้าสู่ระบบ ไม่ล็อกอิน',(await header(page)).cluster===0);
await page.fill('#auth-email',A.e);await page.fill('#auth-password','wrong-password-x1');await page.click('#btn-login');await page.waitForTimeout(2500);
const msg=await page.evaluate(()=>document.getElementById('auth-msg')?.innerText.trim());ok('UC02-M2 รหัสผิด ข้อความทั่วไป',(await header(page)).cluster===0&&msg&&!/invalid_credentials|AuthApiError|400/.test(msg),msg);
await page.reload({waitUntil:'networkidle'});await page.waitForSelector('.menu-card');await page.click('.menu-card[data-id="1"]');await page.click('#btn-confirm');await page.waitForTimeout(1000);
const guard=await page.evaluate(()=>document.getElementById('order-guard').hidden?null:document.getElementById('order-guard').innerText);ok('UC02-07/UC03-03 ไม่ล็อกอินกดยืนยัน → ให้ล็อกอิน',/เข้าสู่ระบบ/.test(guard||''),guard);
const gmsg=await page.evaluate(()=>{const m=document.getElementById('auth-msg');return m&&!m.hidden&&getComputedStyle(m).display!=='none'?m.textContent:''});ok('UC02-01 หน้าปกติ (ไม่มี error ใน URL) ไม่แสดงข้อความ Google ไม่สำเร็จ',!/Google ไม่สำเร็จ/.test(gmsg),gmsg);
await login(page,A);let h=await header(page);ok('UC02-03/UC04 ล็อกอิน A แสดงชื่อ/อีเมล/avatar/ปุ่มออก (1280)',h.name.text==='Mock User A'&&h.email.text===A.e&&h.logoutVis&&h.avatar?.text==='M'&&h.avatar.st.w===40,`${h.name.text} | ${h.email.text} | avatar ${h.avatar?.text} ${h.avatar?.st.w}x${h.avatar?.st.h}`);
ok('UC02-04 URL ไม่มี token',!/token|code=/.test(page.url()),page.url());
await page.screenshot({path:EV+'REG_UC04_header_1280.png',clip:{x:0,y:0,width:1280,height:200}});
await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#user-cluster');ok('UC02-11 refresh ยังล็อกอิน',(await header(page)).cluster===1);
await page.evaluate(()=>{location.hash='#history'});await page.waitForTimeout(800);await logout(page);const st=await storage(page);ok('UC02-08/UC04-23 logout: ไม่มี sb-* ชื่อหายจาก header',Object.keys(st.local).filter(k=>k.startsWith('sb-')).length===0&&(await header(page)).cluster===0);
await page.goBack().catch(()=>{});await page.waitForTimeout(500);const backUrl=page.url();await page.reload({waitUntil:'networkidle'});await page.waitForSelector('.menu-card');ok('UC02-09 Back+Refresh หลัง logout ยังไม่ล็อกอิน',(await header(page)).cluster===0&&backUrl.startsWith(URL),backUrl);await ctx.close();
// UC04 ≤640 collapse (A)
for(const [w,hh] of [[360,740],[640,800]]){({ctx,page}=await open(w,hh));await login(page,A);const b=await header(page);await page.click('#user-menu-toggle');await page.waitForTimeout(300);const o=await header(page);
 if(w===360)await page.screenshot({path:EV+'REG_UC04_panel_open_360.png',clip:{x:0,y:0,width:360,height:400}});await page.keyboard.press('Escape');await page.waitForTimeout(200);const e=await header(page);
 await page.click('#user-menu-toggle');await page.click('#btn-logout');await page.waitForSelector('#btn-login-toggle',{timeout:10000});const a=await header(page);
 ok(`UC04-28/29 ${w}px ยุบ→แตะเปิด→Esc ปิด→ออกจากระบบ`,b.toggle.vis&&b.toggle.expanded==='false'&&!b.name.vis&&o.toggle.expanded==='true'&&o.name.vis&&o.logoutVis&&e.toggle.expanded==='false'&&a.cluster===0&&!b.ox&&!o.ox,`avatar=${b.avatar?.text} exp ${b.toggle.expanded}→${o.toggle.expanded}→esc ${e.toggle.expanded} out=${a.cluster===0}`);await ctx.close()}
// REST isolation (A only)
const tA=await token(A);const pf=await (await fetch(SB+`/rest/v1/profiles?select=id&id=eq.${B.id}`,{headers:{apikey:K,Authorization:'Bearer '+tA}})).json();const an=await fetch(SB+'/rest/v1/profiles?select=*',{headers:{apikey:K}});
ok('UC02-AB A อ่าน profile B ไม่ได้ / anon 401',Array.isArray(pf)&&pf.length===0&&an.status===401,`A→B rows=${pf.length}; anon=${an.status}`);
// UC03
({ctx,page}=await open());await login(page,A);
const dis=await page.evaluate(()=>document.getElementById('btn-confirm').disabled);ok('UC03-02 ตะกร้าว่าง ปุ่ม disabled',dis);
await page.click('.menu-card[data-id="9"]');await page.click('.menu-card[data-id="8"]');await page.click('#btn-confirm');await page.waitForFunction(()=>!document.getElementById('order-success').hidden||!document.getElementById('order-guard').hidden,null,{timeout:20000});
const s=await page.evaluate(()=>({succ:document.getElementById('order-success').hidden?null:document.getElementById('order-success').innerText,total:document.getElementById('sum-total').textContent}));
const orders=await (await fetch(SB+'/rest/v1/orders?select=id,total,created_at&order=created_at.desc',{headers:{apikey:K,Authorization:'Bearer '+tA}})).json();const newId=orders[0].id;
fs.writeFileSync('bug0201_extra_orders.json',JSON.stringify([{id:newId,created_ict:ict()}]));
ok('UC03-01 ยืนยันสั่ง (id9+id8 = 36.00) สำเร็จ ตะกร้า 0.00',s.succ&&s.total.startsWith('0.00')&&Number(orders[0].total)===36,`${s.succ}; ${s.total}; new order ${newId} total ${orders[0].total}`);
await page.evaluate(()=>{location.hash='#history'});await page.waitForFunction(()=>document.querySelectorAll('.order-card').length>0,null,{timeout:15000});
const cards=await page.evaluate(()=>[...document.querySelectorAll('.order-card')].map(c=>({id:c.dataset.orderId,t:c.querySelector('.order-total').textContent})));
await page.screenshot({path:EV+'REG_UC03_history_A.png',fullPage:true});
ok('UC03-07 ประวัติ A เรียงใหม่→เก่า (3 บิล) รูปแบบเงิน',cards.length===3&&cards[0].id===newId&&cards.map(c=>c.t).join('|')==='36.00 บาท|2,501.00 บาท|155.50 บาท',JSON.stringify(cards));
await page.click(`.order-card[data-order-id="065b0006-ba7a-4f86-a44f-77243d8a7675"]`);await page.waitForSelector('#history-detail:not([hidden]) .detail-line');const det=await page.evaluate(()=>document.querySelector('.detail-grand b').textContent);
ok('UC03-08 รายละเอียดบิล 155.50',det.startsWith('155.50'),det);await ctx.close();
({ctx,page}=await open(360,740));await login(page,A);await page.evaluate(()=>{location.hash='#order/5a5f5881-ebb8-47bb-bc76-3f1453f5334b'});await page.waitForTimeout(3000);
const nf=await page.evaluate(()=>document.getElementById('history-msg').innerText);const ox=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
await page.screenshot({path:EV+'REG_UC03_A_idor_B_360.png',fullPage:true});ok('UC03-10 A เปิดบิล B → ไม่พบ (360px ไม่ล้น)',/ไม่พบคำสั่งซื้อนี้/.test(nf)&&!ox,nf);await ctx.close();
const ib=await (await fetch(SB+`/rest/v1/orders?select=id&id=eq.5a5f5881-ebb8-47bb-bc76-3f1453f5334b`,{headers:{apikey:K,Authorization:'Bearer '+tA}})).json();
const ii=await (await fetch(SB+`/rest/v1/order_items?select=id&order_id=eq.5a5f5881-ebb8-47bb-bc76-3f1453f5334b`,{headers:{apikey:K,Authorization:'Bearer '+tA}})).json();
const anon=await fetch(SB+'/rest/v1/orders?select=*',{headers:{apikey:K}});const ins=await fetch(SB+'/rest/v1/orders',{method:'POST',headers:{apikey:K,Authorization:'Bearer '+tA,'Content-Type':'application/json'},body:JSON.stringify({user_id:A.id,total:1})});
const un=await fetch(SB+'/rest/v1/rpc/place_order',{method:'POST',headers:{apikey:K,Authorization:'Bearer '+tA,'Content-Type':'application/json'},body:JSON.stringify({items:[{menu_item_id:11,qty:1}]})});
ok('UC03-11/12/13/16 REST: A อ่านบิล/รายการของ B=[], anon 401, insert ตรง 403, เมนู 11 ถูกปฏิเสธ',ib.length===0&&ii.length===0&&anon.status===401&&ins.status===403&&un.status===400,`A→B order=${ib.length} items=${ii.length}; anon=${anon.status}; insert=${ins.status}; unavailable=${un.status}`);
fs.writeFileSync('bug0201_r1_regr.json',JSON.stringify(r,null,1));await browser.close();
