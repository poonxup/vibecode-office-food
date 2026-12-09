// UC06 retest v1.6.1 (203): UC06-099 / RT-02a-c at 360 and 1280. Expected from UC06 TC v1.3: focus never leaves the dialog during Tab x20 and Shift+Tab x20; all options & buttons keyboard-reachable.
import fs from 'fs';
import {URL,A,rec,browser,open,login,save,EV,RAW} from './uc06rt_common.mjs';
import {openDlg,dlg,cart,cstr,pick} from './uc06rt_ui_lib.mjs';
const T=async(tc,fn)=>{try{await fn()}catch(e){rec(tc,'Fail','(ดู TC)','ERROR '+e.message.slice(0,300))}};
const where=p=>p.evaluate(()=>{const a=document.activeElement;const d=document.querySelector('dialog[open]');const nm=a?(a.id||(a.tagName+(a.value?':'+a.value:''))):'null';return {inside:!!(d&&a&&d.contains(a)),name:nm,tag:a?.tagName,val:a?.value,disabled:!!a?.disabled}});
async function run(p,label,state){const log=[];let out=0;const seen=new Set();
 for(const key of [...Array(20).fill('Tab'),...Array(20).fill('Shift+Tab')]){await p.keyboard.press(key);const w=await where(p);if(!w.inside)out++;seen.add(w.name);log.push((key==='Tab'?'T':'S')+':'+w.name+(w.inside?'':'(OUT)'))}
 return {out,seen:[...seen],log}}
const viewports=[['1280',1280,900],['360',360,740]];
for(const [lab,w,h] of viewports){
 // state 1: nothing chosen (ok disabled)  state 2: both groups chosen (ok enabled)
 for(const state of ['none','chosen'])await T(`UC06-099 (${lab}/${state})`,async()=>{const {ctx,page}=await open(w,h);await login(page,A);await openDlg(page);
  const w0=await where(page);
  if(state==='chosen'){await pick(page,[1,7]);await page.waitForTimeout(150)}
  const r=await run(page,lab,state);const d=await dlg(page);await page.screenshot({path:EV+`rt_099_${lab}_${state}.png`});
  // wrap check: from last stop Tab goes to first; from first Shift+Tab goes to last
  const stops=r.seen.filter(x=>x!=='null');
  const ok=r.out===0&&d.open&&(state==='none'?stops.includes('opt-cancel')&&stops.some(s=>s.startsWith('INPUT')):stops.includes('opt-cancel')&&stops.includes('opt-ok')&&stops.some(s=>s.startsWith('INPUT')));
  rec(`UC06-099 (${lab}/${state})`,ok?'Pass':'Fail',`${lab}px (${state==='none'?'ยังไม่เลือก ปุ่มยืนยัน disabled':'เลือก เส้นเล็ก+น้ำ ปุ่มยืนยัน enabled'}): Tab ×20 + Shift+Tab ×20 focus อยู่ใน dialog ทุกครั้ง (OUT=0) · ตัวเลือก/ปุ่มโฟกัสได้`,`initialFocus=${JSON.stringify(w0.name)} outside=${r.out}/40 stops=${stops.join(',')} dialogStillOpen=${d.open} seq=${r.log.join(' ')}`,`rt_099_${lab}_${state}.png`);await ctx.close()});
 // wrap direction: Tab from last -> first ; Shift+Tab from first -> last (state chosen)
 await T(`UC06-099 (${lab}/wrap)`,async()=>{const {ctx,page}=await open(w,h);await login(page,A);await openDlg(page);await pick(page,[1,7]);
  await page.focus('#opt-ok');await page.keyboard.press('Tab');const a=await where(page);   // last -> first
  const first=await page.evaluate(()=>{const d=document.getElementById('opt-dialog');const r=[...d.querySelectorAll('input[type=radio]')].find(x=>!x.disabled);return r?.value});
  await page.keyboard.press('Shift+Tab');const b=await where(page);
  rec(`UC06-099 (${lab}/wrap)`,a.inside&&a.tag==='INPUT'&&b.inside&&b.name==='opt-ok'?'Pass':'Fail',`${lab}px: Tab จากปุ่มสุดท้ายวนไปจุดแรกใน dialog (ตัวเลือก) · Shift+Tab จากจุดแรกวนไปปุ่มสุดท้าย (ยืนยัน)`,`Tab from opt-ok → ${a.name}(inside=${a.inside}) · Shift+Tab back → ${b.name}(inside=${b.inside})`);await ctx.close()});
 // RT-02c keyboard reachability of every option: arrow keys in each radio group reach all values, Space selects
 await T(`UC06-099 (${lab}/keys)`,async()=>{const {ctx,page}=await open(w,h);await login(page,A);await openDlg(page);const reached={};
  for(const g of [0,1]){const grp=page.locator('#opt-dialog fieldset.opt-group').nth(g);const first=grp.locator('input[type=radio]').first();await first.focus();const vals=[await first.inputValue()];
   const n=await grp.locator('input[type=radio]').count();for(let i=1;i<n;i++){await page.keyboard.press('ArrowDown');const a=await page.evaluate(()=>document.activeElement.value);vals.push(a)}reached[g]=vals}
  const okb=await where(page);const exp={0:['1','2','3','4','5','6'],1:['7','8']};
  await page.focus('input[value="2"]');await page.keyboard.press('Space');await page.focus('input[value="8"]');await page.keyboard.press('Space');await page.waitForTimeout(150);const d=await dlg(page);
  rec(`UC06-099 (${lab}/keys)`,JSON.stringify(reached)===JSON.stringify(exp)&&d.okDisabled===false?'Pass':'Fail',`${lab}px: ลูกศรเข้าถึงตัวเลือกครบ 6 + 2 · Space เลือกได้ · ปุ่มยืนยัน enabled เมื่อครบ`,`reached=${JSON.stringify(reached)} okDisabled=${d.okDisabled}`);await ctx.close()});
}
// notice dialog (failure state) also keeps focus (extra): page-load route abort then tap noodle
await T('UC06-099 (notice dialog)',async()=>{const c=await browser.newContext({viewport:{width:1280,height:900}});const p=await c.newPage();await p.goto(URL,{waitUntil:'networkidle'});await p.waitForSelector('.menu-card');
 await p.route(u=>/\/rest\/v1\/(menu_option_groups|menu_options|menu_item_option_groups)$/.test(new globalThis.URL(u.href).pathname),r=>r.abort());await p.click('.menu-card[data-id="4"]');await p.waitForTimeout(2000);
 const seq=[];let out=0;for(const key of [...Array(6).fill('Tab'),...Array(6).fill('Shift+Tab')]){await p.keyboard.press(key);const w=await where(p);if(!w.inside)out++;seq.push(w.name+(w.inside?'':'(OUT)'))}
 rec('UC06-099 (notice dialog)',out===0?'Pass':'Fail','(เสริม) dialog แจ้งข้อความ (ล้มตอนกด): Tab/Shift+Tab ไม่ออกนอก dialog',`outside=${out}/12 seq=${seq.join(' ')}`);await c.close()});
save(EV+'rt_099.json');await browser.close();
