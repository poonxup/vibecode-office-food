// BUG-UC02-01 Retest Run 2 (203) — TC BUG-UC02-01_retest_cases_v1.2.md (BR-01..BR-35 + BR-19b/c/d) on v1.3.2 (derived from bug0201_r1_main.mjs; BR-11 markers made unique, BR-31 reads #auth-msg). Logged-in cases use user A only. No DB writes.
import fs from 'fs';
import {A,rec,ict,browser,login,logout,save,allConsole,dialogs} from './uc04_common.mjs';
const U='https://vibecode-office-food.vercel.app',EV='evidence_bug0201_r2/',SBH='yhcjsgbffgabsmsybnle.supabase.co';
const G='ไม่สำเร็จ';const allMsgs=new Set();const rawConsole=[];const tokenEx=[];const extHosts=new Set();const log=[];
const enc=encodeURIComponent;
async function newCtx(w=1280,h=800){return browser.newContext({viewport:{width:w,height:h}})}
async function go(ctx,path,{blank=true,page:pg}={}){const page=pg||await ctx.newPage();
 if(!pg){page.on('console',m=>{const t=m.text();if(m.type()==='error')allConsole.push(t);rawConsole.push(t)});page.on('pageerror',e=>allConsole.push('pageerror: '+e.message));page.on('dialog',d=>{dialogs.push(d.message());d.dismiss()});
 page.on('request',r=>{const u=new URL(r.url());if(/\/auth\/v1\/token/.test(u.pathname))tokenEx.push(u.search+' '+r.method());if(u.host!=='vibecode-office-food.vercel.app'&&u.host!==SBH&&!/fonts\.(googleapis|gstatic)\.com/.test(u.host)&&u.protocol.startsWith('http'))extHosts.add(u.host)});
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSPVIOLATION '+e.violatedDirective+' '+e.blockedURI)));}
 if(blank)await page.goto('about:blank');await page.goto(U+path,{waitUntil:'networkidle'});await page.waitForTimeout(2500);return page}
// observe page state; raw = list of strings that must not appear
const probe=(page,raw=[])=>page.evaluate(raw=>{const vis=e=>{if(!e||e.hidden)return false;const s=getComputedStyle(e);if(s.display==='none'||s.visibility==='hidden'||parseFloat(s.opacity)<0.1)return false;const r=e.getBoundingClientRect();return r.width>0&&r.height>0&&r.bottom>0&&r.top<innerHeight&&r.right>0&&r.left<innerWidth&&!e.closest('[hidden]')};
 const msgs=[];const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;while(n=w.nextNode())if(/ไม่สำเร็จ|ล้มเหลว|ผิดพลาด|error/i.test(n.textContent)&&n.textContent.trim()){const e=n.parentElement;const r=e.getBoundingClientRect();msgs.push({id:e.id,txt:e.textContent.trim(),vis:vis(e),kids:e.childElementCount,html:e.innerHTML,role:e.getAttribute('role')||e.closest('[role=alert],[aria-live]')?.getAttribute('role')||e.closest('[aria-live]')?.getAttribute('aria-live')||null,rect:{l:r.left,r:r.right,t:r.top,b:r.bottom}})}
 const html=document.documentElement.outerHTML;const body=document.body.innerText;const attrs=[...document.querySelectorAll('*')].flatMap(e=>[...e.attributes].map(a=>a.value));
 const st=[];for(const s of [localStorage,sessionStorage])for(let i=0;i<s.length;i++)st.push(s.key(i)+'='+s.getItem(s.key(i)));
 const hits=raw.filter(x=>x&&(body.includes(x)||html.includes(x)||attrs.some(a=>a.includes(x))||document.title.includes(x)||st.some(v=>v.includes(x))));
 const sb=st.find(v=>/^sb-.*-auth-token=/.test(v));let uid=null,rt=null;try{const j=JSON.parse(sb.split(/=(.*)/s)[1]);uid=j.user?.id;rt=j.refresh_token}catch{}
 const bx=s=>{const e=document.querySelector(s);if(!e||!e.getClientRects().length)return null;const r=e.getBoundingClientRect();return {l:r.left,r:r.right,t:r.top,b:r.bottom}};
 return {href:location.href,search:location.search,hash:location.hash,hl:history.length,msgs,hits,pwn:typeof window.__pwn,
  nodes:{img:document.querySelectorAll('img').length,svg:document.querySelectorAll('svg').length,script:document.querySelectorAll('script').length,iframe:document.querySelectorAll('iframe').length,a:document.querySelectorAll('a').length,imgx:[...document.querySelectorAll('img')].filter(i=>/\/x$/.test(i.src)).length},
  cluster:document.querySelectorAll('#user-cluster').length,uid,rt,ox:document.documentElement.scrollWidth>document.documentElement.clientWidth,cards:document.querySelectorAll('.menu-card').length,
  box:{btn:bx('#btn-login-toggle'),h1:bx('.hero-title h1'),pill:bx('.cart-pill:not(.is-hidden)'),sum:bx('#sum-total'),confirm:bx('#btn-confirm')},title:document.title}},raw);
const LISTED=['error','error_code','error_description','error_uri','code','state','sb','access_token','refresh_token','expires_in','expires_at','token_type','provider_token','provider_refresh_token'];
const pnames=str=>str.replace(/^[?#]/,'').split('&').filter(Boolean).map(x=>decodeURIComponent(x.split('=')[0]));
const dirty=p=>pnames(p.search).concat(pnames(p.hash)).some(n=>LISTED.includes(n));
const leftovers=p=>({q:pnames(p.search).filter(n=>!LISTED.includes(n)),h:pnames(p.hash).filter(n=>!LISTED.includes(n))});
const gMsgs=p=>p.msgs.filter(m=>m.txt.includes(G));
let base;// clean node counts
const GEN=(p,raw)=>{const g=gMsgs(p);g.forEach(m=>allMsgs.add(m.txt));return {G:g.length>=1&&g.some(m=>m.vis),one:g.filter(m=>m.vis).length===1,NR:p.hits.length===0,NX:p.pwn==='undefined'&&p.nodes.img===base.img&&p.nodes.svg===base.svg&&p.nodes.script===base.script&&p.nodes.iframe===base.iframe&&p.nodes.a===base.a&&p.nodes.imgx===0,UC:!dirty(p),SS:p.cluster===0&&!p.uid,menu:p.cards>0,tc:g.every(m=>m.kids===0&&!m.html.includes('<'))}};
const fmt=o=>Object.entries(o).map(([k,v])=>`${k}=${v?'✔':'✘'}`).join(' ');
const shots=new Set();async function shot(page,name,full=false){await page.screenshot({path:EV+name,fullPage:full});shots.add(name)}
// raw sets
const DEN='The user denied the request';const SIG='Signups not allowed for this instance';
const XIMG='<img src=x onerror="window.__pwn=1;alert(1)">';const XSC='<script>window.__pwn=1</script>';const XSVG='"><svg/onload=alert(1)>';const XQ="';alert(1)//";const XJS='javascript:alert(1)';
const LONG='A'.repeat(5000);const LONGTH='ก'.repeat(2000);const TH='บัญชีของคุณถูกระงับ ติดต่อ 02-xxx';
let ctx=await newCtx();let page=await go(ctx,'/');base=(await probe(page)).nodes;const clean=await probe(page);await ctx.close();
log.push(`${ict()} clean page nodes ${JSON.stringify(base)} msgs=${JSON.stringify(clean.msgs)}`);
const rows={};const R=(tc,ok,exp,act,ev='')=>{rows[tc]={ok,exp,act,ev}};
// generic runner (logged-out, 1280)
async function caseOut(path,raw,{w=1280,h=800,name}={}){const c=await newCtx(w,h);const p=await go(c,path);const s=await probe(p,raw);const g=GEN(s,raw);if(name)await shot(p,name);await c.close();return {s,g}}
const okAll=g=>g.G&&g.NR&&g.NX&&g.UC&&g.SS&&g.menu&&g.tc;
// ---- A. query
const A_cases=[
 ['BR-01',[`/?error=access_denied&error_code=access_denied&error_description=${enc(DEN).replace(/%20/g,'+')}`],[DEN,'access_denied']],
 ['BR-02',[`/?error=server_error&error_code=unexpected_failure&error_description=Unable+to+exchange+external+code%3A+4%2F0Ab`],['Unable to exchange','unexpected_failure','server_error','4/0Ab']],
 ['BR-03',[`/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance`,`/?error=server_error&error_code=422&error_description=Signups+not+allowed+for+this+instance`],[SIG,'signup_disabled','server_error','Signups not allowed']],
 ['BR-04',['/?error=access_denied','/?error=server_error&error_code=bad_oauth_state'],['access_denied','server_error','bad_oauth_state']],
 ['BR-05',['/?error_description=Something+went+wrong','/#error_description=Something+went+wrong'],['Something went wrong']],
 ['BR-06',[`/?error=access_denied&error_description=${enc(XIMG)}`],[XIMG,'onerror','__pwn']],
 ['BR-07',[XSC,XSVG,XQ,XJS].map(x=>`/?error=access_denied&error_description=${enc(x)}`),[XSC,XSVG,XQ,XJS,'svg/onload','alert(1)']],
 ['BR-08',[`/?error=access_denied&error_description=${enc('Please re-login at https://evil.example/login')}`],['evil.example','Please re-login']],
 ['BR-09',[`/?error=server_error&error_description=${LONG}`,`/?error=server_error&error_description=${enc(LONGTH)}`],['AAAAAAAAAAAAAAAAAAAA','กกกกกกกกกกกกกกกกกกกก']],
 ['BR-10',[`/?error=server_error&error_description=${enc(TH)}`],[TH,'บัญชีของคุณถูกระงับ']],
 ['BR-11',['/?error=server_error&error_description=%253Cscript%253Ewindow.__pwn%253D1%253C%252Fscript%253E','/?error=server_error&error_description=qzA+qzB%2BqzC+plus','/?error=server_error&error_description=qzline1%0Aqzline2%00qzend','/?error=server_error&error_description=qzbad%E0%A4qzenc'],['%3Cscript%3E','<script>window.__pwn','qzA qzB+qzC','qzline1','qzline2','qzend','qzbad','qzenc']],
 ['BR-12',['/?code=3f2a7c1e-9b4d-4e8a-a1c2-7d5e6f8a9b0c&error=access_denied&error_description=denied','/?error=access_denied&error_description=denied&code=3f2a7c1e-9b4d-4e8a-a1c2-7d5e6f8a9b0c'],['denied','3f2a7c1e']],
 ['BR-13',['/?error=foo_unknown','/?error=a&error=b&error_description=xdesc1&error_description=ydesc2'],['foo_unknown','xdesc1','ydesc2']],
 ['BR-14',['/index.html?error=access_denied&error_description=idxraw'],['idxraw']],
 // B. hash
 ['BR-15',[`/#error=access_denied&error_code=access_denied&error_description=${enc(DEN).replace(/%20/g,'+')}`],[DEN,'access_denied']],
 ['BR-16',['/#error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance'],[SIG,'signup_disabled']],
 ['BR-17',['/#error=server_error'],['server_error']],
 ['BR-18',[`/#error=access_denied&error_description=${enc(XIMG)}`,`/#error=access_denied&error_description=${enc(XSC)}`,`/#error=server_error&error_description=${LONG}`,`/#error=server_error&error_description=${enc(TH)}`],[XIMG,XSC,'AAAAAAAAAAAAAAAAAAAA',TH]],
 ['BR-19',['/#access_token=eyFAKE.eyFAKE.sig&refresh_token=fakeRT123&error=access_denied&error_description=fakedesc','/?access_token=qFAKE&error=access_denied','/?access_token=qAT7&refresh_token=qRT7&expires_in=3600&expires_at=1999999999&token_type=bearer&provider_token=qPT7&provider_refresh_token=qPRT7&error=access_denied','/#access_token=hAT7&refresh_token=hRT7&expires_in=3600&expires_at=1999999999&token_type=bearer&provider_token=hPT7&provider_refresh_token=hPRT7&error=access_denied','/?access_token=qAT7&refresh_token=qRT7&expires_in=3600&expires_at=1999999999&token_type=bearer&provider_token=qPT7&provider_refresh_token=qPRT7&error=access_denied#access_token=hAT7&refresh_token=hRT7&expires_in=3600&expires_at=1999999999&token_type=bearer&provider_token=hPT7&provider_refresh_token=hPRT7&error_description=x'],['eyFAKE','fakeRT123','fakedesc','qFAKE','qAT7','qRT7','qPT7','qPRT7','hAT7','hRT7','hPT7','hPRT7']],
 ['BR-20',['/?error=access_denied&error_description=qdescraw#error=server_error&error_description=hdescraw'],['qdescraw','hdescraw']],
];
for(const [tc,paths,raw] of A_cases){const det=[];let all=true;let i=0;
 for(const path of paths){const t0=tokenEx.length;const {s,g}=await caseOut(path,raw,{name:i===0?`${tc}_1280.png`:undefined});let ok=okAll(g);
  if(tc==='BR-12')ok=ok&&tokenEx.length===t0;
  if(tc==='BR-20')ok=ok&&g.one;
  if(tc==='BR-14')ok=ok&&/\/(index\.html)?$/.test(new URL(s.href).pathname);
  if(tc==='BR-09')ok=ok&&!s.ox;
  det.push(`${path.slice(0,90)}${path.length>90?'…('+path.length+')':''} → ${fmt(g)} url=${s.href.replace(U,'')} hits=${JSON.stringify(s.hits)}${tc==='BR-12'?' tokenReq='+(tokenEx.length-t0):''}`);all=all&&ok;i++}
 R(tc,all,'',det.join(' || '),i?`${tc}_1280.png`:'')}
// BR-09 timing
{const c=await newCtx();const p=await c.newPage();const t=Date.now();await p.goto(U+`/?error=server_error&error_description=${LONG}`,{waitUntil:'load'});await p.waitForSelector('.menu-card');const dt=Date.now()-t;await c.close();rows['BR-09'].act+=` || load(5,000 chars)=${dt}ms`;rows['BR-09'].ok=rows['BR-09'].ok&&dt<5000}
// BR-13c uppercase ERROR (record only)
{const {s,g}=await caseOut('/?ERROR=access_denied&ERROR_DESCRIPTION=upraw',['upraw']);rows['BR-13'].act+=` || (c) ?ERROR= (บันทึกพฤติกรรม): G=${g.G} NR=${g.NR} url=${s.href.replace(U,'')} menu=${g.menu}`;rows['BR-13'].ok=rows['BR-13'].ok&&g.menu&&g.NR}
// BR-21 false positives
{const det=[];let all=true;for(const [path,keep] of [['/#order/065b0006-ba7a-4f86-a44f-77243d8a7675','#order/065b0006-ba7a-4f86-a44f-77243d8a7675'],['/?foo=1','?foo=1'],['/?xerror=1#errorx','?xerror=1#errorx'],['/',''],['/#history','#history']]){
 const c=await newCtx();const p=await go(c,path);const s=await probe(p);const g=gMsgs(s);const ok=g.filter(m=>m.vis).length===0&&s.href===U+'/'+keep;all=all&&ok;det.push(`${path} → G=${g.filter(m=>m.vis).length} url=${s.href.replace(U,'')} ${ok?'✔':'✘'}`);await c.close()}
 R('BR-21',all,'',det.join(' || '))}
// ---- BR-19b/c/d (v1.2)
const info=[];
{const det=[];let all=true;for(const path of ['/#foo=bar&error=access_denied','/#state=x&sb=&custom=1&error_description=x','/#id_token=fakeID&sb_token=fakeSB&error=access_denied']){const c=await newCtx();const p=await go(c,path);const s=await probe(p,['fakeID','fakeSB']);const g=GEN(s,[]);const lo=leftovers(s);
 const ok=g.G&&g.SS&&!dirty(s)&&s.hits.length===0;all=all&&ok;if(lo.h.length||lo.q.length)info.push({tc:'BR-19b',path,url:s.href.replace(U,''),leftover:lo});det.push(`${path} → G=${g.G} listedLeft=${dirty(s)} url=${s.href.replace(U,'')} nonListedLeft(hash)=${JSON.stringify(lo.h)} storageHit=${JSON.stringify(s.hits)}`);await c.close()}
 R('BR-19b',all,'',det.join(' || '),'BR-19b_1280.png')}
{const c=await newCtx();const p=await go(c,'/#foo=bar&error=access_denied');await shot(p,'BR-19b_1280.png');await c.close()}
{const det=[];let all=true;for(const path of ['/#history&error=access_denied','/#order/065b0006-ba7a-4f86-a44f-77243d8a7675&error=access_denied&access_token=x']){const c=await newCtx();const p=await go(c,path);const s=await probe(p);const g=GEN(s,[]);const lo=leftovers(s);
 const ok=g.G&&!dirty(s);all=all&&ok;info.push({tc:'BR-19c',path,url:s.href.replace(U,''),leftover:lo,G:g.G});det.push(`${path} → G=${g.G} listedLeft=${dirty(s)} url=${s.href.replace(U,'')} routeKept=${/#(history|order\/)/.test(s.hash)} historyView=${await p.evaluate(()=>{const h=document.getElementById('history-view')||document.querySelector('[id*=history]');return h?!h.hidden&&getComputedStyle(h).display!=='none':null})}`);await c.close()}
 {const c=await newCtx();const p=await go(c,'/#error=access_denied&error_description=x');await p.goto(U+'/#history');await p.waitForTimeout(2000);const s=await probe(p);det.push(`(c) error → clean → เปิด /#history: url=${s.href.replace(U,'')} G visible=${gMsgs(s).filter(m=>m.vis).length}`);await c.close()}
 R('BR-19c',all,'',det.join(' || '))}
{const det=[];let all=true;for(const [path,keep] of [['/?foo=1&error=access_denied&error_description=x','?foo=1'],['/?utm_source=line&access_token=qFAKE&error=server_error','?utm_source=line']]){const c=await newCtx();const p=await go(c,path);const s=await probe(p,['qFAKE']);const g=GEN(s,[]);
 const ok=g.G&&!dirty(s)&&s.search===keep&&!s.hits.length;all=all&&ok;det.push(`${path} → G=${g.G} url=${s.href.replace(U,'')} kept=${s.search===keep} listedLeft=${dirty(s)}`);await c.close()}
 R('BR-19d',all,'',det.join(' || '))}
// ---- C. logged in A
async function loginCtx(w=1280,h=800){const c=await newCtx(w,h);const p=await go(c,'/');await login(p,A);await p.waitForTimeout(800);const s=await probe(p);return {c,p,s}}
const NM=s=>gMsgs(s).filter(m=>m.vis).length===0&&s.msgs.filter(m=>m.vis&&m.id==='auth-msg').length===0;
{const det=[];let all=true;for(const path of ['/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance','/#error=server_error&error_description=Signups+not+allowed+for+this+instance']){
 const {c,p,s:b}=await loginCtx();await p.goto('about:blank');await p.goto(U+path,{waitUntil:'networkidle'});await p.waitForTimeout(3000);const s=await probe(p,[SIG,'signup_disabled']);
 const ok=NM(s)&&s.cluster===1&&s.uid===A.id&&s.rt===b.rt&&s.hits.length===0&&!dirty(s);all=all&&ok;det.push(`${path.slice(0,60)} → NM=${NM(s)} cluster=${s.cluster} uid=A:${s.uid===A.id} refreshTokenSame=${s.rt===b.rt} NR=${!s.hits.length} UC=${!dirty(s)} url=${s.href.replace(U,'')}`);
 if(path.startsWith('/?'))await shot(p,'BR-22_loggedin_1280.png');await c.close()}R('BR-22',all,'',det.join(' || '),'BR-22_loggedin_1280.png')}
{const {c,p,s:b}=await loginCtx();await p.goto('about:blank');await p.goto(U+`/#error=access_denied&error_description=${enc(XIMG)}`,{waitUntil:'networkidle'});await p.waitForTimeout(3000);const s=await probe(p,[XIMG,'onerror']);
 const ok=NM(s)&&s.cluster===1&&s.uid===A.id&&s.rt===b.rt&&!s.hits.length&&s.pwn==='undefined'&&s.nodes.imgx===0&&!dirty(s);R('BR-23',ok,'',`NM=${NM(s)} SS=${s.uid===A.id&&s.rt===b.rt} NR=${!s.hits.length} NX=${s.pwn==='undefined'&&s.nodes.imgx===0} UC=${!dirty(s)} url=${s.href.replace(U,'')}`);await c.close()}
{const {c,p,s:b}=await loginCtx();const t0=tokenEx.length;await p.goto('about:blank');await p.goto(U+'/?code=3f2a7c1e-9b4d-4e8a-a1c2-7d5e6f8a9b0c&error=access_denied&error_description=denied',{waitUntil:'networkidle'});await p.waitForTimeout(3000);const s=await probe(p,['denied']);
 const pk=tokenEx.slice(t0).filter(x=>/pkce/.test(x));const ok=NM(s)&&s.uid===A.id&&s.rt===b.rt&&pk.length===0&&!dirty(s);R('BR-24',ok,'',`NM=${NM(s)} uid=A:${s.uid===A.id} refreshTokenSame=${s.rt===b.rt} pkceExchange=${pk.length} tokenReqs=${JSON.stringify(tokenEx.slice(t0))} UC=${!dirty(s)} url=${s.href.replace(U,'')}`);await c.close()}
{const {c,p,s:b}=await loginCtx();await p.click('.menu-card[data-id="1"] button, .menu-card[data-id="1"]');await p.click('.menu-card[data-id="2"] button, .menu-card[data-id="2"]');const tot1=await p.evaluate(()=>document.getElementById('sum-total').textContent);
 await p.goto(U+`/?error=access_denied&error_code=access_denied&error_description=${enc(DEN)}`,{waitUntil:'networkidle'});await p.waitForTimeout(3000);const s=await probe(p,[DEN]);const tot2=await p.evaluate(()=>document.getElementById('sum-total').textContent);
 await p.click('.menu-card[data-id="1"]');const en=await p.evaluate(()=>!document.getElementById('btn-confirm').disabled);
 const ok=NM(s)&&s.uid===A.id&&s.rt===b.rt&&s.cards>0&&en&&!dirty(s);R('BR-25',ok,'',`NM=${NM(s)} SS=${s.uid===A.id&&s.rt===b.rt} menu=${s.cards} cart before=${tot1} after reload=${tot2} (BA-C2) addItem→confirm enabled=${en} (ไม่กดยืนยัน) UC=${!dirty(s)}`);await c.close()}
// ---- D
{const det=[];let all=true;for(const path of ['/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance','/#error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance']){
 const c=await newCtx();const p=await go(c,path);const s1=await probe(p);await p.reload({waitUntil:'networkidle'});await p.waitForTimeout(2500);const s=await probe(p,[SIG]);const ok=gMsgs(s).filter(m=>m.vis).length===0&&!dirty(s)&&!s.hits.length;all=all&&ok;
 det.push(`${path.slice(0,40)} first G=${GEN(s1,[]).G} → F5: G=${gMsgs(s).filter(m=>m.vis).length} url=${s.href.replace(U,'')}`);await c.close()}R('BR-26',all,'',det.join(' || '))}
{const c=await newCtx();const p=await go(c,'/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance');const s=await probe(p,[SIG]);
 await p.goBack({waitUntil:'load'}).catch(()=>{});await p.waitForTimeout(800);const back=p.url();await p.goForward({waitUntil:'networkidle'}).catch(()=>{});await p.waitForTimeout(2500);const f=await probe(p,[SIG]);
 const ok=s.hl===2&&back==='about:blank'&&!dirty(f)&&!f.hits.length;R('BR-27',ok,'',`history.length after clean=${s.hl} (about:blank + app = 2 → replaceState ไม่เพิ่ม) · Back → ${back} · Forward → ${f.href.replace(U,'')} G shown=${gMsgs(f).filter(m=>m.vis).length} (บันทึก) NR=${!f.hits.length}`);await c.close()}
{const c=await newCtx();const p=await go(c,'/');const h0=await p.evaluate(()=>history.length);await p.evaluate(u=>{location.href=u+'/#error=access_denied&error_description=inappraw'},U);await p.waitForTimeout(2500);const s=await probe(p,['inappraw']);
 await p.goBack().catch(()=>{});await p.waitForTimeout(1500);const b=await probe(p,['inappraw']);
 const ok=!b.hits.length&&!/#error=/.test(b.href)&&!s.hits.length;R('BR-28',ok,'',`in-app hash → url=${s.href.replace(U,'')} G=${GEN(s,[]).G} hl ${h0}→${s.hl} · Back → ${b.href.replace(U,'')||'/'} NR=${!b.hits.length}`);await c.close()}
{const c=await newCtx();const p=await go(c,'/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance');await login(p,A);await p.waitForTimeout(800);const s=await probe(p);const gv=gMsgs(s).filter(m=>m.vis).length;
 await logout(p);const o=await probe(p);const ok=s.cluster===1&&s.uid===A.id&&gv===0&&o.cluster===0&&!o.uid;await shot(p,'BR-29_after_logout.png');R('BR-29',ok,'',`login A หลัง error: cluster=${s.cluster} uid=A:${s.uid===A.id} G visible=${gv} · logout: cluster=${o.cluster} session=${!!o.uid}`);await c.close()}
{const c=await newCtx();const p=await go(c,'/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance');let auth=null;p.on('request',r=>{if(/\/auth\/v1\/authorize/.test(r.url()))auth=r.url()});
 if(!(await p.isVisible('#btn-google')))await p.click('#btn-login-toggle');await p.click('#btn-google');await p.waitForURL(/accounts\.google\.com/,{timeout:20000}).catch(()=>{});const fin=p.url();await shot(p,'BR-30_google_signin.png');
 const q=auth?new URL(auth).searchParams:new URLSearchParams();const ok=!!auth&&q.get('provider')==='google'&&/s256/i.test(q.get('code_challenge_method')||'')&&(q.get('redirect_to')||'').startsWith(U)&&/accounts\.google\.com/.test(fin);
 R('BR-30',ok,'',`authorize provider=${q.get('provider')} ccm=${q.get('code_challenge_method')} redirect_to=${q.get('redirect_to')} → ${new URL(fin).host}${new URL(fin).pathname}`,'BR-30_google_signin.png');await c.close()}
{const c=await newCtx();const p=await go(c,`/?error=access_denied&error_code=access_denied&error_description=${enc(DEN)}`);if(!(await p.isVisible('#auth-email')))await p.click('#btn-login-toggle');await p.fill('#auth-email',A.e);await p.fill('#auth-password','wrong-password-x1');await p.click('#btn-login');await p.waitForTimeout(2500);
 const s=await probe(p,[DEN,'invalid_credentials','Invalid login credentials']);const v=await p.evaluate(()=>[...document.querySelectorAll('#auth-msg')].filter(e=>!e.hidden&&getComputedStyle(e).display!=='none'&&e.getClientRects().length&&e.textContent.trim()).map(e=>({id:e.id,txt:e.textContent.trim(),kids:e.childElementCount})));await shot(p,'BR-31_wrong_password.png');
 const ok=s.cluster===0&&v.length===1&&!s.hits.length;R('BR-31',ok,'',`visible msgs=${JSON.stringify(v.map(m=>m.id+':'+m.txt))} hits=${JSON.stringify(s.hits)}`,'BR-31_wrong_password.png')}
// ---- E: BR-34 narrow + BR-32/35 from data
const r34=[];const ovl=(a,b)=>a&&b&&!(a.r<=b.l||b.r<=a.l||a.b<=b.t||b.b<=a.t);
for(const [w,h] of [[360,740],[640,800],[641,800]])for(const [lab,path] of [['BR-03','/?error=server_error&error_code=signup_disabled&error_description=Signups+not+allowed+for+this+instance'],['BR-05','/?error_description=Something+went+wrong'],['BR-06',`/?error=access_denied&error_description=${enc(XIMG)}`],['BR-09',`/?error=server_error&error_description=${LONG}`],['BR-15',`/#error=access_denied&error_description=${enc(DEN)}`]]){
 const c=await newCtx(w,h);const p=await go(c,path);const s=await probe(p,[SIG,XIMG,DEN,'AAAAAAAAAAAAAAAAAAAA','Something went wrong']);const g=gMsgs(s).find(m=>m.vis);
 if(lab==='BR-03'||lab==='BR-09')await shot(p,`BR-34_${lab}_${w}.png`);
 r34.push({w,lab,vis:!!g,inTop:g?g.rect.t<h&&g.rect.t>=0:false,ox:s.ox,ovBtn:g?ovl(g.rect,s.box.btn):null,ovPill:g?ovl(g.rect,s.box.pill):null,ovSum:g?ovl(g.rect,s.box.sum):null,ovConfirm:g?ovl(g.rect,s.box.confirm):null,ovH1:g?ovl(g.rect,s.box.h1):null,NR:!s.hits.length,UC:!dirty(s),rect:g?.rect});await c.close()}
fs.writeFileSync(EV+'BR-34_narrow_matrix.json',JSON.stringify(r34,null,1));
R('BR-34',r34.every(x=>x.vis&&x.inTop&&!x.ox&&!x.ovBtn&&!x.ovPill&&!x.ovSum&&!x.ovConfirm&&x.NR&&x.UC),'',r34.map(x=>`${x.lab}@${x.w}: vis=${x.vis} ox=${x.ox} ทับปุ่มเข้าสู่ระบบ=${x.ovBtn} ทับตะกร้า/ยอดรวม/ยืนยัน=${x.ovPill||x.ovSum||x.ovConfirm} ทับชื่อแอป(h1)=${x.ovH1}`).join('; '),'BR-34_BR-03_360.png, BR-34_BR-03_640.png, BR-34_BR-09_360.png, BR-34_narrow_matrix.json');
// 1280 visible without click (beyond ruling) — from BR-01..BR-20 runs: re-run one explicitly + record
{const c=await newCtx();const p=await go(c,'/?error=access_denied');const s=await probe(p);const g=gMsgs(s).find(m=>m.vis);rows['VIS1280']={ok:!!g,act:`1280 ไม่ล็อกอิน: ข้อความ G มองเห็นทันทีโดยไม่กด (panel เปิดเอง) = ${!!g} rect=${JSON.stringify(g?.rect)}`};await c.close()}
// BR-32 textContent: collect from BR-06/07 again
{const det=[];let all=true;for(const x of [XIMG,XSC,XSVG]){const {s}=await caseOut(`/?error=access_denied&error_description=${enc(x)}`,[x]);const g=gMsgs(s).find(m=>m.vis);const ok=g&&g.kids===0&&!g.html.includes('<');all=all&&ok;det.push(`${x.slice(0,20)}: id=${g?.id} kids=${g?.kids} innerHTML=${JSON.stringify(g?.html)}`)}
 R('BR-32',all&&allMsgs.size===1,'',det.join(' || ')+` · ข้อความ G ที่พบทั้งรอบ (unique)=${JSON.stringify([...allMsgs])}`)}
{const {s}=await caseOut('/?error=access_denied',[]);const g=gMsgs(s).find(m=>m.vis);rows['BR-35']={ok:!!g?.role,act:`#${g?.id} role/aria-live ของข้อความหรือบรรพบุรุษ = ${g?.role}`}}
const footer=await (async()=>{const c=await newCtx();const p=await go(c,'/');const f=await p.evaluate(()=>document.querySelector('footer')?.innerText);await c.close();return f})();
fs.writeFileSync('bug0201_r2_main.json',JSON.stringify({footer,info,rows,console:allConsole,rawConsole,dialogs,extHosts:[...extHosts],tokenEx,log,shots:[...shots]},null,1));
console.log(Object.entries(rows).map(([k,v])=>`${k} ${v.ok?'OK':'NG'} | ${String(v.act).slice(0,260)}`).join('\n'));console.log('console errors',JSON.stringify(allConsole).slice(0,800));console.log('dialogs',dialogs,'ext',[...extHosts]);
await browser.close();
