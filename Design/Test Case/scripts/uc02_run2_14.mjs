// UC02 Run 2 — UC02-14 redirect_to tampering in browser (evidence screenshots); server-side referrer checked via owner SQL on auth.flow_state
import { chromium } from 'playwright-core';
import fs from 'fs';
const SB='https://yhcjsgbffgabsmsybnle.supabase.co';const EV='evidence_uc02_r2/';const out=[];
const browser=await chromium.launch({executablePath:'/usr/bin/google-chrome',args:['--no-sandbox']});
for(const [tag,r] of [['evil','https://evil.example'],['lookalike','https://vibecode-office-food.vercel.app.evil.example']]){
 const ctx=await browser.newContext();const page=await ctx.newPage();
 const u=`${SB}/auth/v1/authorize?provider=google&redirect_to=${encodeURIComponent(r)}&code_challenge=E9Melhoa2OwvFrEMTJguCHaoeK1t8URWbuGJSstw-cM&code_challenge_method=s256`;
 const t0=new Date().toISOString();await page.goto(u,{waitUntil:'domcontentloaded'});await page.waitForTimeout(2500);
 const f=new globalThis.URL(page.url());const st=f.searchParams.get('state');
 await page.screenshot({path:EV+`UC02-14_${tag}_google_page.png`});
 out.push({tag,redirect_to:r,at_utc:t0,final_host:f.host,path:f.pathname,title:await page.title(),state_prefix:st?st.slice(0,8):null});await ctx.close();}
await browser.close();fs.writeFileSync(EV+'UC02-14_browser.json',JSON.stringify(out,null,1));console.log(JSON.stringify(out,null,1));
