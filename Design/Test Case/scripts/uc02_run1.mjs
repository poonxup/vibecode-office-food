import { chromium } from 'playwright-core';
import fs from 'fs';
const env=Object.fromEntries(fs.readFileSync('.env.test','utf8').trim().split('\n').map(l=>l.split(/=(.*)/s).slice(0,2)));
const URL='https://vibecode-office-food.vercel.app/';const SB='https://yhcjsgbffgabsmsybnle.supabase.co';const K='sb_publishable_lEGRtI6NGfCNwm1V96lWDw_omtbL7h3';
const EV='evidence_uc02_r1/';const results=[];const rec=(tc,status,expected,actual,ev='')=>{results.push({tc,status,expected,actual,ev});console.log(tc,status,'|',actual)};
const A={e:env.UC02_USER_A_EMAIL,p:env.UC02_USER_A_PASSWORD},B={e:env.UC02_USER_B_EMAIL,p:env.UC02_USER_B_PASSWORD};
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const allConsole=[];
async function open(w=1280,h=800,url=URL){const ctx=await browser.newContext({viewport:{width:w,height:h}});const page=await ctx.newPage();const errs=[];
 page.on('console',m=>{if(m.type()==='error'){errs.push(m.text());allConsole.push(m.text())}});page.on('pageerror',e=>{errs.push('pageerror: '+e.message);allConsole.push('pageerror: '+e.message)});
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSPVIOLATION '+e.violatedDirective+' '+e.blockedURI)));
 await page.goto(url,{waitUntil:'networkidle'});await page.waitForSelector('.menu-card',{timeout:15000});return {ctx,page,errs};}
const bar=p=>p.evaluate(()=>{const r=document.getElementById('auth-bar');return {text:r.innerText.replace(/\s+/g,' ').trim(),logout:!!document.getElementById('btn-logout'),form:!!document.getElementById('auth-form'),google:document.getElementById('btn-google')?.innerText.trim()||null,history:!!document.getElementById('btn-history')}});
const sbKeys=p=>p.evaluate(()=>{const o=[];for(const s of [localStorage,sessionStorage])for(let i=0;i<s.length;i++){const k=s.key(i);if(k.startsWith('sb-'))o.push(k)}return o});
async function login(p,u){await p.fill('#auth-email',u.e);await p.fill('#auth-password',u.p);await p.click('#btn-login');await p.waitForSelector('#btn-logout',{timeout:15000});await p.waitForTimeout(800);}
const overflowX=p=>p.evaluate(()=>document.documentElement.scrollWidth>document.documentElement.clientWidth);
const sum=p=>p.evaluate(()=>({qty:document.getElementById('sum-qty').textContent.trim(),total:document.getElementById('sum-total').textContent.trim(),lines:document.querySelectorAll('#sum-lines li.line').length}));

// UC02-01
let {ctx,page,errs}=await open();let b=await bar(page);
await page.screenshot({path:EV+'UC02-01_logged_out.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-01',b.google==='เข้าสู่ระบบด้วย Google'&&!b.logout?'Pass':'Fail','ยังไม่ล็อกอิน: มีปุ่ม "เข้าสู่ระบบด้วย Google" ไม่มีชื่อผู้ใช้/ปุ่มออก',`google="${b.google}", logout=${b.logout}, form=${b.form}`,'UC02-01_logged_out.png');
// UC02-02 google
const reqs=[];page.on('request',r=>{if(/authorize|accounts\.google/.test(r.url()))reqs.push(r.url())});
await page.click('#btn-google',{force:true});await page.waitForTimeout(1500);const gmsg=(await page.evaluate(()=>document.getElementById('auth-msg')?.innerText||'')).trim();
await page.screenshot({path:EV+'UC02-02_google_disabled.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-02','Blocked','กด Google ไป authorize พร้อม state/PKCE S256/redirect_uri โดเมนเรา จนถึงหน้า consent',`Google provider ปิด (external.google=false, AUTH_PROVIDERS.google=false); ข้อความ="${gmsg}"; request authorize=${reqs.length} — Blocked รอเจ้าของเปิด provider`,'UC02-02_google_disabled.png');
// missing / invalid login
await page.click('#btn-login');await page.waitForTimeout(500);const miss=await page.evaluate(()=>({valid:document.getElementById('auth-form').checkValidity(),logout:!!document.getElementById('btn-logout')}));
rec('UC02-M1',!miss.valid&&!miss.logout?'Pass':'Fail','กดเข้าสู่ระบบโดยไม่กรอก ต้องไม่ส่ง/ไม่ล็อกอิน',JSON.stringify(miss));
await page.fill('#auth-email',A.e);await page.fill('#auth-password','wrong-password-x1');await page.click('#btn-login');await page.waitForTimeout(2500);
const bad=await page.evaluate(()=>({msg:document.getElementById('auth-msg')?.innerText.trim(),logout:!!document.getElementById('btn-logout')}));
await page.screenshot({path:EV+'UC02-M2_wrong_password.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-M2',!bad.logout&&bad.msg&&!/invalid_credentials|400|AuthApiError/i.test(bad.msg)?'Pass':'Fail','รหัสผิด: ไม่ล็อกอิน แสดงข้อความทั่วไป ไม่มี error ดิบ',JSON.stringify(bad),'UC02-M2_wrong_password.png');
await page.fill('#auth-email','not-an-email');await page.fill('#auth-password','x');const inv=await page.evaluate(()=>document.getElementById('auth-form').checkValidity());
rec('UC02-M3',!inv?'Pass':'Fail','อีเมลรูปแบบผิด ต้องไม่ผ่าน validation',`checkValidity=${inv}`);
// UC02-07 unauth confirm
await page.reload({waitUntil:'networkidle'});await page.waitForSelector('.menu-card');
await page.click('.menu-card[data-id="1"]');await page.waitForTimeout(300);
const cbState=await page.evaluate(()=>({disabled:document.getElementById('btn-confirm').disabled}));
if(!cbState.disabled)await page.click('#btn-confirm');await page.waitForTimeout(800);
const guard=await page.evaluate(()=>({guard:document.getElementById('order-guard').hidden?null:document.getElementById('order-guard').innerText.trim(),history:!document.getElementById('history').hidden,s:document.getElementById('sum-total').textContent}));
await page.screenshot({path:EV+'UC02-07_guard.png',fullPage:true});
rec('UC02-07',guard.guard&&!guard.history?'Pass':'Fail','ไม่ล็อกอิน: กดยืนยันสั่งซื้อ ต้องแจ้งให้ล็อกอิน ไม่บันทึก/ไม่เปิดประวัติ; ไม่มีปุ่มประวัติ',`confirmDisabled=${cbState.disabled}; guard="${guard.guard}"; historyOpen=${guard.history}; btn-history=${b.history}; ตะกร้ายังคง ${guard.s}`,'UC02-07_guard.png');
// UC02-03 login A
await login(page,A);b=await bar(page);const url1=page.url();
await page.screenshot({path:EV+'UC02-03_logged_in_A.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-03',b.logout&&(b.text.includes(A.e)||b.text.includes('Mock User A'))?'Pass':'Fail','ล็อกอิน A: แสดงชื่อ/อีเมล + ปุ่มออกจากระบบ',`bar="${b.text}"`,'UC02-03_logged_in_A.png');
const hist=await page.evaluate(()=>history.length);
rec('UC02-04',!/token|code=|access|refresh/i.test(url1)?'Pass':'Fail','ไม่มี token/code ค้างใน URL',`url=${url1}`);
// UC02-06 logged-in cart
await page.click('.menu-card[data-id="1"]');await page.click('.menu-card[data-id="1"]');await page.click('.menu-card[data-id="3"]');for(let i=0;i<3;i++)await page.click('.menu-card[data-id="5"]');
let s=await sum(page);rec('UC02-06',s.total.includes('371.50')&&s.qty==='7 ชิ้น'&&s.lines===3?'Pass':'Fail','ล็อกอินแล้วคำนวณถูก: ตะกร้าเดิมก่อนล็อกอิน id1x1 + TC-10 (id1x2,id3x1,id5x3) = id1x3 165.00 + 70.00 + 136.50 = 7 ชิ้น 371.50',JSON.stringify(s));
// UC02-11 refresh logged in
await page.reload({waitUntil:'networkidle'});await page.waitForSelector('.menu-card');await page.waitForTimeout(1000);b=await bar(page);s=await sum(page);
rec('UC02-11',b.logout&&s.total.startsWith('0.00')?'Pass':'Fail','refresh ขณะล็อกอิน: ยังล็อกอิน ตะกร้า 0.00 (BA-C2)',`logout=${b.logout}; ${JSON.stringify(s)}`);
// UC02-10 prep tokens
const sess=await page.evaluate(()=>{for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);if(k.startsWith('sb-')&&k.endsWith('auth-token'))return JSON.parse(localStorage.getItem(k))}return null});
// UC02-08 logout
await page.click('#btn-logout');await page.waitForSelector('#auth-form',{timeout:15000});await page.waitForTimeout(800);b=await bar(page);const keys=await sbKeys(page);
await page.screenshot({path:EV+'UC02-08_logged_out.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-08',!b.logout&&b.form&&keys.length===0?'Pass':'Fail','ออกจากระบบ: กลับเป็นไม่ล็อกอิน ไม่มี session ใน storage',`logout=${b.logout}, form=${b.form}, sbKeys=${JSON.stringify(keys)}`,'UC02-08_logged_out.png');
// UC02-09 back/refresh
await page.goBack().catch(()=>{});await page.waitForTimeout(1000);const backUrl=page.url();if(!backUrl.startsWith(URL)){await page.goto(URL,{waitUntil:'networkidle'});await page.waitForSelector('.menu-card')}let b1=await bar(page).catch(()=>({logout:'n/a'}));await page.reload({waitUntil:'networkidle'});await page.waitForSelector('.menu-card');await page.waitForTimeout(1000);const b2=await bar(page);
rec('UC02-09',b1.logout!==true&&!b2.logout?'Pass':'Fail','หลัง logout กด Back/Refresh ต้องยังออกจากระบบ',`back→${backUrl} แล้วกลับเข้าหน้าแอป logout=${b1.logout}; afterReload logout=${b2.logout}`);
// UC02-10 old tokens
let r10='no session captured',ok10=false;
if(sess){const rt=await fetch(SB+'/auth/v1/token?grant_type=refresh_token',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({refresh_token:sess.refresh_token})});
 const at=await fetch(SB+'/auth/v1/user',{headers:{apikey:K,Authorization:'Bearer '+sess.access_token}});
 const pr=await fetch(SB+'/rest/v1/profiles?select=id',{headers:{apikey:K,Authorization:'Bearer '+sess.access_token}});
 const atb=await at.text();const prb=await pr.text();ok10=rt.status>=400;
 r10=`refresh_token เดิม → HTTP ${rt.status}; /auth/v1/user ด้วย access token เดิม → HTTP ${at.status} ${atb.slice(0,90)}; REST profiles ด้วย access token เดิม → HTTP ${pr.status} ${prb.slice(0,90)}`;}
rec('UC02-10',ok10?'Pass':'Fail','หลัง logout refresh token เดิมต้องใช้ไม่ได้ (บันทึกพฤติกรรม access token)',r10);
await ctx.close();
// UC02-15 fake callback code
({ctx,page,errs}=await open(1280,800,URL+'?code=00000000-fake-code-0000&state=x'));await page.waitForTimeout(2000);b=await bar(page);const u15=page.url();const txt15=await page.evaluate(()=>document.body.innerText);
rec('UC02-15',!b.logout&&!/code=/.test(u15)&&!/AuthApiError|flow_state|invalid.*grant|PKCE/i.test(txt15)?'Pass':'Fail','callback ด้วย code ปลอม: ไม่ล็อกอิน URL ถูกล้าง ไม่มี error ดิบบนจอ',`logout=${b.logout}; url=${u15}; authMsg="${(await page.evaluate(()=>document.getElementById('auth-msg')?.innerText||'')).trim()}"`);
await ctx.close();
({ctx,page,errs}=await open(1280,800,URL+'#access_token=fake.jwt.x&refresh_token=abc&type=bearer'));await page.waitForTimeout(2000);b=await bar(page);const u15b=page.url();
rec('UC02-15b',!b.logout&&!/access_token|refresh_token/.test(u15b)?'Pass':'Fail','hash token ปลอม: ไม่ล็อกอิน และ token ถูกลบออกจาก URL',`logout=${b.logout}; url=${u15b}`);
await ctx.close();
// UC02-19 double click login / logout
({ctx,page,errs}=await open());await page.fill('#auth-email',A.e);await page.fill('#auth-password',A.p);await page.click('#btn-login',{clickCount:2}).catch(()=>{});await page.click('#btn-login').catch(()=>{});
await page.waitForSelector('#btn-logout',{timeout:15000});await page.waitForTimeout(1000);const bl=await bar(page);
await page.click('#btn-logout');await page.click('#btn-logout').catch(()=>{});await page.waitForSelector('#auth-form',{timeout:15000});await page.waitForTimeout(1000);const bo=await bar(page);
rec('UC02-19',bl.logout&&!bo.logout&&errs.filter(e=>!/ERR_ABORTED|CSPVIOLATION/.test(e)).length===0?'Pass':'Fail','กดล็อกอิน/ออกซ้ำเร็วๆ ไม่ error สถานะถูก',`afterLogin logout=${bl.logout}; afterLogout logout=${bo.logout}; errs=${JSON.stringify(errs)}`);
await ctx.close();
// UC02-AB isolation + UC02-18 special name (B updates own display_name via REST, then restore)
async function tok(u){const r=await fetch(SB+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({email:u.e,password:u.p})});return r.json();}
const ta=await tok(A),tb=await tok(B);
const pa=await (await fetch(SB+'/rest/v1/profiles?select=id,email',{headers:{apikey:K,Authorization:'Bearer '+ta.access_token}})).json();
const pab=await (await fetch(SB+`/rest/v1/profiles?id=eq.${tb.user.id}&select=id`,{headers:{apikey:K,Authorization:'Bearer '+ta.access_token}})).json();
const upd=await fetch(SB+`/rest/v1/profiles?id=eq.${tb.user.id}`,{method:'PATCH',headers:{apikey:K,Authorization:'Bearer '+ta.access_token,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({display_name:'hacked'})});const updb=await upd.text();
const pan=await fetch(SB+'/rest/v1/profiles?select=id',{headers:{apikey:K}});const panb=await pan.text();
rec('UC02-AB',pa.length===1&&pa[0].id===ta.user.id&&pab.length===0&&updb.trim()==='[]'&&pan.status>=400?'Pass':'Fail','แยกผู้ใช้ (AC13): A เห็นเฉพาะ profile ตัวเอง อ่าน/แก้ของ B ไม่ได้; anon อ่าน profiles ไม่ได้',`A sees ${JSON.stringify(pa.map(x=>x.email))}; A read B → ${JSON.stringify(pab)}; A PATCH B → HTTP ${upd.status} ${updb}; anon → HTTP ${pan.status} ${panb.slice(0,80)}`);
const weird='<b>Mock</b> & "ทดสอบ" ชื่อยาวมากมากมากมากมากมากมากมากมากมากมากมากมากมากมากมากมากมาก B';
const set=n=>fetch(SB+`/rest/v1/profiles?id=eq.${tb.user.id}`,{method:'PATCH',headers:{apikey:K,Authorization:'Bearer '+tb.access_token,'Content-Type':'application/json'},body:JSON.stringify({display_name:n})});
await set(weird);
({ctx,page,errs}=await open(360,740));await login(page,B);await page.waitForTimeout(800);
const r18=await page.evaluate(()=>({html:document.getElementById('auth-bar').innerHTML.includes('<b>Mock</b>'),text:document.getElementById('auth-bar').innerText.replace(/\s+/g,' ').slice(0,160),ox:document.documentElement.scrollWidth>document.documentElement.clientWidth}));
await page.screenshot({path:EV+'UC02-18_20_special_name_360.png',fullPage:false});
rec('UC02-18',!r18.html&&!r18.ox?'Pass':'Fail','ชื่อมี <b>&" และยาว: escape ไม่ render เป็น HTML ไม่ล้นที่ 360px',JSON.stringify(r18),'UC02-18_20_special_name_360.png');
// UC02-20 360 logged in cart + logout
await page.click('.menu-card[data-id="10"]');await page.click('.menu-card[data-id="8"]');s=await sum(page);const ox1=await overflowX(page);
await page.click('#btn-logout');await page.waitForSelector('#auth-form',{timeout:15000});const ox2=await overflowX(page);
rec('UC02-20',s.total.includes('1,251.00')&&!ox1&&!ox2?'Pass':'Fail','360px: ล็อกอิน/สั่ง/ออก ไม่ล้นแนวนอน ยอดถูก',`${JSON.stringify(s)}; overflowX login=${ox1} logout=${ox2}`);
await ctx.close();await set('Mock User B');
const chk=await (await fetch(SB+`/rest/v1/profiles?select=display_name`,{headers:{apikey:K,Authorization:'Bearer '+tb.access_token}})).json();
console.log('restore B name',JSON.stringify(chk));
// UC02-21 console summary
const nonNoise=allConsole.filter(e=>!/ERR_ABORTED/.test(e)&&!/status of 400/.test(e));
const csp=allConsole.filter(e=>/CSPVIOLATION|Content Security Policy/i.test(e));
rec('UC02-21',csp.length===0?'Pass':'Fail','ไม่มี CSP violation ทุก flow; console error อื่นบันทึกไว้',`CSP=${csp.length}; console error ทั้งหมด=${allConsole.length}: ${JSON.stringify(allConsole).slice(0,700)}`);
await browser.close();
fs.writeFileSync('results_uc02_run1.json',JSON.stringify({results,allConsole},null,1));
