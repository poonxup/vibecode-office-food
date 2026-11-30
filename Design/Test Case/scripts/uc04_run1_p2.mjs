// UC04 Run 1 phase 2 (203): logged-out/logout/back/refresh/switch/duplicate, ≤640 collapse, responsive, storage, CSP, console, version, Google
import fs from 'fs';
import {EV,URL,A,B,rec,setMeta,browser,open,login,logout,header,badText,storage,allConsole,dialogs,extReq,save} from './uc04_common.mjs';
const M01={mock:true,given_name:'John',family_name:'Smith',full_name:'Mock User A',name:'Other Name',picture:'https://lh3.googleusercontent.com/a/uc04-test',email:A.e,email_verified:true};
const g80='Bartholomew'.repeat(8).slice(0,80),f80='Montgomery-Smythe'.repeat(5).slice(0,80);
await setMeta(A,M01);
const noUser=h=>h.cluster===0&&!h.body.includes('John')&&!h.body.includes(A.e)&&!h.titles.some(t=>t.includes('John')||t.includes(A.e));
// UC04-22 logged out 1280/360
const r22=[];for(const w of [1280,360]){const {ctx,page}=await open(w,800);const h=await header(page);const btns=await page.evaluate(()=>[...document.querySelectorAll('#auth-bar button, #auth-bar a, #auth-bar input')].filter(e=>e.getClientRects().length&&getComputedStyle(e).visibility!=='hidden').map(e=>(e.id||e.tagName)+':'+e.textContent.trim()));
 await page.screenshot({path:EV+`UC04-22_logged_out_${w}.png`,clip:{x:0,y:0,width:w,height:300}});r22.push({w,visible:btns,cluster:h.cluster,loginToggle:h.loginToggle,ox:h.ox});
 if(w===1280){await page.click('#btn-login-toggle');await page.waitForTimeout(300);await page.screenshot({path:EV+'UC04-22_login_panel_open.png',clip:{x:0,y:0,width:1280,height:500}})}await ctx.close()}
rec('UC04-22',r22.every(x=>x.cluster===0&&x.loginToggle&&x.visible.length===1&&/เข้าสู่ระบบ/.test(x.visible[0])&&!x.ox)?'Pass':'Fail','ไม่ล็อกอิน: มุมขวาบนมีเฉพาะปุ่ม "เข้าสู่ระบบ" (แผง Google/อีเมลเปิดเมื่อกด) ไม่มี avatar/ชื่อ/อีเมล/ปุ่มออก',JSON.stringify(r22),'UC04-22_logged_out_1280.png, UC04-22_logged_out_360.png, UC04-22_login_panel_open.png');
// UC04-23 logout clears immediately; UC04-24 back/refresh; UC04-31 storage
let {ctx,page}=await open();await login(page,A);
const stIn=await storage(page);
const t0=Date.now();if(await page.isVisible('#user-menu-toggle'))await page.click('#user-menu-toggle');await page.click('#btn-logout');
await page.waitForFunction(()=>!document.getElementById('user-cluster'),null,{timeout:5000,polling:20});const dt=Date.now()-t0;let h=await header(page);
await page.screenshot({path:EV+'UC04-23_after_logout.png',clip:{x:0,y:0,width:1280,height:300}});const stOut=await storage(page);
rec('UC04-23',dt<=1000&&noUser(h)&&h.loginToggle?'Pass':'Fail','กดออก → ชื่อ/อีเมล/avatar หายจาก DOM ภายใน ≤1 วินาที โดยไม่ reload',`หายใน ${dt} ms; cluster=${h.cluster}; John/อีเมล A ใน DOM/title=${!noUser(h)}; loginToggle=${h.loginToggle}`,'UC04-23_after_logout.png');
await page.goBack().catch(()=>{});await page.waitForTimeout(1000);if(!page.url().startsWith(URL))await page.goto(URL,{waitUntil:'networkidle'});await page.reload({waitUntil:'networkidle'});await page.waitForSelector('.menu-card');await page.waitForTimeout(1200);
const h24a=await header(page);await page.goto(URL+'#history',{waitUntil:'networkidle'});await page.waitForTimeout(1500);const h24b=await header(page);const st24=await storage(page);
const sbKeys=s=>[...Object.keys(s.local),...Object.keys(s.session)].filter(k=>k.startsWith('sb-'));
rec('UC04-24',noUser(h24a)&&noUser(h24b)&&sbKeys(st24).length===0?'Pass':'Fail','หลัง logout: Back + Refresh + เปิด URL ใหม่ในแท็บเดิม → ยังไม่ล็อกอิน ไม่มีข้อมูล A ไม่มี sb-* session',`back+reload cluster=${h24a.cluster}; reopen cluster=${h24b.cluster}; sb keys=${JSON.stringify(sbKeys(st24))}`);
await ctx.close();
const piiIn=Object.entries({...stIn.local,...stIn.session}).filter(([k,v])=>!k.startsWith('sb-')&&(/John|Smith|uc02\.user/i.test(v)||/name|email|user|profile/i.test(k)));
rec('UC04-31',piiIn.length===0&&sbKeys(stOut).length===0&&!/John|uc02/.test(JSON.stringify(stOut))&&!stIn.cookie&&(stIn.idb==='n/a'||stIn.idb.length===0)?'Pass':'Fail','ขณะล็อกอิน storage มีเฉพาะ sb-* ไม่มี key อื่นเก็บชื่อ/อีเมล; หลัง logout ไม่มี sb-* และไม่มีชื่อ/อีเมลค้าง; ไม่มี cookie/IndexedDB ใหม่',`ล็อกอิน: local keys=${JSON.stringify(Object.keys(stIn.local))} session keys=${JSON.stringify(Object.keys(stIn.session))} cookie="${stIn.cookie}" idb=${JSON.stringify(stIn.idb)}; PII นอก sb-=${piiIn.length}; หลัง logout: local=${JSON.stringify(Object.keys(stOut.local))} session=${JSON.stringify(Object.keys(stOut.session))}`);
// UC04-25 refresh while logged in (check immediately after load)
({ctx,page}=await open());await login(page,A);const early=[];for(let i=0;i<2;i++){await page.reload({waitUntil:'domcontentloaded'});await page.waitForTimeout(150);early.push(await header(page).then(x=>({cluster:x.cluster,name:x.name?.text,bad:badText(x)})).catch(e=>({err:e.message})));await page.waitForSelector('#user-cluster',{timeout:15000});await page.waitForTimeout(1500)}
h=await header(page);await page.screenshot({path:EV+'UC04-25_after_refresh.png',clip:{x:0,y:0,width:1280,height:300}});
rec('UC04-25',h.name.text==='John Smith'&&h.email.text===A.e&&h.avatar.text==='J'&&early.every(e=>!e.bad||e.bad.length===0)?'Pass':'Fail','refresh 2 ครั้งขณะล็อกอิน → ยังแสดง John Smith + อีเมล A + J; ระหว่างโหลดไม่มีข้อความเสีย',`หลัง refresh: ${h.name.text} / ${h.email.text} / ${h.avatar.text}; ตรวจทันทีหลังโหลด=${JSON.stringify(early)}`,'UC04-25_after_refresh.png');
// UC04-26 switch A -> B
await logout(page);await login(page,B);h=await header(page);const st26=await storage(page);await page.screenshot({path:EV+'UC04-26_switch_to_B.png',clip:{x:0,y:0,width:1280,height:300}});
const stale=/John|Smith|uc02\.user\.a/.test(h.body+JSON.stringify(h.titles)+h.barHTML)||/John|Smith|uc02\.user\.a/.test(JSON.stringify(st26));
rec('UC04-26',h.name.text==='Mock User B'&&h.email.text===B.e&&!stale&&h.cluster===1?'Pass':'Fail','A (M-01) → logout → B ในเบราว์เซอร์เดียว: แสดงเฉพาะ Mock User B; ไม่มี John/Smith/อีเมล A ใน DOM/title/storage',`B: ${h.name.text} / ${h.email.text}; stale A=${stale}`,'UC04-26_switch_to_B.png');
await ctx.close();
// UC04-27 duplicate clicks
({ctx,page}=await open());await page.click('#btn-login-toggle');await page.fill('#auth-email',A.e);await page.fill('#auth-password',A.p);await page.dblclick('#btn-login');await page.waitForSelector('#user-cluster',{timeout:15000});await page.waitForTimeout(2000);
const c1=(await header(page)).cluster;await page.dblclick('#btn-logout').catch(()=>{});await page.waitForTimeout(2000);h=await header(page);const e27=allConsole.filter(x=>/pageerror/.test(x));
rec('UC04-27',c1===1&&h.cluster===0&&h.loginToggle&&e27.length===0?'Pass':'Fail','ดับเบิลคลิกเข้าสู่ระบบ / ออกจากระบบ → กลุ่มผู้ใช้ 1 ชุด, logout สองครั้งไม่ error สถานะถูกต้อง',`หลังดับเบิลคลิก login cluster=${c1}; หลังดับเบิลคลิก logout cluster=${h.cluster} loginToggle=${h.loginToggle}; pageerror=${e27.length}`);
await ctx.close();
// UC04-28 narrow 360 & 640
const r28=[];for(const [w,hh] of [[360,740],[640,800]]){({ctx,page}=await open(w,hh));await login(page,A);const b=await header(page);await page.screenshot({path:EV+`UC04-28_collapsed_${w}.png`,clip:{x:0,y:0,width:w,height:300}});
 await page.click('#user-menu-toggle');await page.waitForTimeout(300);const o=await header(page);await page.screenshot({path:EV+`UC04-28_panel_open_${w}.png`,clip:{x:0,y:0,width:w,height:420}});
 const panelBox=await page.evaluate(()=>{const r=document.getElementById('user-panel').getBoundingClientRect();return {l:r.left,r:r.right,w:innerWidth}});
 await page.click('#btn-logout');await page.waitForSelector('#btn-login-toggle',{timeout:10000});const after=await header(page);
 r28.push({w,before:{toggle:b.toggle,nameVis:b.name.vis,emailVis:b.email.vis,logoutVis:b.logoutVis,avatar:b.avatar?.text},open:{expanded:o.toggle.expanded,nameVis:o.name.vis,emailVis:o.email.vis,logoutVis:o.logoutVis,ox:o.ox},panelBox,loggedOut:after.cluster===0,ox:b.ox});await ctx.close()}
rec('UC04-28',r28.every(x=>x.before.toggle.vis&&x.before.toggle.expanded==='false'&&!x.before.nameVis&&!x.before.emailVis&&!x.before.logoutVis&&x.open.expanded==='true'&&x.open.nameVis&&x.open.emailVis&&x.open.logoutVis&&!x.open.ox&&x.panelBox.l>=0&&x.panelBox.r<=x.panelBox.w&&x.loggedOut&&!x.ox)?'Pass':'Fail','360/640: ยุบเป็นปุ่ม avatar aria-expanded=false (ชื่อ/อีเมล/ปุ่มออกไม่แสดง) → แตะ → true เห็นครบ → กดออกจากแผงได้; แผงอยู่ในจอ ไม่ล้นแนวนอน',JSON.stringify(r28),'UC04-28_collapsed_360.png, UC04-28_panel_open_360.png, UC04-28_panel_open_640.png');
// UC04-29 close by 2nd tap / Esc / outside; keyboard
({ctx,page}=await open(360,740));await login(page,A);const exp=()=>page.evaluate(()=>({e:document.getElementById('user-menu-toggle').getAttribute('aria-expanded'),vis:getComputedStyle(document.getElementById('user-panel')).display!=='none'}));
const r29={};await page.click('#user-menu-toggle');r29.open1=await exp();await page.click('#user-menu-toggle');r29.secondTap=await exp();
await page.click('#user-menu-toggle');await page.keyboard.press('Escape');await page.waitForTimeout(200);r29.esc=await exp();
await page.click('#user-menu-toggle');await page.mouse.click(180,600);await page.waitForTimeout(200);r29.outside=await exp();
await page.focus('#user-menu-toggle');await page.keyboard.press('Enter');await page.waitForTimeout(200);r29.enter=await exp();await page.keyboard.press('Escape');await page.waitForTimeout(200);r29.escAfterEnter=await exp();
r29.focusAfterEsc=await page.evaluate(()=>document.activeElement?.id);await page.keyboard.press('Space');await page.waitForTimeout(200);r29.space=await exp();await page.keyboard.press('Escape');
// Tab reachability from page start
await page.evaluate(()=>document.activeElement&&document.activeElement.blur());let reach=false;for(let i=0;i<15;i++){await page.keyboard.press('Tab');if(await page.evaluate(()=>document.activeElement?.id==='user-menu-toggle')){reach=true;break}}r29.tabReach=reach;
const fv=await page.evaluate(()=>{const s=getComputedStyle(document.activeElement);return s.outlineStyle+' '+s.outlineWidth});r29.focusOutline=fv;
await page.screenshot({path:EV+'UC04-29_keyboard_focus.png',clip:{x:0,y:0,width:360,height:300}});await ctx.close();
const closed=x=>x.e==='false'&&!x.vis,opened=x=>x.e==='true'&&x.vis;
rec('UC04-29',opened(r29.open1)&&closed(r29.secondTap)&&closed(r29.esc)&&closed(r29.outside)&&opened(r29.enter)&&closed(r29.escAfterEnter)&&opened(r29.space)&&r29.tabReach?'Pass':'Fail','360px: แตะซ้ำ/Esc/คลิกนอกแผง ปิดได้ (aria-expanded=false); Tab ถึงปุ่ม avatar; Enter/Space เปิดได้',JSON.stringify(r29),'UC04-29_keyboard_focus.png');
// UC04-30 responsive matrix + UC04-42 boundary
const r30=[];const overlap=(a,b)=>a&&b&&!(a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t);
for(const [lab,meta] of [['out',null],['M-01',M01],['M-10',{mock:true,given_name:g80,family_name:f80}]]){if(meta)await setMeta(A,meta);
 for(const w of [360,640,641,768,1280]){({ctx,page}=await open(w,800));if(meta)await login(page,A);const h=await header(page);
  const boxes=await page.evaluate(()=>{const bx=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom}};return {bar:bx('#auth-bar > *'),h1:bx('.hero-title h1'),pill:bx('.cart-pill:not(.is-hidden)'),sum:bx('#sum-total')}});
  if(w===641||w===360)await page.screenshot({path:EV+`UC04-30_${lab}_${w}.png`,clip:{x:0,y:0,width:w,height:300}});
  const wide=w>640;r30.push({lab,w,ox:h.ox,sw:h.sw,cw:h.cw,overlapH1:overlap(boxes.bar,boxes.h1),overlapPill:overlap(boxes.bar,boxes.pill),wideOk:!meta||(wide?(h.name.vis&&h.email.vis&&h.logoutVis&&!h.toggle.vis):(h.toggle.vis&&!h.name.vis))});await ctx.close()}}
fs.writeFileSync(EV+'UC04-30_responsive_matrix.json',JSON.stringify(r30,null,1));
rec('UC04-30',r30.every(x=>!x.ox&&!x.overlapH1&&!x.overlapPill&&x.wideOk)?'Pass':'Fail','360/640/641/768/1280 × (ไม่ล็อกอิน, M-01, M-10): ไม่ล้นแนวนอน ไม่ทับชื่อแอป/ปุ่มตะกร้า; >640 แสดงชื่อ อีเมล ปุ่มออกโดยไม่ต้องแตะ; ≤640 ยุบ',r30.map(x=>`${x.lab}@${x.w}: ox=${x.ox} h1=${x.overlapH1} pill=${x.overlapPill} layout=${x.wideOk}`).join('; '),'UC04-30_M-01_641.png, UC04-30_M-10_360.png, UC04-30_responsive_matrix.json');
await setMeta(A,M01);({ctx,page}=await open(641,800));await login(page,A);const st42=[];const snap=async lab=>{const x=await header(page);st42.push({lab,w:page.viewportSize().width,cluster:x.cluster,toggleVis:x.toggle.vis,exp:x.toggle.expanded,nameVis:x.name.vis,logoutVis:x.logoutVis,ox:x.ox})};
await snap('641');await page.setViewportSize({width:640,height:800});await page.waitForTimeout(400);await snap('640');await page.click('#user-menu-toggle');await page.waitForTimeout(200);await snap('640-open');
await page.setViewportSize({width:641,height:800});await page.waitForTimeout(400);await snap('641-after');await page.setViewportSize({width:640,height:800});await page.waitForTimeout(400);await snap('640-again');
await page.screenshot({path:EV+'UC04-42_640_again.png',clip:{x:0,y:0,width:640,height:400}});await ctx.close();
fs.writeFileSync(EV+'UC04-42_breakpoint.json',JSON.stringify(st42,null,1));
const s=Object.fromEntries(st42.map(x=>[x.lab,x]));const consistent=st42.filter(x=>x.w<=640).every(x=>(x.exp==='true')===x.nameVis);
rec('UC04-42',s['641'].nameVis&&s['641'].logoutVis&&!s['641'].toggleVis&&s['640'].toggleVis&&s['640'].exp==='false'&&!s['640'].nameVis&&s['640-open'].nameVis&&s['641-after'].nameVis&&s['641-after'].logoutVis&&consistent&&st42.every(x=>x.cluster===1&&!x.ox)?'Pass':'Fail','641↔640: 641 แสดงเต็ม, 640 ยุบ + aria-expanded; หลังเปลี่ยนขนาดไปมา aria-expanded ตรงกับการแสดงแผง กลุ่มผู้ใช้ 1 ชุด ไม่ล้น',JSON.stringify(st42),'UC04-42_640_again.png, UC04-42_breakpoint.json');
// UC04-36 Google button (logged out) -> Google sign-in page
({ctx,page}=await open());await page.click('#btn-login-toggle');const nav=[];page.on('request',r=>{if(r.isNavigationRequest())nav.push(r.url())});
await Promise.all([page.waitForURL(/accounts\.google\.com/,{timeout:30000}),page.click('#btn-google')]);await page.waitForTimeout(2000);
const az=nav.find(u=>u.includes('/auth/v1/authorize'));const q=az?Object.fromEntries(new globalThis.URL(az).searchParams):{};
await page.screenshot({path:EV+'UC04-36_google_signin.png'});const gt=await page.title();await ctx.close();
rec('UC04-36','Blocked-needs-human','ล็อกอิน Google จริงผ่าน consent → header แสดง given/family + อีเมล Google + avatar ตัวอักษร',`ทดสอบได้ถึงหน้า Google Sign in: title="${gt}", authorize provider=${q.provider} code_challenge_method=${q.code_challenge_method} redirect_to=${q.redirect_to}; หลังจากนั้นต้องใช้บัญชี Google จริงของเจ้าของ (ส่วนแสดงผลทดสอบด้วยการจำลอง metadata ใน UC04-01..21)`,'UC04-36_google_signin.png');
// restore
await setMeta(A,A.m0);
await browser.close();save('results_uc04_run1.json');
