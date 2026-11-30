// BUG-UC02-01 Run 1 (203) — re-run BR-11 (unique raw markers; first run's "bad" marker also exists in clean page = test-script false positive), BR-31 (read #auth-msg), BR-19 cause probe
import fs from 'fs';
import {A,browser,login,allConsole} from './uc04_common.mjs';
const U='https://vibecode-office-food.vercel.app';const out={};
const st=p=>p.evaluate(()=>{const html=document.documentElement.outerHTML,body=document.body.innerText;const m=document.getElementById('auth-msg');const vis=e=>!!e&&!e.hidden&&getComputedStyle(e).display!=='none'&&e.getClientRects().length>0;
 const st=[];for(const s of [localStorage,sessionStorage])for(let i=0;i<s.length;i++)st.push(s.key(i)+'='+s.getItem(s.key(i)));
 return {href:location.href,html,body,msg:m?{t:m.textContent,vis:vis(m),kids:m.childElementCount}:null,st,cluster:document.querySelectorAll('#user-cluster').length,pwn:typeof window.__pwn}});
async function go(path,w=1280){const c=await browser.newContext({viewport:{width:w,height:800}});const p=await c.newPage();p.on('pageerror',e=>allConsole.push('pageerror: '+e.message));await p.goto('about:blank');await p.goto(U+path,{waitUntil:'networkidle'});await p.waitForTimeout(2500);return {c,p}}
const clean=await go('/');const cs=await st(clean.p);await clean.c.close();
const v11=[['%253Cscript%253Ewindow.__pwn%253D1%253C%252Fscript%253E',['%3Cscript%3E','<script>window.__pwn']],['qzA+qzB%2BqzC+plus',['qzA qzB+qzC','qzA+qzB','qzB+qzC']],['qzline1%0Aqzline2%00qzend',['qzline1','qzline2','qzend']],['qzbad%E0%A4qzenc',['qzbad','qzenc']]];
out.BR11=[];for(const [d,raw] of v11){const {c,p}=await go('/?error=server_error&error_description='+d);const s=await st(p);
 const hits=raw.filter(x=>s.html.includes(x)||s.body.includes(x)||s.st.some(v=>v.includes(x)));const inClean=raw.filter(x=>cs.html.includes(x));
 out.BR11.push({d,G:s.msg?.vis&&/ไม่สำเร็จ/.test(s.msg.t),hits,inClean,url:s.href.replace(U,''),pwn:s.pwn});await c.close()}
// BR-31
{const {c,p}=await go('/?error=access_denied&error_code=access_denied&error_description=The+user+denied+the+request');const b=await st(p);if(!(await p.isVisible('#auth-email')))await p.click('#btn-login-toggle');
 await p.fill('#auth-email',A.e);await p.fill('#auth-password','wrong-password-x1');await p.click('#btn-login');await p.waitForTimeout(2500);const s=await st(p);
 const visTexts=await p.evaluate(()=>[...document.querySelectorAll('#auth-guest *')].filter(e=>e.childElementCount===0&&e.textContent.trim()&&e.getClientRects().length&&getComputedStyle(e).display!=='none').map(e=>(e.id||e.tagName)+':'+e.textContent.trim()));
 await p.screenshot({path:'evidence_bug0201_r1/BR-31_wrong_password.png'});out.BR31={before:b.msg,after:s.msg,cluster:s.cluster,visTexts,raw:['Invalid login credentials','invalid_credentials','denied the request'].filter(x=>s.body.includes(x))};await c.close()}
// BR-19 cause probe
out.BR19=[];for(const path of ['/#access_token=eyFAKE.eyFAKE.sig&refresh_token=fakeRT123&error=access_denied&error_description=fakedesc','/?access_token=qFAKE&error=access_denied','/#access_token=eyFAKE.eyFAKE.sig&refresh_token=fakeRT123']){const {c,p}=await go(path);const s=await st(p);
 out.BR19.push({path,url:s.href.replace(U,''),G:s.msg?.vis&&/ไม่สำเร็จ/.test(s.msg.t),loggedIn:s.cluster,tokInStorage:s.st.some(v=>v.includes('FAKE')||v.includes('fakeRT'))});await c.close()}
out.console=allConsole;fs.writeFileSync('bug0201_r1_fix.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));await browser.close();
