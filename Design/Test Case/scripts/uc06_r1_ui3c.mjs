// UC06 Run 1 (203): UC06-013 variant — option master fails only at click time (page loaded normally first), abort / HTTP 500. No DB change.
import {URL,rec,browser,save,EV,RAW} from './uc06_common.mjs';
import {cart,cstr,dlg} from './uc06_ui_lib.mjs';
const isOpt=u=>/\/rest\/v1\/(menu_option_groups|menu_options|menu_item_option_groups)$/.test(new globalThis.URL(u).pathname);
for(const mode of ['abort','500']){const c=await browser.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();const hits=[];
 await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card');
 await p.route(u=>isOpt(u.href),r=>{hits.push(1);return mode==='abort'?r.abort():r.fulfill({status:500,contentType:'application/json',body:JSON.stringify({code:'XX000',message:'relation public.menu_options does not exist',details:null,hint:null})})});
 await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(2500);const d=await dlg(p);
 const vis=await p.evaluate(()=>[...document.querySelectorAll('[role=status],[role=alert],dialog')].filter(e=>!e.hidden&&(e.tagName!=='DIALOG'||e.open)&&e.innerText.trim()).map(e=>(e.id||e.className)+': '+e.innerText.trim().replace(/\s+/g,' ')));
 await p.screenshot({path:EV+`ui_013_click_${mode}.png`});const c1=await cart(p);if(d.open){await p.keyboard.press('Escape');await p.waitForTimeout(200)}await p.click('.menu-card[data-id="1"]');await p.waitForTimeout(300);const c2=await cart(p);
 const text=vis.join(' ');const ok=hits.length>0&&c1.lines.filter(l=>l.id===4).length===0&&/[\u0E00-\u0E7F]/.test(text)&&!RAW.test(text)&&!/does not exist|XX000|500/.test(text)&&c2.lines.some(l=>l.id===1);
 rec('UC06-013-click-'+mode,ok?'Pass':'Fail',`(กรณีเสริม) หน้าโหลดปกติแล้วตัวเลือกโหลดไม่ได้ตอนกด (${mode}): ไม่เพิ่มก๋วยเตี๋ยว ข้อความไทยไม่ดิบ กะเพรายังเพิ่มได้`,`routed=${hits.length} dialogOpen=${d.open} visible=${JSON.stringify(vis)} noodle=${c1.lines.filter(l=>l.id===4).length} after กะเพรา=${cstr(c2)}`,`ui_013_click_${mode}.png`);await c.close()}
save(EV+'ui3c.json');await browser.close();
