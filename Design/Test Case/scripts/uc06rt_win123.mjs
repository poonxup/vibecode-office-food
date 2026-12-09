// UC06 retest v1.6.1 (203): DB window for UC06-123/124 only — น้ำ/แห้ง (option ids 7, 8) inactive. 203 runs the UPDATEs via SQL; this script waits on flag files (win_rt161/), runs 123 (dialog) + 124 (RPC), aborts at 8:00 after T0.
import fs from 'fs';
import {URL,A,rec,ict,token,browser,open,login,save,EV,rest,rpc,RAW} from './uc06rt_common.mjs';
import {addMock,myOrders,dlg,cart,cstr} from './uc06rt_ui_lib.mjs';
const F='win_rt161/';const flag=(n,v='')=>fs.writeFileSync(F+n,String(v||ict()));const has=n=>fs.existsSync(F+n);
const wait=async(n,ms=900000)=>{const t=Date.now();while(!has(n)){if(has('abort_all'))throw new Error('abort_all');if(Date.now()-t>ms)throw new Error('timeout '+n);await new Promise(r=>setTimeout(r,200))}};
let T0=0;const LIMIT=8*60*1000;const left=()=>T0&&Date.now()-T0<LIMIT;const blocked=[];
const T=async(tc,fn)=>{if(!left()){blocked.push(tc);rec(tc,'Blocked','(ดู TC)','window aborted / >8:00 — ไม่ได้รัน');return}try{await fn()}catch(e){rec(tc,'Fail','(ดู TC)','ERROR '+e.message.slice(0,300));flag('error',e.message)}};
const MSG='ขออภัย เมนูนี้ไม่พร้อมจำหน่ายชั่วคราว กรุณาเลือกเมนูอื่น';
try{
const tA=await token(A);
const w=await open(1280,900);await login(w.page,A);console.log('prepared');flag('ready');
await wait('d78');T0=+fs.readFileSync(F+'d78','utf8')||Date.now();console.log('T0',new Date(T0).toISOString());
await T('UC06-123',async()=>{const p=w.page;const an=(await rest('/rest/v1/menu_options?select=id,name&order=id')).json;
 await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card');await p.waitForTimeout(500);const c0=await cart(p);
 await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(1800);const d=await dlg(p);
 const vis=await p.evaluate(()=>[...document.querySelectorAll('dialog[open]')].map(e=>({id:e.id,cls:e.className,text:e.innerText.trim().replace(/\s+/g,' '),buttons:[...e.querySelectorAll('button')].map(b=>b.textContent.trim()+(b.disabled?'(disabled)':'')),radios:e.querySelectorAll('input[type=radio]').length})));
 await p.screenshot({path:EV+'win_123_dialog_soup_unavailable.png'});
 const okBtn=vis[0]?.buttons.find(b=>/เพิ่มลงตะกร้า/.test(b));const okEnabled=!!okBtn&&!/disabled/.test(okBtn);
 // try to force-confirm if a confirm button exists
 const c1=await cart(p);
 await p.keyboard.press('Escape');await p.waitForTimeout(300);
 await p.click('.menu-card[data-id="1"]');await p.waitForTimeout(400);const c2=await cart(p);
 fs.writeFileSync(EV+'win_123.json',JSON.stringify({at:ict(),options_anon:an,dialog:d,dialogs:vis,cartBefore:c0,cartAfterDialog:c1,cartAfterKaprao:c2},null,1));
 const text=vis.map(v=>v.text).join(' ');const exact=text.includes(MSG);
 const ok=exact&&!RAW.test(text)&&!okEnabled&&vis[0]?.radios===0&&c1.lines.filter(l=>l.id===4).length===0&&c2.lines.some(l=>l.id===1&&l.qty===1)&&an.length===6&&!an.some(x=>x.id===7||x.id===8);
 rec('UC06-123',ok?'Pass':'Fail',`DB จริง (น้ำ/แห้ง ปิดทั้ง 2): dialog แสดง "${MSG}" (ระดับเมนู 201 ยอมรับ) · ไม่มีปุ่มยืนยัน/ใช้ไม่ได้ · ไม่มีบรรทัดก๋วยเตี๋ยว · กะเพรายังเพิ่มได้`,`anon options=${an.map(x=>x.id)} (${an.length}) · dialogs=${JSON.stringify(vis)} · exactMsg=${exact} confirmEnabled=${okEnabled} · noodleLines=${c1.lines.filter(l=>l.id===4).length} · after กะเพรา=${cstr(c2)}`,'win_123_dialog_soup_unavailable.png,win_123.json,window_log.json')});
await T('UC06-124',async()=>{const b=await myOrders(tA);const r1=await rpc(tA,[{menu_item_id:4,qty:1,option_ids:[1,7]}]);const r2=await rpc(tA,[{menu_item_id:4,qty:1,option_ids:[1,8]}]);const m=await myOrders(tA);
 for(const r of [r1,r2])if(typeof r.json==='string')addMock('UNEXPECTED_124',r.json);const r3=await rpc(tA,[{menu_item_id:1,qty:1}]);const id=typeof r3.json==='string'?r3.json:null;if(id)addMock('KW2',id);
 const g=r=>r.status>=400&&/[\u0E00-\u0E7F]/.test(r.json?.message||'')&&!RAW.test((r.json?.message||'')+(r.json?.hint||''))&&!/น้ำ|แห้ง|เส้นเล็ก/.test(r.json?.message||'');
 rec('UC06-124',g(r1)&&g(r2)&&m.length===b.length&&id?'Pass':'Fail','DB จริง: [N1,S1] และ [N1,S2] ปฏิเสธ (R,G) · ไม่มีบิลใหม่ · กะเพราสั่งได้ผ่าน RPC',`[1,7]: HTTP ${r1.status} "${r1.json?.message}" det=${r1.json?.details} · [1,8]: HTTP ${r2.status} "${r2.json?.message}" det=${r2.json?.details} · rowsSame=${m.length===b.length} · กะเพรา: ${id?'สำเร็จ '+id:r3.text.slice(0,120)}`,'window_log.json')});
flag('done',String(Date.now()-T0));console.log('done after',(Date.now()-T0)/1000);
}catch(e){console.log('WINDOW ERROR',e.message);flag('error',e.message)}
save(EV+'window.json');fs.writeFileSync(EV+'window_blocked.json',JSON.stringify(blocked));await browser.close();
