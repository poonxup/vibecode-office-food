// UC06 retest v1.6.1 (203): UC06-013 / RT-01a-c (no DB change, Playwright route only). Expected from UC06 TC v1.3.
import fs from 'fs';
import {URL,A,rec,browser,save,EV,RAW,ict} from './uc06rt_common.mjs';
import {cart,cstr,dlg} from './uc06rt_ui_lib.mjs';
const isOpt=u=>/\/rest\/v1\/(menu_option_groups|menu_options|menu_item_option_groups)$/.test(new globalThis.URL(u).pathname);
const body500=JSON.stringify({code:'XX000',message:'relation public.menu_options does not exist',details:null,hint:null});
const ver=async p=>(await p.textContent('#app-version').catch(()=>'?'))?.trim();
const visible=p=>p.evaluate(()=>[...document.querySelectorAll('[role=status],[role=alert],dialog')].filter(e=>!e.hidden&&(e.tagName!=='DIALOG'||e.open)&&e.innerText.trim()).map(e=>(e.id||e.className)+': '+e.innerText.trim().replace(/\s+/g,' ')));
const T=async(tc,fn)=>{try{await fn()}catch(e){rec(tc,'Fail','(ดู TC)','ERROR '+e.message.slice(0,300))}};
const fulfill=(mode)=>r=>mode==='abort'?r.abort():r.fulfill({status:500,contentType:'application/json',body:body500});
// (a) failure at page load (RT-01a)
for(const mode of ['abort','500'])await T('UC06-013-'+mode,async()=>{const c=await browser.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();const hits=[];const errs=[];p.on('console',m=>{if(m.type()==='error')errs.push(m.text())});
 await p.route(u=>isOpt(u.href),r=>{hits.push(r.request().url().replace(/^https:\/\/[^/]+/,'').slice(0,80));return fulfill(mode)(r)});
 await p.goto(URL,{waitUntil:'networkidle'});await p.waitForTimeout(2500);
 const cards=await p.$$eval('.menu-card',n=>n.map(x=>x.dataset.id));const state=await p.evaluate(()=>document.getElementById('menu-state')?.innerText?.trim()||'');const v=await ver(p);
 await p.screenshot({path:EV+`rt_013_${mode}_page.png`,fullPage:true});
 let r={};
 if(cards.includes('1')){await p.click('.menu-card[data-id="1"]');await p.waitForTimeout(300);const c0=await cart(p);
  await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(2500);const d=await dlg(p);const vis=await visible(p);await p.screenshot({path:EV+`rt_013_${mode}_tap.png`});const c1=await cart(p);
  if(d.open){await p.keyboard.press('Escape');await p.waitForTimeout(250)}
  await p.click('.menu-card[data-id="2"]');await p.waitForTimeout(300);const c2=await cart(p);r={c0:cstr(c0),vis,noodle:c1.lines.filter(l=>l.id===4).length,c2:cstr(c2),k2:c2.lines.some(l=>l.id===2)&&c2.lines.some(l=>l.id===1)}}
 const text=(r.vis||[]).join(' ');
 const expCards=['1','2','3','4','5','6','7','8','9','10'];
 const ok=JSON.stringify(cards)===JSON.stringify(expCards)&&hits.length>0&&r.noodle===0&&/[\u0E00-\u0E7F]/.test(text)&&/ไม่สำเร็จ/.test(text)&&/ยังไม่ได้เพิ่มลงตะกร้า/.test(text)&&!RAW.test(text)&&!/does not exist|XX000|\b500\b/.test(text)&&r.k2;
 rec('UC06-013-'+mode,ok?'Pass':'Fail',`โหลดตัวเลือก Master ไม่ได้ตั้งแต่เปิดหน้า (${mode}): เมนูแสดงครบ 10 การ์ด · กะเพรา/เมนูอื่นเพิ่มได้ · กดก๋วยเตี๋ยวเรือ → ไม่มีบรรทัดก๋วยเตี๋ยว + ข้อความไทยไม่ดิบ`,`version=${v} · routed=${hits.length} (${[...new Set(hits)].join(',')}) · cards=${cards.length} [${cards.join(',')}] menu-state="${state}" · ${JSON.stringify(r)} · console=${JSON.stringify(errs.slice(0,4))}`,`rt_013_${mode}_page.png,rt_013_${mode}_tap.png`);await c.close()});
// (b) failure only on tap (RT-01b) + recovery after unroute (RT-01c)
for(const mode of ['abort','500'])await T('UC06-013-click-'+mode,async()=>{const c=await browser.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();let n=0;
 await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card');await p.waitForTimeout(1500);
 const h=u=>isOpt(u.href);await p.route(h,r=>{n++;return fulfill(mode)(r)});
 await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(2500);const d=await dlg(p);const vis=await visible(p);await p.screenshot({path:EV+`rt_013_click_${mode}.png`});const c1=await cart(p);if(d.open){await p.keyboard.press('Escape');await p.waitForTimeout(250)}
 await p.click('.menu-card[data-id="1"]');await p.waitForTimeout(300);const c2=await cart(p);
 const text=vis.join(' ');const ok=n>0&&c1.lines.filter(l=>l.id===4).length===0&&/ไม่สำเร็จ/.test(text)&&/ยังไม่ได้เพิ่มลงตะกร้า/.test(text)&&!RAW.test(text)&&!/does not exist|XX000|\b500\b/.test(text)&&c2.lines.some(l=>l.id===1);
 rec('UC06-013-click-'+mode,ok?'Pass':'Fail',`โหลดหน้าปกติแล้วตัวเลือกล้มตอนกด (${mode}): ไม่เพิ่มก๋วยเตี๋ยว · ข้อความไทยไม่ดิบ · กะเพรายังเพิ่มได้`,`routed=${n} visible=${JSON.stringify(vis)} noodle=${c1.lines.filter(l=>l.id===4).length} after กะเพรา=${cstr(c2)}`,`rt_013_click_${mode}.png`);
 // recovery: unroute then tap again (RT-01c) — same page, no reload
 await p.unroute(h);await p.waitForTimeout(300);await p.click('.menu-card[data-id="4"]');await p.waitForSelector('#opt-dialog[open]',{timeout:8000});const d2=await dlg(p);
 await p.check('#opt-dialog input[value="1"]');await p.check('#opt-dialog input[value="7"]');await p.click('#opt-ok');await p.waitForFunction(()=>!document.querySelector('#opt-dialog[open]'),null,{timeout:5000});await p.waitForTimeout(300);const c3=await cart(p);await p.screenshot({path:EV+`rt_013_recover_${mode}.png`});
 const nl=c3.lines.find(l=>l.id===4);
 rec('UC06-013-recover-'+mode,d2.open&&nl&&nl.opts==='เส้นเล็ก · น้ำ'&&nl.qty===1?'Pass':'Fail',`ปลด route (${mode}) แล้วกดอีกครั้งโดยไม่รีเฟรช: dialog ทำงานปกติ เลือก เส้นเล็ก + น้ำ เพิ่ม 1 บรรทัด 50.00`,`dialogOpen=${d2.open} groups=${JSON.stringify(d2.groups?.map(g=>g.opts.map(o=>o.name)))} cart=${cstr(c3)}`,`rt_013_recover_${mode}.png`);await c.close()});
// (c) full recovery after page-load failure then reload without route (RT-01c)
await T('UC06-013-reload',async()=>{const c=await browser.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();const h=u=>isOpt(u.href);await p.route(h,r=>r.abort());await p.goto(URL,{waitUntil:'networkidle'});await p.waitForTimeout(1500);await p.unroute(h);await p.reload({waitUntil:'networkidle'});await p.waitForSelector('.menu-card');
 await p.click('.menu-card[data-id="4"]');await p.waitForSelector('#opt-dialog[open]',{timeout:8000});const d=await dlg(p);await p.keyboard.press('Escape');await c.close();
 rec('UC06-013-reload',d.open&&d.groups?.length===2&&d.groups[0].opts.length===6&&d.groups[1].opts.length===2?'Pass':'Fail','ล้มตอนเปิดหน้า → ปลด route → รีเฟรช: dialog แสดง 2 กลุ่ม (6 + 2 ตัวเลือก)',`dialogOpen=${d.open} groups=${JSON.stringify(d.groups?.map(g=>g.opts.length))}`)});
save(EV+'rt_013.json');await browser.close();
