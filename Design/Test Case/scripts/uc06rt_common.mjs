// UC06 Run 1 (203) — shared helpers (from uc05_common). Credentials from .env.test (outside git), never printed or written.
import { chromium } from 'playwright-core';
import fs from 'fs';
export const env=Object.fromEntries(fs.readFileSync('.env.test','utf8').trim().split('\n').map(l=>l.split(/=(.*)/s).slice(0,2)));
export const URL='https://vibecode-office-food.vercel.app/';export const SB='https://yhcjsgbffgabsmsybnle.supabase.co';export const K='sb_publishable_lEGRtI6NGfCNwm1V96lWDw_omtbL7h3';
export const EV='evidence_uc06_rt161/';
export const A={e:env.UC02_USER_A_EMAIL,p:env.UC02_USER_A_PASSWORD,id:'a8d807b4-7b9b-4b44-ad93-dbd2dfc716fd',m0:{mock:true,full_name:'Mock User A'}};
export const B={e:env.UC02_USER_B_EMAIL,p:env.UC02_USER_B_PASSWORD,id:'a75d00df-9adb-4313-aee9-4043e6aee29d',m0:{mock:true,full_name:'Mock User B'}};
export const results=[];export const rec=(tc,status,expected,actual,ev='')=>{results.push({tc,status,expected,actual,ev,at:new Date().toLocaleString('sv-SE',{timeZone:'Asia/Bangkok'})});console.log(tc,status,'|',String(actual).slice(0,400))};
export const ict=()=>new Date().toLocaleString('sv-SE',{timeZone:'Asia/Bangkok'});
export async function token(u,email=u.e){const r=await fetch(SB+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({email,password:u.p})});const j=await r.json();if(!j.access_token)throw new Error('login failed '+r.status);return j.access_token}
export async function getUser(tok){const r=await fetch(SB+'/auth/v1/user',{headers:{apikey:K,Authorization:'Bearer '+tok}});return r.json()}
const eq=(a,b)=>JSON.stringify(Object.keys(a).sort().map(k=>[k,a[k]]))===JSON.stringify(Object.keys(b).sort().map(k=>[k,b[k]]));
// set user_metadata EXACTLY to target via the user's own auth API (keys not in target are removed with null)
export async function setMeta(u,target){const tok=await token(u);const cur=(await getUser(tok)).user_metadata||{};const data={...target};for(const k of Object.keys(cur))if(!(k in target))data[k]=null;
 const r=await fetch(SB+'/auth/v1/user',{method:'PUT',headers:{apikey:K,Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({data})});const j=await r.json();
 const got=j.user_metadata||{};if(!eq(got,target))throw new Error('setMeta mismatch '+JSON.stringify(got));return got}
export async function mergeMeta(u,data){const tok=await token(u);const r=await fetch(SB+'/auth/v1/user',{method:'PUT',headers:{apikey:K,Authorization:'Bearer '+tok,'Content-Type':'application/json'},body:JSON.stringify({data})});return (await r.json()).user_metadata}
export async function setProfile(u,display_name){const tok=await token(u);const r=await fetch(SB+`/rest/v1/profiles?id=eq.${u.id}`,{method:'PATCH',headers:{apikey:K,Authorization:'Bearer '+tok,'Content-Type':'application/json',Prefer:'return=representation'},body:JSON.stringify({display_name})});const j=await r.json();if(!Array.isArray(j)||j.length!==1||j[0].display_name!==display_name)throw new Error('setProfile failed '+r.status+' '+JSON.stringify(j).slice(0,100));return j[0]}
export const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
export const allConsole=[];export const dialogs=[];export const extReq=[];
export async function open(w=1280,h=900,{ctx:existing}={}){const ctx=existing||await browser.newContext({viewport:{width:w,height:h}});const page=await ctx.newPage();
 page.on('console',m=>{if(m.type()==='error')allConsole.push(m.text())});page.on('pageerror',e=>allConsole.push('pageerror: '+e.message));page.on('dialog',d=>{dialogs.push(d.message());d.dismiss()});
 page.on('request',r=>{const u=r.url();if(!u.startsWith(URL)&&!u.startsWith(SB)&&!/fonts\.(googleapis|gstatic)\.com/.test(u))extReq.push(u)});
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSPVIOLATION '+e.violatedDirective+' '+e.blockedURI)));
 await page.goto(URL,{waitUntil:'networkidle'});await page.waitForSelector('.menu-card',{timeout:15000});return {ctx,page};}
export async function login(p,u,email=u.e){if(await p.isVisible('#btn-login-toggle')&&!(await p.isVisible('#auth-email')))await p.click('#btn-login-toggle');await p.fill('#auth-email',email);await p.fill('#auth-password',u.p);await p.click('#btn-login');await p.waitForSelector('#user-cluster',{timeout:15000});await p.waitForTimeout(1500);}
export async function logout(p){if(!(await p.isVisible('#btn-logout'))&&await p.isVisible('#user-menu-toggle'))await p.click('#user-menu-toggle');await p.click('#btn-logout');await p.waitForSelector('#btn-login-toggle',{timeout:15000});await p.waitForTimeout(500)}
export const header=p=>p.evaluate(()=>{const $=id=>document.getElementById(id);const vis=el=>!!el&&!el.hidden&&getComputedStyle(el).display!=='none'&&getComputedStyle(el).visibility!=='hidden'&&el.getClientRects().length>0;
 const st=el=>{if(!el)return null;const s=getComputedStyle(el);return {fs:parseFloat(s.fontSize),color:s.color,to:s.textOverflow,ws:s.whiteSpace,sw:el.scrollWidth,cw:el.clientWidth,w:el.getBoundingClientRect().width,h:el.getBoundingClientRect().height,br:s.borderRadius}};
 const bar=$('auth-bar');const n=$('user-name'),e=$('user-email'),aw=$('user-avatar-wide'),an=$('user-avatar-narrow'),t=$('user-menu-toggle'),lo=$('btn-logout');
 const avatarVisible=vis(aw)?aw:(vis(an)?an:null);
 return {cluster:document.querySelectorAll('#user-cluster').length,loginToggle:vis($('btn-login-toggle')),
  name:n?{text:n.textContent,title:n.getAttribute('title'),hidden:n.hidden,vis:vis(n),st:st(n)}:null,
  email:e?{text:e.textContent,title:e.getAttribute('title'),hidden:e.hidden,vis:vis(e),st:st(e)}:null,
  avatar:avatarVisible?{text:avatarVisible.textContent,st:st(avatarVisible),tag:avatarVisible.tagName}:null,avatarWide:aw?.textContent??null,avatarNarrow:an?.textContent??null,
  toggle:t?{vis:vis(t),expanded:t.getAttribute('aria-expanded')}:null,logoutVis:vis(lo),logoutInCluster:!!(lo&&lo.closest('#user-cluster')),
  barText:bar.innerText,barHTML:bar.innerHTML,nodes:{img:bar.querySelectorAll('img').length,svg:bar.querySelectorAll('svg').length,script:bar.querySelectorAll('script').length,iframe:bar.querySelectorAll('iframe').length,jsHref:[...bar.querySelectorAll('[href],[src]')].filter(x=>/^\s*javascript:/i.test(x.getAttribute('href')||x.getAttribute('src')||'')).length},
  titles:[...document.querySelectorAll('[title]')].map(x=>x.getAttribute('title')),body:document.body.innerText,ox:document.documentElement.scrollWidth>document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,cw:document.documentElement.clientWidth}});
export const BAD=/\b(undefined|null|NaN)\b|\[object Object\]/;
export function badText(h){const parts=[h.name&&!h.name.hidden?h.name.text:'',h.email&&!h.email.hidden?h.email.text:'',...(h.titles||[])].filter(x=>x!=null);const issues=[];for(const s of parts){if(BAD.test(s))issues.push('bad:'+s);if(s!==s.trim())issues.push('ws:'+JSON.stringify(s));if(/\s{2,}/.test(s))issues.push('double-space:'+JSON.stringify(s))}if(h.name&&!h.name.hidden&&h.name.text==='')issues.push('empty-name-line');return issues}
export const storage=p=>p.evaluate(async()=>{const o={local:{},session:{}};for(let i=0;i<localStorage.length;i++){const k=localStorage.key(i);o.local[k]=localStorage.getItem(k)}for(let i=0;i<sessionStorage.length;i++){const k=sessionStorage.key(i);o.session[k]=sessionStorage.getItem(k)}o.cookie=document.cookie;o.idb=indexedDB.databases?(await indexedDB.databases()).map(d=>d.name):'n/a';return o});
export function save(file){const old=fs.existsSync(file)?JSON.parse(fs.readFileSync(file,'utf8')):{results:[],console:[],dialogs:[],extReq:[]};fs.writeFileSync(file,JSON.stringify({results:[...old.results,...results],console:[...old.console,...allConsole],dialogs:[...old.dialogs,...dialogs],extReq:[...old.extReq,...extReq]},null,1))}
// ---- UC05 additions ----
export const ADM={e:env.UC06_ADMIN_EMAIL,p:env.UC06_ADMIN_PASSWORD,id:env.UC06_ADMIN_ID,name0:'UC06 Mock Admin'};
export const OWNER={id:'7d98acb3-5276-457d-9ff5-2cd6569ba535',name:'Dr.Rattakorn Poonsuph',email:'rattakorn@as.nida.ac.th'};
export const bkkDate=(d=new Date())=>d.toLocaleDateString('sv-SE',{timeZone:'Asia/Bangkok'});
export async function rest(path,{method='GET',tok=null,body=null,headers={}}={}){const h={apikey:K,'Content-Type':'application/json',...headers};if(tok)h.Authorization='Bearer '+tok;const r=await fetch(SB+path,{method,headers:h,body:body==null?undefined:JSON.stringify(body)});const t=await r.text();let j=null;try{j=JSON.parse(t)}catch{}return {status:r.status,text:t,json:j}}
export const rpcReport=(tok,body)=>rest('/rest/v1/rpc/admin_order_report',{method:'POST',tok,body});
// ---- UC06 additions ----
export const rpc=(tok,items)=>rest('/rest/v1/rpc/place_order',{method:'POST',tok,body:{items}});
export const RAW=/violates|relation|column|SQLSTATE|public\.|auth\.|CONTEXT|stack|menu_option|order_item|option_set|place_order|PGRST|Failed to fetch|constraint/i;
