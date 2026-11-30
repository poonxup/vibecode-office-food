// UC02 Run 2 (203) — v1.2.0: UC02-01, UC02-02 (Google to Sign-in page), UC02-03/04/08 re-check, UC02-21 CSP
import { chromium } from 'playwright-core';
import fs from 'fs';
const env=Object.fromEntries(fs.readFileSync('.env.test','utf8').trim().split('\n').map(l=>l.split(/=(.*)/s).slice(0,2)));
const URL='https://vibecode-office-food.vercel.app/';
const EV='evidence_uc02_r2/';const results=[];const rec=(tc,status,expected,actual,ev='')=>{results.push({tc,status,expected,actual,ev});console.log(tc,status,'|',actual)};
const A={e:env.UC02_USER_A_EMAIL,p:env.UC02_USER_A_PASSWORD};
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const allConsole=[];
async function open(w=1280,h=800){const ctx=await browser.newContext({viewport:{width:w,height:h}});const page=await ctx.newPage();
 page.on('console',m=>{if(m.type()==='error')allConsole.push(m.text())});page.on('pageerror',e=>allConsole.push('pageerror: '+e.message));
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSPVIOLATION '+e.violatedDirective+' '+e.blockedURI)));
 await page.goto(URL,{waitUntil:'networkidle'});await page.waitForSelector('.menu-card',{timeout:15000});return {ctx,page};}
const bar=p=>p.evaluate(()=>{const g=document.getElementById('btn-google');return {text:document.getElementById('auth-bar').innerText.replace(/\s+/g,' ').trim(),logout:!!document.getElementById('btn-logout'),form:!!document.getElementById('auth-form'),google:g?.innerText.trim()||null,googleDisabled:g?g.disabled:null,history:!!document.getElementById('btn-history'),footer:document.getElementById('app-version').innerText.trim()}});
const sbKeys=p=>p.evaluate(()=>{const o=[];for(const s of [localStorage,sessionStorage])for(let i=0;i<s.length;i++){const k=s.key(i);if(k.startsWith('sb-'))o.push(k)}return o});

// UC02-01
let {ctx,page}=await open();let b=await bar(page);
await page.screenshot({path:EV+'UC02-01_logged_out_google_enabled.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-01',b.google==='เข้าสู่ระบบด้วย Google'&&b.googleDisabled===false&&!b.logout?'Pass':'Fail','ยังไม่ล็อกอิน: ปุ่ม "เข้าสู่ระบบด้วย Google" ใช้งานได้ ไม่มีชื่อผู้ใช้/ปุ่มออก',`google="${b.google}" disabled=${b.googleDisabled}, logout=${b.logout}, form=${b.form}, footer="${b.footer}"`,'UC02-01_logged_out_google_enabled.png');
// UC02-02a: Google button -> Supabase authorize -> accounts.google.com
const nav=[];page.on('request',r=>{const u=r.url();if(r.isNavigationRequest()&&!u.startsWith(URL))nav.push(u)});
const verifierBefore=await sbKeys(page);
await Promise.all([page.waitForURL(/accounts\.google\.com/,{timeout:30000}),page.click('#btn-google')]);
await page.waitForLoadState('domcontentloaded');await page.waitForTimeout(2500);
const gUrl=page.url();const gTitle=await page.title();const gText=(await page.evaluate(()=>document.body.innerText)).slice(0,300).replace(/\s+/g,' ');
await page.screenshot({path:EV+'UC02-02_google_signin_page.png'});
const authz=nav.find(u=>u.includes('/auth/v1/authorize'));const gauth=nav.find(u=>/accounts\.google\.com/.test(u));
const qa=authz?Object.fromEntries(new globalThis.URL(authz).searchParams):{};const qg=gauth?Object.fromEntries(new globalThis.URL(gauth).searchParams):{};
const mask=s=>s?String(s).slice(0,8)+'…':s;
const info={authorize:{provider:qa.provider,redirect_to:qa.redirect_to,code_challenge:mask(qa.code_challenge),code_challenge_method:qa.code_challenge_method},google:{host:gauth&&new globalThis.URL(gauth).host,redirect_uri:qg.redirect_uri,response_type:qg.response_type,scope:qg.scope,state:mask(qg.state),client_id:mask(qg.client_id)},final:{url_host:new globalThis.URL(gUrl).host,path:new globalThis.URL(gUrl).pathname,title:gTitle,text:gText}};
fs.writeFileSync(EV+'UC02-02_requests.json',JSON.stringify(info,null,1));
const ok02=qa.provider==='google'&&/^s256$/i.test(qa.code_challenge_method||'')&&(qa.code_challenge||'').length>=43&&qa.redirect_to?.replace(/\/$/,'')==='https://vibecode-office-food.vercel.app'&&qg.redirect_uri==='https://yhcjsgbffgabsmsybnle.supabase.co/auth/v1/callback'&&!!qg.state&&/accounts\.google\.com/.test(gUrl);
rec('UC02-02a',ok02?'Pass':'Fail','กด Google → /auth/v1/authorize?provider=google มี code_challenge (S256) + redirect_to = Production → 302 ไป accounts.google.com มี state และ redirect_uri = Supabase callback → แสดงหน้า Google Sign in',JSON.stringify(info),'UC02-02_google_signin_page.png, UC02-02_requests.json');
rec('UC02-02b','Blocked-needs-human','ล็อกอินด้วยบัญชี Google จริงผ่าน consent → callback ?code → แลก session (PKCE verifier) → แสดงชื่อ/อีเมล → logout','หยุดที่หน้า Google Sign in (accounts.google.com) — ต้องใช้บัญชี Google จริงของคน (เจ้าของ) จึงไปต่อไม่ได้; ไม่นับเป็น Fail','UC02-02_google_signin_page.png');
await ctx.close();

// UC02-03/04/08 email login A
({ctx,page}=await open());
await page.fill('#auth-email',A.e);await page.fill('#auth-password',A.p);await page.click('#btn-login');await page.waitForSelector('#btn-logout',{timeout:15000});await page.waitForTimeout(800);
b=await bar(page);const url1=page.url();
await page.screenshot({path:EV+'UC02-03_logged_in_A.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-03',b.logout&&b.text.includes(A.e)&&b.text.includes('Mock User A')?'Pass':'Fail','ล็อกอิน A (Email+Password): แสดงชื่อ/อีเมล A + ปุ่มออกจากระบบ (+ปุ่มประวัติ)',`bar="${b.text}", history=${b.history}`,'UC02-03_logged_in_A.png');
rec('UC02-04',!/token|code=|access|refresh/i.test(url1)?'Pass':'Fail','ไม่มี token/code ค้างใน URL',`url=${url1}`);
await page.click('#btn-logout');await page.waitForSelector('#auth-form',{timeout:15000});await page.waitForTimeout(800);b=await bar(page);const keys=await sbKeys(page);
await page.reload({waitUntil:'networkidle'});await page.waitForSelector('.menu-card');await page.waitForTimeout(800);const b2=await bar(page);
await page.screenshot({path:EV+'UC02-08_after_logout.png',clip:{x:0,y:0,width:1280,height:500}});
rec('UC02-08',!b.logout&&b.form&&keys.length===0&&!b2.logout?'Pass':'Fail','กดออกจากระบบ: กลับเป็นไม่ล็อกอิน storage ไม่มี sb- session, refresh แล้วยังไม่ล็อกอิน',`logout=${b.logout}, form=${b.form}, sbKeys=${JSON.stringify(keys)}, afterReload logout=${b2.logout}`,'UC02-08_after_logout.png');
await ctx.close();
const csp=allConsole.filter(e=>/CSPVIOLATION|Content Security Policy/i.test(e));
rec('UC02-21',csp.length===0?'Pass':'Fail','ไม่มี CSP violation ในหน้าเว็บของเรา (รวม flow Google ก่อนออกจากโดเมน)',`CSP=${csp.length}; console errors=${allConsole.length}: ${JSON.stringify(allConsole).slice(0,500)}`);
await browser.close();
fs.writeFileSync('results_uc02_run2.json',JSON.stringify({results,allConsole},null,1));
