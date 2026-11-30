import fs from 'fs';import {chromium} from 'playwright-core';
const env=Object.fromEntries(fs.readFileSync('.env.test','utf8').split('\n').filter(l=>l.includes('=')).map(l=>[l.slice(0,l.indexOf('=')),l.slice(l.indexOf('=')+1).trim()]));
const URL='https://vibecode-office-food.vercel.app/',SB='https://yhcjsgbffgabsmsybnle.supabase.co',K='sb_publishable_lEGRtI6NGfCNwm1V96lWDw_omtbL7h3';
const B={e:env.UC02_USER_B_EMAIL,p:env.UC02_USER_B_PASSWORD};const out={};
const tb=await (await fetch(SB+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({email:B.e,password:B.p})})).json();
const setMeta=d=>fetch(SB+'/auth/v1/user',{method:'PUT',headers:{apikey:K,Authorization:'Bearer '+tb.access_token,'Content-Type':'application/json'},body:JSON.stringify({data:d})});
const orig=tb.user.user_metadata;out.origMeta=orig;
const weird='<b>Mock</b> & "ทดสอบ" <img src=x onerror=alert(1)> ชื่อยาวมากมากมากมากมากมากมากมากมากมากมากมากมากมาก B';
out.setStatus=(await setMeta({full_name:weird})).status;
const br=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
const ctx=await br.newContext({viewport:{width:360,height:740}});const pg=await ctx.newPage();let dialog=false;pg.on('dialog',d=>{dialog=true;d.dismiss()});
await pg.goto(URL,{waitUntil:'networkidle'});await pg.fill('#auth-email',B.e);await pg.fill('#auth-password',B.p);await pg.click('#btn-login');await pg.waitForSelector('#btn-logout',{timeout:15000});await pg.waitForTimeout(1000);
out.r18=await pg.evaluate(()=>({html:document.getElementById('auth-bar').innerHTML.includes('<b>Mock')||!!document.querySelector('#auth-bar img'),text:document.getElementById('auth-bar').innerText.replace(/\s+/g,' ').slice(0,200),ox:document.documentElement.scrollWidth>document.documentElement.clientWidth}));out.dialog=dialog;
fs.mkdirSync('evidence_uc02_r1',{recursive:true});await pg.screenshot({path:'evidence_uc02_r1/UC02-18_special_name_meta_360.png'});
await pg.click('#btn-logout');await br.close();
// restore: login again since logout global revoked
const tb2=await (await fetch(SB+'/auth/v1/token?grant_type=password',{method:'POST',headers:{apikey:K,'Content-Type':'application/json'},body:JSON.stringify({email:B.e,password:B.p})})).json();
const rs=await fetch(SB+'/auth/v1/user',{method:'PUT',headers:{apikey:K,Authorization:'Bearer '+tb2.access_token,'Content-Type':'application/json'},body:JSON.stringify({data:{full_name:orig.full_name??null}})});out.restore=(await rs.json()).user_metadata;
fs.writeFileSync('results_uc02_run1b.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out));
