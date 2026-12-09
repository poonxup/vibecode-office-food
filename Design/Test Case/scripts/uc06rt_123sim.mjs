// UC06 retest v1.6.1 (203): UC06-123 client-simulated regression check (Playwright route modifies the real response: group น้ำ/แห้ง has no active options). NO DB change. Extra evidence only.
import {URL,rec,browser,save,EV,RAW} from './uc06rt_common.mjs';
import {cart,cstr,dlg} from './uc06rt_ui_lib.mjs';
const MSG='ขออภัย เมนูนี้ไม่พร้อมจำหน่ายชั่วคราว กรุณาเลือกเมนูอื่น';
const isLink=u=>/\/rest\/v1\/menu_item_option_groups$/.test(new globalThis.URL(u).pathname)&&/option_group/.test(u);
for(const when of ['page-load+tap','tap-only']){const c=await browser.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();let n=0;
 const h=async r=>{n++;const resp=await r.fetch();const j=await resp.json();for(const row of j)if(row.option_group&&row.option_group.id===2)row.option_group.options=[];await r.fulfill({response:resp,json:j})};
 if(when==='page-load+tap')await p.route(u=>isLink(u.href),h);
 await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card');await p.waitForTimeout(1200);
 if(when==='tap-only')await p.route(u=>isLink(u.href),h);
 await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(1800);const d=await dlg(p);
 const vis=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(e=>({text:e.innerText.trim().replace(/\s+/g,' '),buttons:[...e.querySelectorAll('button')].map(b=>b.textContent.trim()+(b.disabled?'(disabled)':'')),radios:e.querySelectorAll('input[type=radio]').length})));
 await p.screenshot({path:EV+`rt_123sim_${when}.png`});const c1=await cart(p);await p.keyboard.press('Escape');await p.waitForTimeout(250);await p.click('.menu-card[data-id="1"]');await p.waitForTimeout(300);const c2=await cart(p);
 const text=vis.map(v=>v.text).join(' ');const okEn=vis[0]?.buttons.some(b=>/เพิ่มลงตะกร้า/.test(b)&&!/disabled/.test(b));
 rec('UC06-123-sim ('+when+')',text.includes(MSG)&&!RAW.test(text)&&!okEn&&vis[0]?.radios===0&&c1.lines.filter(l=>l.id===4).length===0&&c2.lines.some(l=>l.id===1)?'Pass':'Fail',`(จำลองฝั่ง client ไม่แก้ DB — หลักฐานเสริม) กลุ่ม น้ำ/แห้ง ไม่มีตัวเลือก active: dialog แสดง "${MSG}" · ไม่มีปุ่มยืนยัน · ไม่เพิ่มก๋วยเตี๋ยว · กะเพรายังเพิ่มได้`,`routed=${n} dialogs=${JSON.stringify(vis)} noodle=${c1.lines.filter(l=>l.id===4).length} after กะเพรา=${cstr(c2)}`,`rt_123sim_${when}.png`);await c.close()}
save(EV+'rt_123sim.json');await browser.close();
