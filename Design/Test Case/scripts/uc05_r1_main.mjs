// UC05 Run 1 (203) — main UI + REST suite on Production v1.5.0. Credentials from .env.test (never printed).
import fs from 'fs';
import {URL,SB,K,EV,A,B,ADM,OWNER,rec,results,ict,token,browser,open,login,logout,allConsole,dialogs,save,rest,rpcReport,bkkDate,setProfile} from './uc05_common.mjs';
import {R,MN,fmt,fmtN} from './uc05_expected.mjs';
const OUT='results_uc05_r1_main.json'; if(fs.existsSync(OUT))fs.unlinkSync(OUT);
const snaps={}; const J=(o)=>JSON.stringify(o);
const ANNOUNCED={login:'กรุณาเข้าสู่ระบบก่อนดูรายงาน',forbid:'คุณไม่มีสิทธิ์ดูรายงานนี้ (เฉพาะผู้ดูแลระบบ)',bad:'กรุณาเลือกวันที่ให้ถูกต้อง',order:'วันที่เริ่มต้นต้องไม่เกินวันที่สิ้นสุด',long:'เลือกช่วงวันที่ได้ไม่เกิน 92 วัน (นับรวมวันเริ่มและวันสิ้นสุด)',empty:'ไม่มีคำสั่งซื้อในช่วงวันที่ที่เลือก'};
const RAW=/error|exception|PGRST|42501|sqlstate|permission denied|jwt|undefined|\bnull\b|NaN|\[object|[{}]|function|stack/i;
const thaiOk=t=>!!t&&/[\u0E00-\u0E7F]/.test(t)&&!RAW.test(t);
// ---- menu names for long items (current names = snapshot of E-bills) ----
const mi=await rest('/rest/v1/menu_items?select=id,name&order=id');for(const m of mi.json)if(!MN[m.id])MN[m.id]=m.name;
const WHO={A:['Mock User A',A.e],B:['Mock User B',B.e],O:[OWNER.name,OWNER.email],ADM:[ADM.name0,ADM.e]};
const expRows=(k,who=WHO)=>({c:R[k].c.map(([w,n,t])=>[who[w][0],who[w][1],fmtN(n),fmt(t)]),m:R[k].m.map(([id,q,a,nm])=>[nm||MN[id],fmtN(q),fmt(a)])});
// ---------------- REST ----------------
const tA=await token(A),tB=await token(B),tM=await token(ADM);
const rej=r=>r.status>=400||!(r.json&&(r.json.summary||r.json.by_customer||Array.isArray(r.json)&&r.json.length));
const short=r=>`${r.status} ${r.text.slice(0,220)}`;
const LEAK=/app_admins|auth\.users|from public|PL\/pgSQL|CONTEXT|line \d|select /i;
let x;
x=await rpcReport(null,{p_from:'2026-10-15',p_to:'2026-10-15'});rec('UC05-11',rej(x)?'Pass':'Fail','anon RPC ปฏิเสธ (401/403/permission denied) ไม่มีแถว',short(x));
{const out=[];let ok=true;for(const t of ['app_admins','orders','order_items','profiles']){const r=await rest(`/rest/v1/${t}?select=*`);const pass=r.status>=400||(Array.isArray(r.json)&&r.json.length===0);ok&&=pass;out.push(`${t}: ${short(r)}`)}rec('UC05-12',ok?'Pass':'Fail','anon ไม่ได้ข้อมูล (401/403 หรือ [])',out.join(' | '))}
{const r1=await rpcReport(tA,{p_from:'2026-10-15',p_to:'2026-10-15'}),r7=await rpcReport(tA,{p_from:'2026-10-15',p_to:'2027-01-14'});rec('UC05-13',rej(r1)&&rej(r7)?'Pass':'Fail','A เรียก RPC R1/R7 ถูกปฏิเสธ ไม่ได้แถว',`R1: ${short(r1)} | R7: ${short(r7)}`)}
{const r=await rpcReport(tB,{p_from:'2026-10-15',p_to:'2026-10-15'});rec('UC05-14',rej(r)?'Pass':'Fail','B เรียก RPC R1 ถูกปฏิเสธ',short(r))}
{const a=await rpcReport(tA,{p_from:'2026-10-15',p_to:'2026-10-15',is_admin:true}),b=await rpcReport(tA,{p_from:'2026-10-15',p_to:'2026-10-15',user_id:ADM.id}),c=await rest('/rest/v1/rpc/is_admin',{method:'POST',tok:tA,body:{}});
 rec('UC05-15',rej(a)&&rej(b)?'Pass':'Fail','พารามิเตอร์ปลอมสิทธิ์ไม่ได้ผล ไม่มีข้อมูล',`is_admin=true: ${short(a)} | user_id=ADM: ${short(b)} | (info) A is_admin(): ${short(c)}`)}
{const out=[];let ok=true;for(const [n,tok] of [['A',tA],['B',tB],['anon',null]]){
  const p=await rest('/rest/v1/app_admins',{method:'POST',tok,body:{user_id:A.id,note:'203 attack'},headers:{Prefer:'return=representation'}});
  const u=await rest(`/rest/v1/app_admins?user_id=eq.${ADM.id}`,{method:'PATCH',tok,body:{note:'203 attack'},headers:{Prefer:'return=representation'}});
  const d=await rest(`/rest/v1/app_admins?user_id=eq.${ADM.id}`,{method:'DELETE',tok,headers:{Prefer:'return=representation'}});
  for(const [op,r] of [['POST',p],['PATCH',u],['DELETE',d]]){const pass=r.status>=400||(Array.isArray(r.json)&&r.json.length===0);ok&&=pass;out.push(`${n} ${op}: ${short(r)}`)}}
 rec('UC05-16',ok?'Pass (REST) — นับแถว app_admins ด้วย SQL หลังรัน':'Fail','POST/PATCH/DELETE app_admins ถูกปฏิเสธ; จำนวนแถวไม่เปลี่ยน',out.join(' | '))}
{const out=[];let ok=true;for(const [n,tok] of [['A',tA],['B',tB],['ADM',tM]]){const r=await rest('/rest/v1/app_admins?select=*',{tok});const pass=r.status>=400||(Array.isArray(r.json)&&r.json.length===0);if(n!=='ADM')ok&&=pass;out.push(`${n}: ${short(r)}`)}rec('UC05-17',ok?'Pass':'Fail','A/B GET app_admins ไม่ได้รายชื่อ (ปฏิเสธหรือ [])',out.join(' | ')+' (ADM แสดงเพื่อข้อมูล)')}
{const o=await rest('/rest/v1/orders?select=*',{tok:tA}),i=await rest('/rest/v1/order_items?select=*',{tok:tA}),p=await rest('/rest/v1/profiles?select=*',{tok:tA}),an=await rest('/rest/v1/orders?select=*');
 const oids=new Set((o.json||[]).map(r=>r.id));const okO=Array.isArray(o.json)&&o.json.length===11&&o.json.every(r=>r.user_id===A.id);const okI=Array.isArray(i.json)&&i.json.length>0&&i.json.every(r=>oids.has(r.order_id));const okP=Array.isArray(p.json)&&p.json.length===1&&p.json[0].id===A.id;const okAn=an.status===401;
 rec('UC05-19',okO&&okI&&okP&&okAn?'Pass':'Fail','A เห็นเฉพาะบิล A (2 เดิม + 9 mock = 11), items/profiles ของ A; anon 401',`orders ${o.status} n=${o.json?.length} allA=${o.json?.every?.(r=>r.user_id===A.id)} | items ${i.status} n=${i.json?.length} allInA=${okI} | profiles ${p.status} n=${p.json?.length} | anon orders ${short(an)}`)}
// admin RPC
const cmpRpc=(k,j)=>{const e=R[k],d=[];if(!j||!j.summary)return ['no summary'];const s=j.summary;if(Number(s.bill_count)!==e.s[0]||Number(s.customer_count)!==e.s[1]||Number(s.total_amount)!==e.s[2])d.push('summary '+J(s));
 const ce=e.c.map(([w,n,t])=>[WHO[w][1],n,t]),ca=(j.by_customer||[]).map(c=>[c.email,Number(c.bill_count),Number(c.total_amount)]);if(J(ce)!==J(ca))d.push('cust '+J(ca));
 const me=e.m.map(([id,q,a,nm])=>[nm||MN[id],q,a]),ma=(j.by_menu||[]).map(m=>[m.name,Number(m.total_qty),Number(m.total_amount)]);if(J(me)!==J(ma))d.push('menu '+J(ma));return d};
{const r=await rpcReport(tM,{p_from:'2026-10-15',p_to:'2026-10-15'});const d=r.status===200?cmpRpc('R1',r.json):['status '+r.status];snaps.rpcR1=r.json;rec('UC05-20',d.length?'Fail':'Pass','admin RPC R1 = 3/2/310.00 + ตารางตามค่าคาดหวัง',d.length?d.join('; '):`200 summary=${J(r.json.summary)} keys=${Object.keys(r.json)}`)}
{const r=await rpcReport(tM,{p_from:'2026-10-16',p_to:'2026-10-15'});rec('UC05-39',rej(r)?'Pass':'Fail','RPC from>to ปฏิเสธเอง ไม่คืนข้อมูล',short(r))}
{const r=await rpcReport(tM,{p_from:'2026-10-15',p_to:'2027-01-14'});const d=r.status===200?cmpRpc('R7',r.json):['status '+r.status];snaps.rpcR7=r.json;rec('UC05-41',d.length?'Fail':'Pass','RPC R7 (92 วัน) ผ่าน ได้ 15/4/3,989.75 ตรงตาราง',d.length?d.join('; '):`200 summary=${J(r.json.summary)}`)}
{const r=await rpcReport(tM,{p_from:'2026-10-15',p_to:'2027-01-15'});rec('UC05-43',rej(r)?'Pass':'Fail','RPC R8 (93 วัน) ปฏิเสธเอง',short(r))}
{const cases=[[null,'2026-10-15'],['2026-10-15',null],['','2026-10-15'],['2026-10-15',''],['2026-13-01','2026-10-15'],['2026-10-15','2026-13-01'],['abc','2026-10-15'],['2026-10-15','abc'],['15/10/2026','2026-10-15'],['2026-10-15','15/10/2026']];const out=[];let ok=true;
 for(const [f,t] of cases){const r=await rpcReport(tM,{p_from:f,p_to:t});const pass=rej(r)&&!LEAK.test(r.text);ok&&=pass;out.push(`(${J(f)},${J(t)}) ${short(r)}${pass?'':' <<'}`)}
 rec('UC05-45',ok?'Pass':'Fail','RPC null/ว่าง/2026-13-01/abc/15/10/2026 ปฏิเสธ ไม่เผยข้อมูลภายใน ไม่คืนข้อมูล',out.join(' | '))}
fs.writeFileSync(EV+'rest_rpc_samples.json',J({rpcR1:snaps.rpcR1,rpcR7:snaps.rpcR7}));
// ---------------- UI helpers ----------------
const BUSY=['กำลังตรวจสอบสิทธิ์...','กำลังโหลดรายงาน...'];
function track(page){page.__rpc=0;page.on('request',r=>{if(r.url().includes('/rest/v1/rpc/admin_order_report'))page.__rpc++});}
async function settle(page){await page.waitForFunction(B=>{const m=document.getElementById('report-msg');const b=document.getElementById('report-submit');return m&&!B.includes(m.textContent)&&!(b&&b.disabled)},BUSY,{timeout:20000});await page.waitForTimeout(300)}
async function showBtn(page){if(!(await page.isVisible('#btn-report'))&&await page.isVisible('#user-menu-toggle'))await page.click('#user-menu-toggle')}
async function openReport(page){await page.waitForTimeout(1500);await showBtn(page);await page.click('#btn-report');await page.waitForSelector('#report:not([hidden])');await settle(page)}
const snap=p=>p.evaluate(()=>{const $=id=>document.getElementById(id);const rows=id=>{const t=$(id);return t?[...t.querySelectorAll('tbody tr')].map(tr=>[...tr.children].map(td=>td.textContent)):null};const body=$('report-body');
 const cells=[...document.querySelectorAll('#report-body td, #report-body th, #report-body b, #report-range')];
 return {msg:{text:$('report-msg').textContent,hidden:$('report-msg').hidden,cls:$('report-msg').className},panelHidden:$('report').hidden,formHidden:$('report-form').hidden,from:$('report-from').value,to:$('report-to').value,
  range:$('report-range')?.textContent??null,bill:$('report-bill-count')?.textContent??null,cust:$('report-customer-count')?.textContent??null,total:$('report-total-amount')?.textContent??null,
  custRows:rows('report-by-customer'),menuRows:rows('report-by-menu'),heads:[...document.querySelectorAll('#report-body th')].map(t=>t.textContent),captions:[...document.querySelectorAll('#report-body caption')].map(t=>t.textContent),
  tables:document.querySelectorAll('.report-table').length,bodyKids:body.childElementCount,cellChildEls:cells.reduce((a,c)=>a+c.childElementCount,0),img:body.querySelectorAll('img').length,svg:body.querySelectorAll('svg').length,pwn:window.__pwn,hash:location.hash,
  btnReport:!!$('btn-report')&&!$('btn-report').hidden,text:document.body.innerText}});
async function runRange(page,f,t,{expectRpc=true,key=null}={}){await page.fill('#report-from',f);await page.fill('#report-to',t);const before=page.__rpc;
 if(expectRpc){const w=page.waitForResponse(r=>r.url().includes('/rest/v1/rpc/admin_order_report'),{timeout:20000});await page.click('#report-submit');await w}else{await page.click('#report-submit');await page.waitForTimeout(1500)}
 await settle(page);const s=await snap(page);s.rpcCalls=page.__rpc-before;s.at=ict();if(key){snaps[key]=s}return s}
const AMT=/^\d{1,3}(,\d{3})*\.\d{2}$/;
function cmpUI(k,s,who=WHO){const e=R[k],d=[];const er=expRows(k,who);
 if(s.bill!==fmtN(e.s[0]))d.push(`bills ${s.bill}`);if(s.cust!==fmtN(e.s[1]))d.push(`customers ${s.cust}`);
 const tn=(s.total||'').replace(/\s*(บาท|฿)\s*/g,'').trim();if(tn!==fmt(e.s[2]))d.push(`total ${s.total}`);
 if(e.c.length){if(J(s.custRows)!==J(er.c))d.push('custRows '+J(s.custRows))}else if(s.custRows&&s.custRows.length)d.push('custRows not empty');
 if(e.m.length){if(J(s.menuRows)!==J(er.m))d.push('menuRows '+J(s.menuRows))}else if(s.menuRows&&s.menuRows.length)d.push('menuRows not empty');
 for(const r of [...(s.custRows||[]).map(r=>r.slice(3)),...(s.menuRows||[]).map(r=>r.slice(2))])for(const a of r)if(!AMT.test(a))d.push('BA-C1 '+a);
 if(s.cellChildEls)d.push('cell child elements '+s.cellChildEls);if(/\b(undefined|NaN)\b|\[object/.test(J([s.custRows,s.menuRows])))d.push('bad token');return d}
const shot=(p,n)=>p.screenshot({path:EV+n,fullPage:true});
const noData=s=>!s.bill&&!s.custRows&&!s.menuRows&&s.tables===0&&s.bodyKids===0;
// ---------------- version / footer ----------------
let {ctx:cM,page:pM}=await open(1280,900);track(pM);
{const v=await pM.textContent('#app-version');const cfg=await (await fetch(URL+'js/config.js')).text();const repo=fs.readFileSync('../js/config.js','utf8');const files=['index.html','js/app.js','js/report.js','js/report-view.js','js/config.js','styles.css'];const mism=[];for(const f of files){const a=await (await fetch(URL+f)).text();const b=fs.readFileSync('../'+f,'utf8');if(a!==b)mism.push(f)}
 rec('UC05-65',/1\.5\.0/.test(v)&&/APP_VERSION = "1\.5\.0"/.test(cfg)&&cfg===repo&&!mism.length?'Pass':'Fail','footer/APP_VERSION 1.5.0; ไฟล์ที่ serve ตรง repo commit 8ec2c92',`footer="${v}" · served config APP_VERSION 1.5.0=${/1\.5\.0/.test(cfg)} · files differ: ${mism.join(',')||'none'} (ตรวจทั้งชุดรวม vendor/* แล้วเมื่อ 14:59 ICT)`)}
// ---------------- admin main context ----------------
await login(pM,ADM);await pM.waitForTimeout(1500);
{const vis=await pM.isVisible('#btn-report');const txt=vis?await pM.textContent('#btn-report'):'';await shot(pM,'01_admin_header.png');rec('UC05-01',vis&&/รายงาน/.test(txt)?'Pass':'Fail','mock admin เห็นลิงก์/เมนู รายงาน',`#btn-report visible=${vis} text="${txt}"`,'01_admin_header.png')}
await openReport(pM);let s0=await snap(pM);s0.rpcCalls=pM.__rpc;snaps.first=s0;await shot(pM,'02_report_default.png');
const today=bkkDate();
{const d=[];if(s0.formHidden)d.push('form hidden');if(!(await pM.isVisible('#report-from'))||!(await pM.isVisible('#report-to')))d.push('date inputs not visible');if(s0.bill==null||s0.cust==null||s0.total==null)d.push('summary missing');
 const s1=await runRange(pM,R.R1.f,R.R1.t,{key:'R1'});if(!s1.custRows||!s1.menuRows)d.push('tables missing');await shot(pM,'02_report_R1.png');
 rec('UC05-02',d.length?'Fail':'Pass','เปิดหน้ารายงานได้ มีช่องจาก–ถึงวันที่ สรุป 3 ค่า ตารางลูกค้า ตารางเมนู',d.length?d.join('; '):`hash=${s0.hash} · inputs ok · summary(default)=${s0.bill}/${s0.cust}/${s0.total} · R1 tables: cust ${s1.custRows.length} rows, menu ${s1.menuRows.length} rows · headers=${J(s1.heads)}`,'02_report_default.png,02_report_R1.png')}
{const ok=s0.from===today&&s0.to===today&&s0.bill==='0'&&s0.cust==='0'&&/^0\.00/.test(s0.total||'')&&thaiOk(s0.msg.text)&&!s0.custRows&&!s0.menuRows;
 rec('UC05-21',ok?'Pass':'Fail',`ค่าเริ่มต้น จาก=ถึง=วันนี้ไทย ${today}; วันนี้ไม่มีบิล → 0/0/0.00 + สถานะว่าง`,`from=${s0.from} to=${s0.to} · ${s0.bill}/${s0.cust}/${s0.total} · msg="${s0.msg.text}" (announced match=${s0.msg.text===ANNOUNCED.empty}) · rpc calls=${s0.rpcCalls}`,'02_report_default.png')}
// R1 detail
const s1=snaps.R1;{const d=cmpUI('R1',s1);
 rec('UC05-23',(s1.bill==='3'&&s1.cust==='2'&&(s1.total||'').includes('310.00'))?'Pass':'Fail','R1 สรุป 3 / 2 / 310.00',`${s1.bill}/${s1.cust}/${s1.total}`,'02_report_R1.png');
 rec('UC05-24',J(s1.custRows)===J(expRows('R1').c)?'Pass':'Fail','R1 ลูกค้า: Mock User A (2, 170.00), Mock User B (1, 140.00) ชื่อ/อีเมลตรงบัญชี',J(s1.custRows),'02_report_R1.png');
 rec('UC05-25',J(s1.menuRows)===J(expRows('R1').m)?'Pass':'Fail','R1 เมนู: ผัดไทยกุ้งสด 2/140.00 · กะเพรา 1/55.00 · ข้าวผัดกุ้ง 1/65.00 · ก๋วยเตี๋ยวเรือ 1/50.00',J(s1.menuRows),'02_report_R1.png');
 const aRow=(s1.custRows||[]).find(r=>r[1]===A.e)||[];
 rec('UC05-32',aRow[3]==='170.00'&&s1.bill==='3'?'Pass':'Fail','M02 (10-15 00:00:00 ไทย) ถูกนับ: A = M02 55 + M04 115 = 170.00',`A row=${J(aRow)} · bills=${s1.bill}`,'02_report_R1.png');
 rec('UC05-33',aRow[2]==='2'&&aRow[3]==='170.00'&&(s1.menuRows||[]).some(r=>r[0]===MN[4])?'Pass':'Fail','M04 (23:59:59.999) ถูกนับ: A 2 บิล, ก๋วยเตี๋ยวเรืออยู่ในตาราง',`A row=${J(aRow)} · menu has ก๋วยเตี๋ยวเรือ=${(s1.menuRows||[]).some(r=>r[0]===MN[4])}`,'02_report_R1.png');
 rec('UC05-34',!(s1.menuRows||[]).some(r=>r[0]===MN[5])&&!(s1.custRows||[]).some(r=>r[1]===B.e&&r[2]!=='1')?'Pass':'Fail','M05 (10-16 00:00:00) ไม่ถูกนับ: ไม่มีส้มตำ, B 1 บิล',`menu ส้มตำ=${(s1.menuRows||[]).some(r=>r[0]===MN[5])} · B row=${J((s1.custRows||[]).find(r=>r[1]===B.e))}`,'02_report_R1.png');
 rec('UC05-35',!(s1.menuRows||[]).some(r=>r[0]===MN[2]&&r[1]!=='1')&&aRow[2]==='2'?'Pass':'Fail','M01 (10-14 23:59:59) ไม่ถูกนับ: ข้าวผัดกุ้ง 1 (จาก M04 เท่านั้น), A 2 บิล',`ข้าวผัดกุ้ง row=${J((s1.menuRows||[]).find(r=>r[0]===MN[2]))} · A bills=${aRow[2]}`,'02_report_R1.png');
 rec('UC05-37',s1.bill==='3'&&s1.cust==='2'&&(s1.total||'').includes('310.00')&&!d.length?'Pass':'Fail','R1 = 3 / 2 / 310.00 (M04 นับ, M05 ไม่นับ; 4/2/401.00 = Fail)',d.length?d.join('; '):`${s1.bill}/${s1.cust}/${s1.total}`,'02_report_R1.png');
 rec('UC05-53',d.length===0&&!(s1.menuRows||[]).some(r=>r[0]===MN[6])&&((s1.menuRows||[]).find(r=>r[0]===MN[1])||[])[1]==='1'?'Pass':'Fail','M06 cancelled ไม่นับ: 3/2/310.00, A 2 บิล, กะเพรา 1, ไม่มีไก่ทอด',`${s1.bill}/${s1.cust}/${s1.total} · กะเพรา=${J((s1.menuRows||[]).find(r=>r[0]===MN[1]))} · ไก่ทอด row=${(s1.menuRows||[]).some(r=>r[0]===MN[6])}`,'02_report_R1.png')}
// other ranges
const rr={};for(const k of ['R2','R3','R4','R5','R9','R10','D16','R6','R7','R11','R12']){rr[k]=await runRange(pM,R[k].f,R[k].t,{key:k});rr[k].diff=cmpUI(k,rr[k]);await shot(pM,`ui_${k}.png`)}
rr.R1=s1;rr.R1.diff=cmpUI('R1',s1);
{const s=rr.R2;const a=(s.custRows||[]).filter(r=>r[1]===A.e);rec('UC05-26',a.length===1&&a[0][2]==='3'&&a[0][3]==='235.00'?'Pass':'Fail','R2: A แถวเดียว 3 บิล 235.00',J(s.custRows),'ui_R2.png');
 const m2=(s.menuRows||[]).filter(r=>r[0]===MN[2]),m3=(s.menuRows||[]).find(r=>r[0]===MN[3]);rec('UC05-27',m2.length===1&&m2[0][1]==='2'&&m2[0][2]==='130.00'&&m3&&m3[1]==='2'&&m3[2]==='140.00'?'Pass':'Fail','R2: ข้าวผัดกุ้ง 2 = 130.00 แถวเดียว; ผัดไทยกุ้งสด 2 = 140.00',J(s.menuRows),'ui_R2.png')}
{const ks=['R3','R4','R5','R9','R10'];const bad=ks.filter(k=>rr[k].diff.length);rec('UC05-28',bad.length?'Fail':'Pass','R3, R4, R5, R9, R10 ตรงค่าคาดหวังทุกค่า (และตรง SQL อ้างอิง)',bad.length?bad.map(k=>k+': '+rr[k].diff.join('; ')).join(' | '):ks.map(k=>`${k} ${rr[k].bill}/${rr[k].cust}/${rr[k].total}`).join(' · '),ks.map(k=>`ui_${k}.png`).join(','))}
{const num=s=>Number(String(s||'0').replace(/[^\d.]/g,''));const out=[];let ok=true;for(const k of ['R1','R2','R3','R4','R5','R9','R10','D16','R6','R7','R11','R12']){const s=rr[k];const t=num(s.total),c=(s.custRows||[]).reduce((a,r)=>a+num(r[3]),0),m=(s.menuRows||[]).reduce((a,r)=>a+num(r[2]),0);const pass=Math.abs(t-c)<0.001&&Math.abs(t-m)<0.001;ok&&=pass;out.push(`${k} ${t.toFixed(2)}=${c.toFixed(2)}=${m.toFixed(2)}${pass?'':' <<'}`)}rec('UC05-29',ok?'Pass':'Fail','ยอดสรุป = Σ ลูกค้า = Σ เมนู ทุกช่วง',out.join(' · '))}
{const s=rr.R5;const six=(s.menuRows||[]).filter(r=>/ไก่ทอด/.test(r[0]));rec('UC05-30',six.length===1&&six[0][0]==='ไก่ทอด (snapshot ใหม่)'&&six[0][1]==='2'&&six[0][2]==='179.50'?'Pass':'Fail','R5 เมนู 6 แถวเดียว ชื่อ "ไก่ทอด (snapshot ใหม่)" 2 / 179.50',J(six),'ui_R5.png')}
{const s=rr.D16;rec('UC05-36',!s.diff.length?'Pass':'Fail','10-16→10-16: 1/1/91.00 · B 1/91.00 · ส้มตำ 2/91.00',s.diff.length?s.diff.join('; '):`${s.bill}/${s.cust}/${s.total} ${J(s.custRows)} ${J(s.menuRows)}`,'ui_D16.png')}
{const s=rr.R6;const ok=s.bill==='0'&&s.cust==='0'&&/^0\.00/.test(s.total||'')&&!s.custRows&&!s.menuRows&&thaiOk(s.msg.text)&&!s.msg.hidden&&!/is-error/.test(s.msg.cls);
 rec('UC05-47',ok?'Pass':'Fail','R6: สถานะว่างภาษาไทย; 0/0/0.00; ไม่มีแถว; ไม่ใช่ error ดิบ (ข้อ 9)',`${s.bill}/${s.cust}/${s.total} · tables=${s.tables} · msg="${s.msg.text}" cls=${s.msg.cls} · Info: ตรงถ้อยคำประกาศ=${s.msg.text===ANNOUNCED.empty}`,'ui_R6.png')}
{const s=rr.R7;rec('UC05-40',!s.diff.length?'Pass':'Fail','UI R7 (92 วันรวมปลาย) ผ่าน 15 / 4 / 3,989.75 + ตารางตามค่าคาดหวัง',s.diff.length?s.diff.join('; '):`${s.bill}/${s.cust}/${s.total} · rpc=${s.rpcCalls}`,'ui_R7.png')}
{const okR1=!rr.R1.diff.length,okR5=!rr.R5.diff.length;rec('UC05-46',okR1&&okR5?'Pass':'Fail','from = to (R1, R5) ผ่านเป็น 1 วัน',`R1 ${rr.R1.bill}/${rr.R1.cust}/${rr.R1.total} · R5 ${rr.R5.bill}/${rr.R5.cust}/${rr.R5.total}`,'02_report_R1.png,ui_R5.png')}
{const ks=['R4','R7','R10'];const bad=ks.filter(k=>J(rr[k].custRows)!==J(expRows(k).c));rec('UC05-48',bad.length?'Fail':'Pass','ลูกค้าเรียงยอดมาก→น้อย; เท่ากันเรียงอีเมล A→Z (R4, R7, R10)',bad.length?bad.map(k=>k+' '+J(rr[k].custRows)).join(' | '):ks.map(k=>k+': '+rr[k].custRows.map(r=>r[1].split('@')[0]+' '+r[3]).join(' > ')).join(' · '),'ui_R4.png,ui_R7.png,ui_R10.png')}
{const ks=['R5','R7'];const bad=ks.filter(k=>J(rr[k].menuRows)!==J(expRows(k).m));rec('UC05-49',bad.length?'Fail':'Pass','เมนูเรียงจำนวนมาก→น้อย; เท่ากันเรียง menu_item_id น้อย→มาก · R5: 8·3·6·9 · R7: 3·1·8·4·5·6·9·10·2·7 (คำตัดสิน 201 14:53)',bad.length?bad.map(k=>k+' '+J(rr[k].menuRows)).join(' | '):ks.map(k=>k+': '+rr[k].menuRows.map(r=>r[0].slice(0,12)+' '+r[1]).join(' > ')).join(' · '),'ui_R5.png,ui_R7.png')}
{const all=[];for(const k in rr){for(const r of rr[k].custRows||[])all.push(r[3]);for(const r of rr[k].menuRows||[])all.push(r[2])}const bad=all.filter(a=>!AMT.test(a));const has=v=>all.includes(v)||Object.values(rr).some(s=>(s.total||'').includes(v));
 const need=['2,500.00','2,656.50','3,056.25','3.00'];const miss=need.filter(v=>!has(v));const tot7=rr.R7.total,tot6=rr.R6.total;
 rec('UC05-50',!bad.length&&!miss.length&&/3,989\.75/.test(tot7)&&/^0\.00/.test(tot6)?'Pass':'Fail','BA-C1: ทศนิยม 2 ตำแหน่ง + คอมมาหลักพัน (2,500.00 · 3,989.75 · 3.00 · 0.00); ตารางไม่ต้องมี "บาท" (คำตัดสิน 201 14:59 ข้อ 1)',`amount cells=${all.length} non-BA-C1=${J(bad)} · missing=${J(miss)} · R7 total="${tot7}" · R6 total="${tot6}" · headers=${J(rr.R7.heads)} · (1,781.25 = ราคารวมเมนู ไม่ปรากฏในรายงาน — ตรวจรูปแบบเดียวกันด้วย 3,989.75)`,'ui_R7.png,ui_R6.png')}
{const s=rr.R5;const nine=(s.menuRows||[]).find(r=>/svg/.test(r[0]));const csp=allConsole.filter(c=>/CSPVIOLATION/.test(c));const ok=nine&&nine[0]==='<svg onload=alert(1)>ชาไทย'&&s.svg===0&&s.img===0&&s.cellChildEls===0&&!dialogs.length&&!csp.length&&(s.custRows||[]).every(r=>/^[^<>]+@example\.com$/.test(r[1]));
 rec('UC05-52',ok?'Pass':'Fail','ชื่อเมนู <svg onload=alert(1)>ชาไทย แสดงเป็นข้อความ ไม่รัน; อีเมลเป็นข้อความ; ไม่มี CSP violation',`menu cell="${nine&&nine[0]}" · svg in body=${s.svg} · cell child elements=${s.cellChildEls} · dialogs=${dialogs.length} · CSP violations=${csp.length}`,'ui_R5.png')}
{const s=rr.R5;rec('UC05-55',s.bill==='5'&&s.cust==='3'&&(s.total||'').includes('357.50')&&!s.diff.length?'Pass':'Fail','R5: M08 preparing + M09 completed ถูกนับ → 5 / 3 / 357.50',`${s.bill}/${s.cust}/${s.total} · น้ำเปล่า(M09)=${J((s.custRows&&s.menuRows||[]).find(r=>r[0]===MN[8]))} · ผัดไทย(M07+M08)=${J((s.menuRows||[]).find(r=>r[0]===MN[3]))}`,'ui_R5.png')}
{const s=rr.R11;const ord=(s.custRows||[]).map(r=>r[1]);rec('UC05-66',J(ord)===J([A.e,B.e,ADM.e])&&(s.custRows||[]).every(r=>r[3]==='65.00')?'Pass':'Fail','R11: A → B → ADM (ยอด 65.00 เท่ากัน เรียงอีเมล A→Z)',J(s.custRows),'ui_R11.png')}
{const s=rr.R12;const o12=(s.menuRows||[]).map(r=>r[0]);const o2=(rr.R2.menuRows||[]).slice(0,2).map(r=>r[0]),o4=(rr.R4.menuRows||[]).slice(0,3).map(r=>r[0]);const ok=J(o12)===J([MN[5],MN[9]])&&J(o2)===J([MN[2],MN[3]])&&J(o4)===J([MN[2],MN[3],MN[5]]);
 rec('UC05-67',ok?'Pass':'Fail','R12: เมนู 5 ก่อน 9; R2/R4: 2 ก่อน 3 (ก่อน 5)',`R12=${J(s.menuRows)} · R2 top=${J(o2)} · R4 top=${J(o4)}`,'ui_R12.png,ui_R2.png,ui_R4.png')}
{const s=rr.R11;const adm=(s.custRows||[]).find(r=>r[1]===ADM.e);rec('UC05-69/a',adm&&adm[0]===ADM.name0?'Pass':'Fail','(a) R11 ชื่อปกติ = profiles.display_name ปัจจุบัน "UC05 Mock Admin"',J(adm),'ui_R11.png')}
// invalid UI
{const s=await runRange(pM,'2026-10-16','2026-10-15',{expectRpc:false,key:'inv_order'});await shot(pM,'ui_38_order.png');const ok=s.rpcCalls===0&&thaiOk(s.msg.text)&&noData(s);
 rec('UC05-38',ok?'Pass':'Fail','จาก 10-16 ถึง 10-15: ข้อความไทย ไม่ใช่ error ดิบ; ไม่เรียก RPC; ไม่มีข้อมูล (ข้อ 9)',`rpc calls=${s.rpcCalls} · msg="${s.msg.text}" · noData=${noData(s)} · Info: ตรงถ้อยคำประกาศ=${s.msg.text===ANNOUNCED.order}`,'ui_38_order.png')}
{const s=await runRange(pM,R.R8.f,R.R8.t,{expectRpc:false,key:'R8'});await shot(pM,'ui_42_R8.png');const ok=s.rpcCalls===0&&thaiOk(s.msg.text)&&noData(s);
 rec('UC05-42',ok?'Pass':'Fail','UI R8 (93 วัน): ข้อความไทย; ไม่เรียก RPC; ไม่มีข้อมูล (ข้อ 9)',`rpc calls=${s.rpcCalls} · msg="${s.msg.text}" · noData=${noData(s)} · Info: ตรงถ้อยคำประกาศ=${s.msg.text===ANNOUNCED.long}`,'ui_42_R8.png')}
{const out=[];let ok=true;for(const [n,f,t] of [['ล้างจากวันที่','','2026-10-15'],['ล้างถึงวันที่','2026-10-15',''],['ล้างทั้งคู่','','']]){await runRange(pM,R.R5.f,R.R5.t);const s=await runRange(pM,f,t,{expectRpc:false});const pass=s.rpcCalls===0&&thaiOk(s.msg.text)&&noData(s);ok&&=pass;out.push(`${n}: rpc=${s.rpcCalls} msg="${s.msg.text}" noData(no stale R5)=${noData(s)} announced=${s.msg.text===ANNOUNCED.bad}`)}await shot(pM,'ui_44_clear.png');
 rec('UC05-44',ok?'Pass':'Fail','ล้างวันที่: ข้อความไทยให้เลือกวันที่; ไม่เรียก RPC; ไม่แสดงผลเก่าค้าง (ข้อ 9)',out.join(' | '),'ui_44_clear.png')}
// repeat
{const a=await runRange(pM,R.R1.f,R.R1.t),b=await runRange(pM,R.R1.f,R.R1.t),c=await runRange(pM,R.R1.f,R.R1.t),d=await runRange(pM,R.R5.f,R.R5.t),e=await runRange(pM,R.R1.f,R.R1.t);const k=s=>J([s.bill,s.cust,s.total,s.custRows,s.menuRows]);
 const ok=[a,b,c,e].every(s=>k(s)===k(s1))&&!cmpUI('R5',d).length&&!cmpUI('R1',e).length;rec('UC05-31',ok?'Pass':'Fail','R1 ซ้ำ 3 ครั้ง และ R1→R5→R1 ได้ค่าเดิม ไม่มีแถวค้าง',`R1×3 same=${[a,b,c].every(s=>k(s)===k(s1))} · R5 ok=${!cmpUI('R5',d).length} · back to R1 same=${k(e)===k(s1)} (cust ${e.custRows?.length} rows, menu ${e.menuRows?.length} rows)`)}
// XSS display name (UC05-51)
{const pay='<img src=x onerror="window.__pwn=1">';let restored='';try{await setProfile(ADM,pay);const s=await runRange(pM,R.R5.f,R.R5.t,{key:'xss51'});await pM.waitForTimeout(1000);await shot(pM,'ui_51_xss_name.png');const row=(s.custRows||[]).find(r=>r[1]===ADM.e);const pwn=await pM.evaluate(()=>window.__pwn);
  const ok=row&&row[0]===pay&&s.img===0&&s.cellChildEls===0&&pwn===undefined&&!dialogs.length;
  rec('UC05-51',ok?'Pass':'Fail','display_name XSS แสดงเป็นข้อความตามตัวอักษร; ไม่มี img ใหม่; ไม่มี dialog; __pwn undefined',`ADM row=${J(row)} · img in body=${s.img} · cell child elements=${s.cellChildEls} · __pwn=${pwn} · dialogs=${dialogs.length}`,'ui_51_xss_name.png')}
 finally{const r=await setProfile(ADM,ADM.name0);restored=r.display_name}rec('UC05-51/restore',restored===ADM.name0?'Pass':'Fail','คืน display_name = "UC05 Mock Admin"',`display_name="${restored}" at ${ict()}`)}
// UC05-69 (b) NULL name
{let restored='',how='NULL';try{try{await setProfile(ADM,null)}catch(e){how='"" (NULL ไม่ได้: '+e.message.slice(0,80)+')';await setProfile(ADM,'')}const s=await runRange(pM,R.R11.f,R.R11.t,{key:'r11_noname'});await shot(pM,'ui_69_noname.png');const row=(s.custRows||[]).find(r=>r[1]===ADM.e);
  const ok=row&&row[0]===ADM.e&&row[1]===ADM.e&&!/undefined|null/.test(row[0]);const okA=J(s.custRows&&s.custRows.slice(0,2))===J(expRows('R11').c.slice(0,2));
  rec('UC05-69',ok&&okA&&results.find(r=>r.tc==='UC05-69/a')?.status==='Pass'?'Pass':'Fail','(a) ชื่อปัจจุบันจาก profiles (b) display_name ว่าง → แสดงอีเมลทั้งช่องชื่อและช่องอีเมล = Pass (คำตัดสิน 201 14:59 ข้อ 2); ไม่แสดง undefined/null/ว่าง',`(a) ดู UC05-69/a · (b) ตั้งเป็น ${how}: ADM row=${J(row)} · A/B rows=${J(s.custRows&&s.custRows.slice(0,2))}`,'ui_R11.png,ui_69_noname.png')}
 finally{const r=await setProfile(ADM,ADM.name0);restored=r.display_name}rec('UC05-69/restore',restored===ADM.name0?'Pass':'Fail','คืน display_name = "UC05 Mock Admin"',`display_name="${restored}" at ${ict()}`)}
// out of scope
{const t=await pM.evaluate(()=>{const p=document.getElementById('report');return {btns:[...p.querySelectorAll('button,a')].map(b=>b.textContent.trim()),canvas:p.querySelectorAll('canvas,svg').length}});const hit=t.btns.filter(b=>/export|csv|excel|พิมพ์|print|กราฟ|chart|แก้ไข|ส่งออก|ดาวน์โหลด/i.test(b));
 rec('UC05-64','Pass','(ไม่บังคับ) ไม่มีปุ่ม export/กราฟ/พิมพ์/แก้บิล — ถ้ามีบันทึกเป็นข้อสังเกต',`buttons in report=${J(t.btns)} · export/print/chart hits=${J(hit)} · canvas/svg=${t.canvas}`)}
// UC05-03 refresh + new tab
await runRange(pM,R.R1.f,R.R1.t);
{await pM.reload({waitUntil:'networkidle'});await pM.waitForSelector('#report-form:not([hidden])',{timeout:20000});await settle(pM);const a=await snap(pM);const pN=await cM.newPage();track(pN);await pN.goto(URL+'#report',{waitUntil:'networkidle'});await pN.waitForSelector('#report-form:not([hidden])',{timeout:20000});await settle(pN);const b=await snap(pN);await shot(pN,'03_newtab.png');await pN.close();
 rec('UC05-03',!a.formHidden&&a.bill!=null&&!b.formHidden&&b.bill!=null&&a.btnReport&&b.btnReport?'Pass':'Fail','refresh / แท็บใหม่ที่ #report ยังเป็น admin เห็นรายงาน',`refresh: hash=${a.hash} form=${!a.formHidden} summary=${a.bill}/${a.cust}/${a.total} · new tab: form=${!b.formHidden} summary=${b.bill}/${b.cust}/${b.total} (from=${b.from})`,'03_newtab.png')}
// UC05-04 logout
{await runRange(pM,R.R1.f,R.R1.t);await logout(pM);await pM.waitForTimeout(1000);const a=await snap(pM);await shot(pM,'04_after_logout.png');const leaks=s=>/310\.00|uc02\.user|uc05\.admin/.test(s.text);
 await pM.goBack();await pM.waitForTimeout(2500);const b=await snap(pM);await shot(pM,'04_after_back.png');await pM.reload({waitUntil:'networkidle'});await pM.waitForTimeout(2500);const c=await snap(pM);await shot(pM,'04_after_reload.png');
 const btnGone=!(await pM.$('#btn-report'))||!(await pM.isVisible('#btn-report'));const loginVis=await pM.isVisible('#btn-login-toggle')||await pM.isVisible('#auth-email');
 const ok=btnGone&&loginVis&&[a,b,c].every(s=>noData(s)&&!leaks(s));
 rec('UC05-04',ok?'Pass':'Fail','logout: ลิงก์รายงานหาย กลับสถานะไม่ล็อกอิน; Back/refresh ไม่เห็นข้อมูลรายงาน',`btn-report gone=${btnGone} login visible=${loginVis} · after logout: hash=${a.hash} panelHidden=${a.panelHidden} noData=${noData(a)} · back: hash=${b.hash} noData=${noData(b)} msg="${b.msg.hidden?'':b.msg.text}" · reload: hash=${c.hash} noData=${noData(c)} msg="${c.msg.hidden?'':c.msg.text}" · leaks=${[a,b,c].map(leaks)}`,'04_after_logout.png,04_after_back.png,04_after_reload.png')}
await cM.close();
// ---------------- A / B ----------------
for(const [U,tcH,tcD,nm] of [[A,'UC05-05','UC05-07','A'],[B,'UC05-06','UC05-08','B']]){const {ctx,page}=await open(1280,900);track(page);await login(page,U);await page.waitForTimeout(2500);
 const has=await page.$('#btn-report');const vis=has?await page.isVisible('#btn-report'):false;let visNarrow=null;await shot(page,`${tcH.slice(-2)}_${nm}_header.png`);
 rec(tcH,!vis?'Pass':'Fail',`${nm}: ไม่มีลิงก์รายงานใน header`,`#btn-report in DOM=${!!has} visible=${vis}`,`${tcH.slice(-2)}_${nm}_header.png`);
 await page.goto(URL+'#report');await page.waitForTimeout(3000);await settle(page).catch(()=>{});const s=await snap(page);await shot(page,`${tcD.slice(-2)}_${nm}_direct.png`);const leak=/310\.00|357\.50|uc05\.admin|rattakorn/.test(s.text)||(nm==='A'?/uc02\.user\.b/.test(s.text):/uc02\.user\.a/.test(s.text));
 const ok=thaiOk(s.msg.text)&&!s.msg.hidden&&noData(s)&&s.formHidden&&!leak&&page.__rpc===0;
 rec(tcD,ok?'Pass':'Fail',`${nm} เปิด #report ตรง: ข้อความไม่มีสิทธิ์ภาษาไทย ไม่ใช่ error ดิบ; ไม่มีสรุป/ตาราง/ตัวเลข (ข้อ 9)`,`msg="${s.msg.text}" · form hidden=${s.formHidden} · noData=${noData(s)} · other-user data in DOM=${leak} · report RPC calls=${page.__rpc} · Info: ตรงถ้อยคำประกาศ=${s.msg.text===ANNOUNCED.forbid}`,`${tcD.slice(-2)}_${nm}_direct.png`);await ctx.close()}
// ---------------- anon ----------------
{const ctx=await browser.newContext({viewport:{width:1280,height:900}});const page=await ctx.newPage();track(page);page.on('console',m=>{if(m.type()==='error')allConsole.push(m.text())});page.on('dialog',d=>{dialogs.push(d.message());d.dismiss()});
 await page.addInitScript(()=>document.addEventListener('securitypolicyviolation',e=>console.error('CSPVIOLATION '+e.violatedDirective+' '+e.blockedURI)));
 await page.goto(URL+'#report',{waitUntil:'networkidle'});await page.waitForTimeout(2500);const s=await snap(page);await shot(page,'09_anon_direct.png');const loginUI=await page.isVisible('#auth-email')||await page.isVisible('#btn-login-toggle');
 rec('UC05-09',thaiOk(s.msg.text)&&!s.msg.hidden&&noData(s)&&loginUI&&page.__rpc===0?'Pass':'Fail','ไม่ล็อกอินเปิด #report: ให้ล็อกอินก่อน (ปุ่ม/ฟอร์ม); ไม่มีข้อมูล; ข้อความไทย ไม่ใช่ error ดิบ (ข้อ 9)',`msg="${s.msg.text}" · login UI visible=${loginUI} (form open=${await page.isVisible('#auth-email')}) · noData=${noData(s)} · RPC calls=${page.__rpc} · Info: ตรงถ้อยคำประกาศ=${s.msg.text===ANNOUNCED.login}`,'09_anon_direct.png');
 await login(page,ADM);await page.waitForTimeout(3000);let t=await snap(page);let how='ไปหน้ารายงานต่ออัตโนมัติ';if(t.formHidden){how='กลับหน้าแรก/ไม่แสดงรายงานอัตโนมัติ → กดลิงก์รายงาน';await openReport(page);t=await snap(page)}else await settle(page);t=await snap(page);await shot(page,'10_after_login.png');
 rec('UC05-10',!t.formHidden&&t.bill!=null?'Pass':'Fail','หลังล็อกอิน admin ในหน้านั้น เข้าหน้ารายงานได้ (บันทึกพฤติกรรม)',`พฤติกรรม: ${how} · hash=${t.hash} · summary=${t.bill}/${t.cust}/${t.total}`,'10_after_login.png');await ctx.close()}
// ---------------- timezones ----------------
{const out=[];let ok=true;const tb=bkkDate();for(const tz of ['Pacific/Pago_Pago','Etc/GMT+12','Pacific/Kiritimati']){const ctx=await browser.newContext({viewport:{width:1280,height:900},timezoneId:tz});const {page}=await open(1280,900,{ctx});track(page);await login(page,ADM);await openReport(page);
  const info=await page.evaluate(()=>({tz:Intl.DateTimeFormat().resolvedOptions().timeZone,local:new Date().toLocaleDateString('sv-SE'),from:document.getElementById('report-from').value,to:document.getElementById('report-to').value}));await shot(page,`22_${tz.replace(/\W/g,'_')}.png`);
  const pass=info.tz===tz&&info.from===tb&&info.to===tb;ok&&=pass;out.push(`${tz}: Intl tz=${info.tz} · browser local date=${info.local} · Bangkok date=${tb} · from=${info.from} to=${info.to} · local≠Bangkok=${info.local!==tb}${pass?'':' <<'}`);await ctx.close()}
 rec('UC05-22',ok?'Pass':'Fail','ค่าเริ่มต้น = วันนี้ Asia/Bangkok ทุก timezone (คำตัดสิน 201 ข้อ 6)',out.join(' | ')+` (วันไทยจาก SQL now() at time zone Asia/Bangkok ตรวจแยกในรายงาน)`,'22_Pacific_Pago_Pago.png,22_Etc_GMT_12.png,22_Pacific_Kiritimati.png')}
// ---------------- 360 / 1280x800 ----------------
for(const [w,h,tc] of [[360,740,'UC05-56'],[1280,800,'UC05-57']]){const {ctx,page}=await open(w,h);track(page);await login(page,ADM);await openReport(page);await runRange(page,R.R7.f,R.R7.t);
 const m=await page.evaluate(()=>{const de=document.documentElement;const vis=el=>{const r=el.getBoundingClientRect();el.scrollIntoView({block:'center'});const r2=el.getBoundingClientRect();const hit=document.elementFromPoint(r2.left+r2.width/2,r2.top+r2.height/2);return {w:Math.round(r2.width),h:Math.round(r2.height),inView:r2.left>=0&&r2.right<=innerWidth,hit:hit===el||el.contains(hit)}};
  const wraps=[...document.querySelectorAll('.report-table-wrap')].map(wp=>({sw:wp.scrollWidth,cw:wp.clientWidth,ox:getComputedStyle(wp).overflowX}));
  const trunc=[...document.querySelectorAll('#report-body td, .report-stat-value')].filter(td=>td.scrollWidth>td.clientWidth+1).map(td=>td.textContent);
  const overlap=(()=>{const els=[...document.querySelectorAll('.report-stat, .report-table-wrap, #report-form')].map(e=>e.getBoundingClientRect());let n=0;for(let i=0;i<els.length;i++)for(let j=i+1;j<els.length;j++){const a=els[i],b=els[j];if(a.left<b.right-1&&b.left<a.right-1&&a.top<b.bottom-1&&b.top<a.bottom-1)n++}return n})();
  return {sw:de.scrollWidth,cw:de.clientWidth,from:vis(document.getElementById('report-from')),to:vis(document.getElementById('report-to')),btn:vis(document.getElementById('report-submit')),wraps,trunc,overlap}});
 await page.evaluate(()=>scrollTo(0,0));await shot(page,`${tc.slice(-2)}_${w}.png`);const s=await snap(page);
 const wrapsOk=m.wraps.every(x=>x.sw<=x.cw||/auto|scroll/.test(x.ox));const ok=m.sw<=m.cw&&m.from.hit&&m.to.hit&&m.btn.hit&&m.from.inView&&m.to.inView&&m.btn.inView&&wrapsOk&&!m.trunc.length&&!cmpUI('R7',s).length&&(w===360||m.overlap===0);
 rec(tc,ok?'Pass':'Fail',w===360?'360x740 R7: ไม่ล้นแนวนอน; ช่องวันที่/ปุ่มกดได้; ตารางเลื่อนในกล่อง; ตัวเลขไม่ถูกตัด':'1280x800 R7: แสดงครบ ไม่ทับ',`page sw/cw=${m.sw}/${m.cw} · from=${J(m.from)} to=${J(m.to)} btn=${J(m.btn)} · wraps=${J(m.wraps)} · truncated=${J(m.trunc)} · overlaps=${m.overlap} · data ok=${!cmpUI('R7',s).length}`,`${tc.slice(-2)}_${w}.png`);await ctx.close()}
// ---------------- CSP / console ----------------
{const r=await fetch(URL);const csp=r.headers.get('content-security-policy');const exp="default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https: data:; connect-src https://yhcjsgbffgabsmsybnle.supabase.co; frame-ancestors 'none'";
 const v=allConsole.filter(c=>/CSPVIOLATION/.test(c));const errs=allConsole.filter(c=>!/CSPVIOLATION/.test(c));const repErr=errs.filter(c=>/รายงาน|report/i.test(c));
 rec('UC05-58',!v.length&&!repErr.length&&csp===exp?'Pass':'Fail','ไม่มี CSP violation; ไม่มี console error จากรายงาน; CSP header เหมือน v1.4.0',`CSP violations=${v.length} · console errors=${errs.length} ${J(errs.slice(0,6))} · report-related=${repErr.length} · CSP header same=${csp===exp}`)}
fs.writeFileSync(EV+'ui_snapshots.json',J(Object.fromEntries(Object.entries(snaps).map(([k,v])=>[k,v&&v.text?{...v,text:v.text.slice(0,1500)}:v]))));
save(OUT);console.log('DONE',ict());await browser.close();process.exit(0);
