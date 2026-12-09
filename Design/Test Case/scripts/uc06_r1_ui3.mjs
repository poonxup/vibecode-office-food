// UC06 Run 1 (203): UC06-013 rerun with pathname-only routing (ui2 regex also matched an embedded select on /menu_items — test-script error, not app) + UC06-099 focus detail.
import fs from 'fs';
import {URL,A,rec,browser,open,login,save,EV,RAW} from './uc06_common.mjs';
import {openDlg,dlg,cart,cstr} from './uc06_ui_lib.mjs';
const T=async(tc,fn)=>{try{await fn()}catch(e){rec(tc,'Fail','(ดู TC)','ERROR '+e.message.slice(0,300))}};
const reqs=[];
{const c=await browser.newContext();const p=await c.newPage();p.on('request',r=>{if(/supabase\.co\/rest/.test(r.url()))reqs.push(r.url().replace(/^https:\/\/[^/]+/,''))});await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card');await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(1500);await c.close()}
fs.writeFileSync(EV+'ui3_rest_requests.json',JSON.stringify(reqs,null,1));console.log(reqs.join('\n'));
const isOpt=u=>{const path=new globalThis.URL(u).pathname;return /\/rest\/v1\/(menu_option_groups|menu_options|menu_item_option_groups)$/.test(path)};
for(const mode of ['abort','500'])await T('UC06-013-'+mode,async()=>{const c=await browser.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();const hits=[];
 await p.route(u=>isOpt(u.href),r=>{hits.push(r.request().url().slice(0,90));return mode==='abort'?r.abort():r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({code:'XX000',message:'relation public.menu_options does not exist',details:null,hint:null})})});
 await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card',{timeout:20000});await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(2500);
 const vis=await p.evaluate(()=>[...document.querySelectorAll('[role=status],[role=alert],dialog')].filter(e=>!e.hidden&&(e.tagName!=='DIALOG'||e.open)&&e.innerText.trim()).map(e=>(e.id||e.className)+': '+e.innerText.trim().replace(/\s+/g,' ')));
 await p.screenshot({path:EV+`ui_013_${mode}.png`});const c1=await cart(p);const d=await dlg(p);if(d.open){await p.keyboard.press('Escape');await p.waitForTimeout(200)}await p.click('.menu-card[data-id="1"]');await p.waitForTimeout(300);const c2=await cart(p);await c.close();
 const text=vis.join(' ');const ok=hits.length>0&&c1.lines.filter(l=>l.id===4).length===0&&/[\u0E00-\u0E7F]/.test(text)&&/ไม่สำเร็จ|ไม่ได้/.test(text)&&!RAW.test(text)&&!/does not exist|XX000|500/.test(text)&&c2.lines.some(l=>l.id===1);
 rec('UC06-013-'+mode,ok?'Pass':'Fail',`โหลดตัวเลือกไม่ได้ (${mode}): ไม่เพิ่มก๋วยเตี๋ยว · ข้อความไทยไม่ดิบ · กะเพรายังเพิ่มได้`,`routed=${hits.length} visible=${JSON.stringify(vis)} noodleLines=${c1.lines.filter(l=>l.id===4).length} after กะเพรา=${cstr(c2)}`,`ui_013_${mode}.png`)});
await T('UC06-099-detail',async()=>{const {ctx,page}=await open(1280,900);await login(page,A);await openDlg(page);const log=[];
 for(const key of [...Array(12).fill('Tab'),...Array(12).fill('Shift+Tab')]){await page.keyboard.press(key);log.push(await page.evaluate(()=>{const a=document.activeElement;const d=document.getElementById('opt-dialog');return (d.contains(a)?'IN:':'OUT:')+(a?.id||a?.tagName+(a?.value?':'+a.value:''))}))}
 const outsideEls=log.filter(x=>x.startsWith('OUT:')&&x!=='OUT:BODY');const inert=await page.evaluate(()=>{const c=document.querySelector('.menu-card[data-id="1"]');return {matchesModalInert:!!document.querySelector('dialog:modal'),cardFocusable:(()=>{c.focus();return document.activeElement===c})()}});
 rec('UC06-099-detail','Info','รายละเอียดลำดับ focus',`${log.join(' > ')} · focus ลง element นอก dialog (ไม่ใช่ BODY)=${outsideEls.length} · พื้นหลัง inert: focus() การ์ดเมนู=${inert.cardFocusable}`);await ctx.close()});
save(EV+'ui3.json');await browser.close();
