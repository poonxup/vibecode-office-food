// UC06 Run 1 (203): UI part 2 — AC2 load-error (013), AC10 history (086–089, 093), AC11 (095–103, 105), AC12 history of baseline bills (108/109), 079 post-restore.
import fs from 'fs';
import {URL,SB,K,A,B,rec,ict,token,browser,open,login,save,EV,rest,RAW,allConsole,extReq} from './uc06rt_common.mjs';
import {mocks,items,openDlg,pick,dlg,addNoodle,cart,cstr,reload} from './uc06rt_ui_lib.mjs';
const M=mocks();const tA=await token(A);
const T=async(tc,fn)=>{try{await fn()}catch(e){rec(tc,'Fail','(ดู TC)','ERROR '+e.message.slice(0,300))}};
const empty=c=>c.lines.length===0&&c.qty==='0 ชิ้น';
const detail=async(p,id)=>{await p.evaluate(i=>{location.hash='#order/'+i},id);await p.waitForSelector('#history-detail:not([hidden]) .detail-line',{timeout:15000});await p.waitForTimeout(400);
 return p.evaluate(()=>{const d=document.getElementById('history-detail');return {lines:[...d.querySelectorAll('.detail-line')].map(l=>({name:l.querySelector('.detail-name')?.firstChild?.textContent.trim(),nameFull:l.querySelector('.detail-name')?.textContent.trim(),opts:l.querySelector('[class*=opt]')?.textContent.trim()??null,optsCEC:l.querySelector('[class*=opt]')?.childElementCount??null,calc:l.querySelector('.detail-calc')?.textContent.replace(/\s+/g,' ').trim(),total:l.querySelector('.detail-total')?.textContent.trim(),text:l.innerText.replace(/\s+/g,' ').trim()})),grand:d.querySelector('.detail-grand b')?.textContent.trim(),ox:document.documentElement.scrollWidth>document.documentElement.clientWidth,html:d.innerHTML.slice(0,1500)}})};
let {ctx,page}=await open(1280,900);await login(page,A);
await T('UC06-088',async()=>{const d=await detail(page,M.K03);await page.screenshot({path:EV+'ui_088_K03_detail.png',fullPage:true});const o=d.lines.map(l=>l.opts);
 rec('UC06-088',d.lines.length===12&&new Set(o).size===12&&o.every(x=>/^(เส้นเล็ก|เส้นใหญ่|บะหมี่กลม|บะหมี่แบน|วุ้นเส้น|เส้นหมี่) · (น้ำ|แห้ง)$/.test(x||''))&&/^600\.00/.test(d.grand)?'Pass':'Fail','12 บรรทัด คู่ไม่ซ้ำครบ · 600.00',`${o.join(' | ')} · grand=${d.grand}`,'ui_088_K03_detail.png')});
save(EV+'rt_088.json');await browser.close();