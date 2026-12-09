// UC06 Run 1 (203): single option-deactivation window (plan v1.2 §6). 203 runs the UPDATEs via SQL; this script waits on flag files, runs the window TCs, and aborts at 8:00 after T0.
import fs from 'fs';
import {URL,A,rec,ict,token,browser,open,login,save,EV,rest,rpc,RAW} from './uc06_common.mjs';
import {addMock,mocks,myOrders,items,openDlg,pick,dlg,addNoodle,cart,cstr,reload,msgs} from './uc06_ui_lib.mjs';
const F='win_flags/';const flag=(n,v='')=>fs.writeFileSync(F+n,String(v||ict()));const has=n=>fs.existsSync(F+n);
const wait=async(n,ms=900000)=>{const t=Date.now();while(!has(n)){if(has('abort_all'))throw new Error('abort_all');if(Date.now()-t>ms)throw new Error('timeout '+n);await new Promise(r=>setTimeout(r,250))}};
let T0=0;const LIMIT=8*60*1000;const left=()=>T0&&Date.now()-T0<LIMIT;const blocked=[];
const T=async(tc,fn)=>{if(!left()){blocked.push(tc);rec(tc,'Blocked','(ดู TC)','window aborted / >8:00 — ไม่ได้รัน');return}try{await fn()}catch(e){rec(tc,'Fail','(ดู TC)','ERROR '+e.message.slice(0,300));flag('error',e.message)}};
try{
const tA=await token(A);
// prep: ctx1 = cart prepared before deactivation (UC06-075); ctx2 = fresh pages during window
let w1=await open(1280,900);await login(w1.page,A);await addNoodle(w1.page,[5,7]);await w1.page.click('.menu-card[data-id="1"]');await w1.page.waitForTimeout(300);const cart075=await cart(w1.page);
let w2=await open(1280,900);await login(w2.page,A);
console.log('prepared cart075',cstr(cart075));flag('ready');
await wait('d5');T0=+fs.readFileSync(F+'d5','utf8')||Date.now();console.log('T0',new Date(T0).toISOString());
await T('UC06-012',async()=>{await reload(w2.page);await openDlg(w2.page);const d=await dlg(w2.page);await w2.page.screenshot({path:EV+'win_012_dialog_no_wunsen.png'});const an=(await rest('/rest/v1/menu_options?select=id,name&order=option_group_id,sort_order')).json;
 const g1=d.groups[0]?.opts.map(o=>o.name),g2=d.groups[1]?.opts.map(o=>o.name);fs.writeFileSync(EV+'win_012.json',JSON.stringify({at:ict(),dialog:d,anon:an},null,1));
 const ok=g1?.join(',')==='เส้นเล็ก,เส้นใหญ่,บะหมี่กลม,บะหมี่แบน,เส้นหมี่'&&g2?.join(',')==='น้ำ,แห้ง'&&!an.some(x=>x.name==='วุ้นเส้น')&&an.length===7;
 rec('UC06-012',ok?'Pass':'Fail','ช่วงปิดวุ้นเส้น: dialog ไม่มีวุ้นเส้น เห็น 5 ตัวตามลำดับเดิม + น้ำ/แห้ง 2 · anon REST ไม่คืนวุ้นเส้น',`dialog g1=${g1} g2=${g2} · anon=${an.map(x=>x.name).join(',')} (${an.length})`,'win_012_dialog_no_wunsen.png');
 rec('UC06-011',ok?'Pass':'Fail','(ก)/(ข) DOM = Master (ดู UC06-009) · (ค) ช่วงปิดวุ้นเส้น: เปิดหน้าใหม่ วุ้นเส้นหายทันทีโดยไม่ deploy ตัวอื่นครบตามลำดับ',`(ก)(ข) ui_011ab_dom_vs_rest.json ตรงกัน · (ค) g1=${g1} g2=${g2}`,'win_012_dialog_no_wunsen.png');
 await w2.page.keyboard.press('Escape')});
await T('UC06-079 (ช่วงปิด)',async()=>{const an=(await rest('/rest/v1/menu_options?select=id,name&order=id')).json;const aa=(await rest('/rest/v1/menu_options?select=id,name&order=id',{tok:tA})).json;
 rec('UC06-079 (ช่วงปิด)',an.length===7&&aa.length===7&&!an.some(x=>x.id===5)&&JSON.stringify(an)===JSON.stringify(aa)?'Pass':'Fail','ช่วงปิด: anon และ A เห็น 7 ตัว ไม่มีวุ้นเส้น',`anon=${an.length} A=${aa.length} ids=${an.map(x=>x.id)}`)});
await T('UC06-061',async()=>{const b=await myOrders(tA);const r1=await rpc(tA,[{menu_item_id:4,qty:1,option_ids:[5,7]}]);const m=await myOrders(tA);const r2=await rpc(tA,[{menu_item_id:4,qty:1,option_ids:[1,7]}]);const id=typeof r2.json==='string'?r2.json:null;if(id)addMock(process.env.DRY?'DRY_KW1':'KW1',id);
 if(typeof r1.json==='string')addMock(process.env.DRY?'DRY_061':'UNEXPECTED_061',r1.json);const j=r1.json||{};const g=/[\u0E00-\u0E7F]/.test(j.message||'')&&!RAW.test((j.message||'')+(j.hint||''))&&!/วุ้นเส้น/.test(j.message||'');
 rec('UC06-061',r1.status>=400&&m.length===b.length&&g&&id?'Pass':'Fail','[N5,S1] ปฏิเสธ (R,G) · [N1,S1] สำเร็จ',`[5,7]: HTTP ${r1.status} "${j.message}" det=${j.details} rowsSame=${m.length===b.length} · [1,7]: ${id?'สำเร็จ '+id:r2.text.slice(0,150)}`)});
await T('UC06-075',async()=>{const p=w1.page;const b=await myOrders(tA);const before=await cart(p);await p.click('#btn-confirm');await p.waitForTimeout(4000);const after=await cart(p);const m=await msgs(p);
 const txt=await p.evaluate(()=>[...document.querySelectorAll('[role=status],[role=alert],.order-error,.order-guard,#order-guard,#order-success')].filter(e=>!e.hidden&&e.innerText.trim()).map(e=>(e.id||e.className)+': '+e.innerText.trim()));
 await p.screenshot({path:EV+'win_075_reject_cart_kept.png'});const a=await myOrders(tA);for(const o of a.filter(o=>!b.some(x=>x.id===o.id)))addMock(process.env.DRY?'DRY_075':'UNEXPECTED_075',o.id);const all=txt.join(' | ');
 const ok=a.length===b.length&&JSON.stringify(after)===JSON.stringify(before)&&JSON.stringify(before)===JSON.stringify(cart075)&&/ไม่สำเร็จ/.test(all)&&/ลองใหม่/.test(all)&&!RAW.test(all)&&!m.success;
 fs.writeFileSync(EV+'win_075.json',JSON.stringify({at:ict(),before,after,messages:txt,ordersBefore:b.length,ordersAfter:a.length},null,1));
 rec('UC06-075',ok?'Pass':'Fail','server ปฏิเสธทั้งบิล ไม่มีบิลใหม่ · UI ข้อความไทย "สั่งซื้อไม่สำเร็จ ให้ลองใหม่" ไม่ใช่ error ดิบ · ตะกร้าไม่เปลี่ยน (2 บรรทัดเดิม)',`orders ${b.length}→${a.length} · cart before=${cstr(before)} after=${cstr(after)} · messages=${JSON.stringify(txt)}`,'win_075_reject_cart_kept.png');
 rec('OBS-CARTLINE (ช่วงปิดวุ้นเส้น)','Info','บรรทัดที่ตัวเลือกถูกปิดหลังใส่ตะกร้า — บันทึกตามจริง (BL-UC06-CARTLINE)',`หลังถูกปฏิเสธ ตะกร้ายังมี "วุ้นเส้น · น้ำ" ×1 + กะเพรา ×1 · ไม่มีปุ่มลบ/ลด (ui1 UC06-125) → ผู้ใช้เอาบรรทัดนี้ออกไม่ได้ ยกเว้นรีเฟรช (ล้างทั้งตะกร้า) → บรรทัดค้าง = Info อ้าง BL-UC06-CARTLINE`,'win_075_reject_cart_kept.png')});
await T('UC06-091',async()=>{const p=w2.page;const k9=mocks().K09;await p.evaluate(id=>{location.hash='#order/'+id},k9);await p.waitForSelector('#history-detail:not([hidden]) .detail-line',{timeout:15000});await p.waitForTimeout(500);
 const lines=await p.evaluate(()=>[...document.querySelectorAll('#history-detail .detail-line')].map(l=>l.innerText.replace(/\s+/g,' ').trim()));await p.screenshot({path:EV+'win_091_K09_history.png'});
 const it=await items(tA,k9);fs.writeFileSync(EV+'win_091.json',JSON.stringify({at:ict(),lines,items:it},null,1));
 const ok=lines.length===1&&/วุ้นเส้น · น้ำ/.test(lines[0])&&it[0].order_item_options.map(x=>x.option_name_snapshot).sort().join()==='น้ำ,วุ้นเส้น';
 rec('UC06-091',ok?'Pass':'Fail','ช่วงปิดวุ้นเส้น: บิล K09 ยังแสดง "วุ้นเส้น · น้ำ" · snapshot ในฐาน = วุ้นเส้นเดิม · dialog ใหม่ไม่แสดงวุ้นเส้น (UC06-012)',`history=${JSON.stringify(lines)} · REST snapshot=${JSON.stringify(it[0]?.order_item_options)}`,'win_091_K09_history.png')});
flag('a_done',String(Date.now()-T0));console.log('a_done',(Date.now()-T0)/1000);
await wait('d78');console.log('d78 at',(Date.now()-T0)/1000);
await T('UC06-123',async()=>{const p=w2.page;await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card');await p.waitForTimeout(500);const c0=await cart(p);
 await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(1500);const d=await dlg(p);const vis=await p.evaluate(()=>[...document.querySelectorAll('[role=status],[role=alert],dialog[open]')].filter(e=>!e.hidden&&e.innerText.trim()).map(e=>(e.id||e.className)+': '+e.innerText.trim().replace(/\s+/g,' ')));
 await p.screenshot({path:EV+'win_123_dialog_soup_unavailable.png'});
 if(d.open){await p.click('#opt-ok',{force:true,timeout:2000}).catch(()=>{});await p.waitForTimeout(300)}const c1=await cart(p);const d1=await dlg(p);
 if(d1.open){const close=await p.$('#opt-cancel');if(close)await close.click().catch(()=>{});else await p.keyboard.press('Escape');await p.waitForTimeout(300)}
 await p.click('.menu-card[data-id="1"]');await p.waitForTimeout(400);const c2=await cart(p);
 fs.writeFileSync(EV+'win_123.json',JSON.stringify({at:ict(),dialog:d,visible:vis,cartAfterOk:c1,cartAfterKaprao:c2},null,1));
 const text=(d.text||'')+' '+vis.join(' ');const thai=/ไม่พร้อม/.test(text)&&/ชั่วคราว/.test(text)&&!RAW.test(text);const mentionsGroup=/น้ำ\/แห้ง/.test(text);
 const okDis=d.open?(d.okDisabled===true||d.okDisabled===null):true;
 const ok=thai&&okDis&&c1.lines.filter(l=>l.id===4).length===0&&c2.lines.some(l=>l.id===1&&l.qty===1);
 rec('UC06-123',ok?'Pass':'Fail','DB จริง (น้ำ/แห้ง ปิดทั้ง 2): dialog แจ้งไม่พร้อมใช้งานชั่วคราว (ไทย ไม่ดิบ) · ปุ่มยืนยันใช้ไม่ได้ · ไม่มีบรรทัดก๋วยเตี๋ยว · กะเพรายังเพิ่มได้',`dialog open=${d.open} okDisabled=${d.okDisabled} okText=${d.okText} groups=${JSON.stringify(d.groups?.map(g=>[g.name,g.opts.length]))} text="${(d.text||'').replace(/\s+/g,' ').slice(0,300)}" · visible=${JSON.stringify(vis).slice(0,300)} · ข้อความระบุกลุ่ม "น้ำ/แห้ง"=${mentionsGroup} · noodle lines after ok=${c1.lines.filter(l=>l.id===4).length} · after กะเพรา=${cstr(c2)}`,'win_123_dialog_soup_unavailable.png')});
await T('UC06-124',async()=>{const b=await myOrders(tA);const r1=await rpc(tA,[{menu_item_id:4,qty:1,option_ids:[1,7]}]);const r2=await rpc(tA,[{menu_item_id:4,qty:1,option_ids:[1,8]}]);const m=await myOrders(tA);
 for(const r of [r1,r2])if(typeof r.json==='string')addMock(process.env.DRY?'DRY_124':'UNEXPECTED_124',r.json);const r3=await rpc(tA,[{menu_item_id:1,qty:1}]);const id=typeof r3.json==='string'?r3.json:null;if(id)addMock(process.env.DRY?'DRY_KW2':'KW2',id);
 const g=r=>r.status>=400&&/[\u0E00-\u0E7F]/.test(r.json?.message||'')&&!RAW.test((r.json?.message||'')+(r.json?.hint||''))&&!/น้ำ|แห้ง|เส้นเล็ก/.test(r.json?.message||'');
 rec('UC06-124',g(r1)&&g(r2)&&m.length===b.length&&id?'Pass':'Fail','DB จริง: [N1,S1] และ [N1,S2] ปฏิเสธ (R,G) · กะเพราสั่งได้',`[1,7]: HTTP ${r1.status} "${r1.json?.message}" det=${r1.json?.details} · [1,8]: HTTP ${r2.status} "${r2.json?.message}" det=${r2.json?.details} · rowsSame=${m.length===b.length} · กะเพรา: ${id?'สำเร็จ '+id:r3.text.slice(0,120)}`)});
flag('b_done',String(Date.now()-T0));console.log('b_done',(Date.now()-T0)/1000);
}catch(e){console.log('WINDOW ERROR',e.message);flag('error',e.message)}
save(EV+(process.env.DRY?'window_dryrun.json':'window.json'));fs.writeFileSync(EV+(process.env.DRY?'window_dryrun_blocked.json':'window_blocked.json'),JSON.stringify(blocked));await browser.close();
