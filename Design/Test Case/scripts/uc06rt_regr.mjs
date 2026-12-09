// UC06 Run 1 (203): RG-02/03/05 regression on v1.6.0 — copy of uc05_r1_regr.mjs: UC02 login/logout (A), UC04 header, UC03 history READ-ONLY (no order created). UC03-07 adjusted: A's expected history = A's orders read from DB via A's own REST token (2 baseline + UC06 mock bills of A), newest first.
import fs from 'fs';
import {URL,SB,K,A,B,rec,ict,token,browser,open,login,logout,header,storage,save} from './uc06rt_common.mjs';
const EV='evidence_uc06_rt161/';const r=[];const ok=(n,c,d)=>{r.push({n,ok:!!c,d});console.log(c?'✔':'✘',n,String(d??'').slice(0,160))};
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
// UC03 (read-only)
({ctx,page}=await open());await login(page,A);
await page.evaluate(()=>{location.hash='#history'});await page.waitForFunction(()=>document.querySelectorAll('.order-card').length>0,null,{timeout:15000});
const cards=await page.evaluate(()=>[...document.querySelectorAll('.order-card')].map(c=>({id:c.dataset.orderId,t:c.querySelector('.order-total').textContent})));
await page.screenshot({path:EV+'REG_UC03_history_A.png',fullPage:true});
const ref=await (await fetch(SB+'/rest/v1/orders?select=id,total,user_id&order=created_at.desc',{headers:{apikey:K,Authorization:'Bearer '+tA}})).json();const fmtB=n=>Number(n).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2})+' บาท';
const expIds=ref.map(o=>o.id);const expT=ref.map(o=>fmtB(o.total)).join('|');const baseOk=expIds.includes('065b0006-ba7a-4f86-a44f-77243d8a7675')&&expIds.includes('f10caf72-510c-4afd-9fb5-a28f09e2dfa4')&&ref.every(o=>o.user_id===A.id);
ok(`UC03-07 ประวัติ A (2 บิลเดิม + ${ref.length-2} บิล mock UC06 ของ A = ${ref.length}) เรียงใหม่→เก่า รูปแบบเงิน; ไม่มีบิลของคนอื่น`,baseOk&&cards.length===ref.length&&cards.map(c=>c.t).join('|')===expT&&JSON.stringify(cards.map(c=>c.id))===JSON.stringify(expIds),`UI ${cards.length} vs DB(REST A) ${ref.length}: `+JSON.stringify(cards.map(c=>c.id.slice(0,8)+' '+c.t)).slice(0,600));
await page.click(`.order-card[data-order-id="065b0006-ba7a-4f86-a44f-77243d8a7675"]`);await page.waitForSelector('#history-detail:not([hidden]) .detail-line');const det=await page.evaluate(()=>document.querySelector('.detail-grand b').textContent);
ok('UC03-08 รายละเอียดบิล 155.50',det.startsWith('155.50'),det);await ctx.close();
({ctx,page}=await open(360,740));await login(page,A);await page.evaluate(()=>{location.hash='#order/5a5f5881-ebb8-47bb-bc76-3f1453f5334b'});await page.waitForTimeout(3000);
const nf=await page.evaluate(()=>document.getElementById('history-msg').innerText);const ox=await page.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
await page.screenshot({path:EV+'REG_UC03_A_idor_B_360.png',fullPage:true});ok('UC03-10 A เปิดบิล B → ไม่พบ (360px ไม่ล้น)',/ไม่พบคำสั่งซื้อนี้/.test(nf)&&!ox,nf);await ctx.close();
const ib=await (await fetch(SB+`/rest/v1/orders?select=id&id=eq.5a5f5881-ebb8-47bb-bc76-3f1453f5334b`,{headers:{apikey:K,Authorization:'Bearer '+tA}})).json();
const ii=await (await fetch(SB+`/rest/v1/order_items?select=id&order_id=eq.5a5f5881-ebb8-47bb-bc76-3f1453f5334b`,{headers:{apikey:K,Authorization:'Bearer '+tA}})).json();
const anon=await fetch(SB+'/rest/v1/orders?select=*',{headers:{apikey:K}});
ok('UC03-11/12 REST: A อ่านบิล/รายการของ B=[], anon 401 (อ่านอย่างเดียว)',ib.length===0&&ii.length===0&&anon.status===401,`A→B order=${ib.length} items=${ii.length}; anon=${anon.status}`);
fs.writeFileSync('evidence_uc06_rt161/regr.json',JSON.stringify(r,null,1));await browser.close();
