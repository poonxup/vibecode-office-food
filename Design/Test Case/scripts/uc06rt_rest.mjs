// UC06 Run 1 (203): REST/RPC part — AC1 (anon read), AC7 RPC bills, AC8 rejects (R,G), AC9 write attempts, RG-04 old place_order contract. Expected values from UC06_test_cases_v1.2 only.
import fs from 'fs';
import {SB,K,A,B,rec,ict,token,browser,EV,rest,rpc,RAW} from './uc06rt_common.mjs';
import {addMock,mocks,myOrders,items} from './uc06rt_ui_lib.mjs';
await browser.close();
const tA=await token(A),tB=await token(B);
const cnt=async tok=>{const r=await fetch(SB+'/rest/v1/orders?select=id',{headers:{apikey:K,Authorization:'Bearer '+tok,Prefer:'count=exact'}});const r2=await fetch(SB+'/rest/v1/order_items?select=id',{headers:{apikey:K,Authorization:'Bearer '+tok,Prefer:'count=exact'}});return {o:+r.headers.get('content-range').split('/')[1],i:+r2.headers.get('content-range').split('/')[1]}};
const rejects=[];const samples={};
const OPTN=['เส้นเล็ก','เส้นใหญ่','บะหมี่กลม','บะหมี่แบน','วุ้นเส้น','เส้นหมี่','แห้ง'];
function gcheck(r){const j=r.json||{};const msg=[j.message,j.hint].filter(Boolean).join(' ');const det=j.details||'';const issues=[];
 if(!/[\u0E00-\u0E7F]/.test(j.message||''))issues.push('message ไม่ใช่ภาษาไทย');if(RAW.test(msg))issues.push('raw:'+msg.match(RAW)[0]);if(det&&!/^UC0\d_[A-Z_]+$/.test(det))issues.push('details:'+det);
 if(OPTN.some(n=>msg.includes(n)))issues.push('เผยชื่อตัวเลือก');if(/^UC06/.test(det)&&/\d/.test(j.message||''))issues.push('มีตัวเลข/id ในข้อความ');if(r.status>=500)issues.push('HTTP '+r.status);return issues}
// R: expect error and no new rows (A + B own counts; whole-table checked by SQL-RO before/after batch)
async function R(tc,label,payload,{tok=tA}={}){const b=await cnt(tA),bB=await cnt(tB);const t0=Date.now();const r=await rpc(tok,payload);const ms=Date.now()-t0;const a=await cnt(tA),aB=await cnt(tB);
 const err=r.status>=400;const g=err?gcheck(r):['no error'];const same=a.o===b.o&&a.i===b.i&&aB.o===bB.o&&aB.i===bB.i;
 if(!err&&typeof r.json==='string')addMock('UNEXPECTED_'+tc,r.json,{label});
 const e={tc,label,status:r.status,code:r.json?.code,message:r.json?.message,details:r.json?.details,hint:r.json?.hint,ms,rowsSame:same,g};rejects.push(e);
 return {ok:err&&same&&g.length===0,e,txt:`${label}: HTTP ${r.status} ${r.json?.code||''} "${r.json?.message||r.text.slice(0,80)}" det=${r.json?.details||''} ${ms}ms rowsSame=${same}${g.length?' G✘'+g.join('/'):''}`}}
async function RT(tc,cases,exp){let ok=true;const t=[];for(const [label,p,opt] of cases){const x=await R(tc,label,p,opt);if(!x.ok)ok=false;t.push(x.txt)}rec(tc,ok?'Pass':'Fail',exp||'ปฏิเสธทั้งบิล (R): ไม่มีแถวใหม่ · ข้อความทั่วไป (G)',t.join(' || '))}
// S: expect success → returns order id
async function S(key,payload,tok=tA){const r=await rpc(tok,payload);const id=typeof r.json==='string'?r.json:null;if(id)addMock(key,id);return {r,id,it:id?await items(tok,id):[],o:id?(await rest(`/rest/v1/orders?select=*&id=eq.${id}`,{tok})).json[0]:null}}
const L=(m,q,o)=>o===undefined?{menu_item_id:m,qty:q}:{menu_item_id:m,qty:q,option_ids:o};
const T=async(tc,fn)=>{try{await fn()}catch(e){rec(tc,'Fail','(ดู TC)','ERROR '+e.message.slice(0,300))}};
// ---------- AC1 ----------
const g=await rest('/rest/v1/menu_option_groups?select=*&order=sort_order');const o=await rest('/rest/v1/menu_options?select=*&order=option_group_id,sort_order');const l=await rest('/rest/v1/menu_item_option_groups?select=*&order=menu_item_id,sort_order');
fs.writeFileSync(EV+'ac1_master_anon.json',JSON.stringify({at:ict(),groups:g.json,options:o.json,links:l.json},null,1));
await T('UC06-001',async()=>{const G=g.json;rec('UC06-001',g.status===200&&G.length===2&&G[0].name==='ชนิดเส้น'&&G[1].name==='น้ำ/แห้ง'&&G.every(x=>x.name===x.name.trim()&&x.is_required===true)?'Pass':'Fail','2 กลุ่ม "ชนิดเส้น" ก่อน "น้ำ/แห้ง" ชื่อตรง ไม่มีช่องว่าง · active (กลุ่มไม่มี is_active ตาม Q6) · ต้องเลือก',`HTTP ${g.status} ${JSON.stringify(G.map(x=>({id:x.id,name:x.name,sort:x.sort_order,req:x.is_required,keys:Object.keys(x).join('/')})))} · ไม่มีคอลัมน์จำนวนที่ต้องเลือก ใช้ is_required=true + เลือกได้ 1 (radio) — กลุ่มไม่มี is_active (ยอมรับตาม Q6/201)`)});
const og=gid=>o.json.filter(x=>x.option_group_id===gid);
await T('UC06-002',async()=>{const x=og(1);rec('UC06-002',x.map(y=>y.name).join(',')==='เส้นเล็ก,เส้นใหญ่,บะหมี่กลม,บะหมี่แบน,วุ้นเส้น,เส้นหมี่'&&new Set(x.map(y=>y.sort_order)).size===6&&x.every(y=>y.is_active)?'Pass':'Fail','6 ตัว: เส้นเล็ก, เส้นใหญ่, บะหมี่กลม, บะหมี่แบน, วุ้นเส้น, เส้นหมี่ · ลำดับไม่ซ้ำ · active',JSON.stringify(x.map(y=>[y.id,y.name,y.sort_order,y.is_active])))});
await T('UC06-003',async()=>{const x=og(2);rec('UC06-003',x.map(y=>y.name).join(',')==='น้ำ,แห้ง'&&new Set(x.map(y=>y.sort_order)).size===2&&x.every(y=>y.is_active)?'Pass':'Fail','2 ตัว น้ำ, แห้ง · ลำดับไม่ซ้ำ · active',JSON.stringify(x.map(y=>[y.id,y.name,y.sort_order,y.is_active])))});
await T('UC06-004',async()=>{const x=o.json;const dup=[1,2].some(gid=>{const n=og(gid).map(y=>y.name);return new Set(n).size!==n.length});const orphan=x.filter(y=>![1,2].includes(y.option_group_id));rec('UC06-004',x.length===8&&!dup&&orphan.length===0?'Pass':'Fail','รวม 8 (6+2) ไม่มีชื่อซ้ำในกลุ่ม ไม่มีตัวเลือกไร้กลุ่ม',`n=${x.length} dup=${dup} orphan=${orphan.length}`)});
await T('UC06-005',async()=>{const x=l.json;rec('UC06-005',l.status===200&&x.length===2&&x.every(y=>y.menu_item_id===4)&&x.map(y=>y.option_group_id).sort().join()==='1,2'?'Pass':'Fail','เมนู 4 ผูก 2 กลุ่ม · เมนูอื่นไม่มีแถวเชื่อม',`HTTP ${l.status} ${JSON.stringify(x.map(y=>[y.menu_item_id,y.option_group_id]))}`)});
{const r=await fetch(SB+'/rest/v1/',{headers:{apikey:K}});const t=await r.text();samples.openapi={status:r.status,len:t.length,snippet:t.slice(0,200)};}
// ---------- AC7 RPC bills ----------
await T('UC06-039',async()=>{const p=[];for(const n of [1,2,3,4,5,6])for(const s of [7,8])p.push(L(4,1,[n,s]));const x=await S('K03',p);fs.writeFileSync(EV+'K03_items.json',JSON.stringify(x,null,1));
 const pairs=x.it.map(i=>i.order_item_options.map(y=>y.option_id).sort((a,b)=>a-b).join('+'));rec('UC06-039',x.id&&+x.o.total===600&&x.it.length===12&&new Set(pairs).size===12&&x.it.every(i=>i.menu_item_id===4&&+i.unit_price_snapshot===50&&+i.line_total===50&&i.qty===1&&i.order_item_options.length===2)?'Pass':'Fail','1 บิล 600.00 · 12 แถวเมนู 4 คู่ไม่ซ้ำครบ 12 · 50.00/50.00',`id=${x.id} total=${x.o?.total} rows=${x.it.length} pairs=${pairs.join(',')} keys=${x.it.map(i=>i.option_set_key).join('|')}`)});
await T('UC06-043',async()=>{const a=await S('K11',[L(4,1,[6,8])]);const b=await S('K11',[L(4,1,[8,6])]);const sn=x=>x.it[0]?.order_item_options.map(y=>y.group_name_snapshot+'='+y.option_name_snapshot).sort().join(',');
 rec('UC06-043',a.id&&b.id&&+a.o.total===50&&+b.o.total===50&&sn(a)===sn(b)&&sn(a)==='ชนิดเส้น=เส้นหมี่,น้ำ/แห้ง=แห้ง'&&a.it[0].option_set_key===b.it[0].option_set_key?'Pass':'Fail','2 ครั้งสำเร็จ (ลำดับสลับ) 50.00 snapshot เส้นหมี่/แห้ง เหมือนกัน',`a=${a.id} ${a.o?.total} ${sn(a)} key=${a.it[0]?.option_set_key} | b=${b.id} ${b.o?.total} ${sn(b)} key=${b.it[0]?.option_set_key}`)});
await T('UC06-044',async()=>{const x=await S('K12',[L(1,1),L(1,2)]);rec('UC06-044',x.id&&x.it.length===1&&x.it[0].qty===3&&+x.it[0].line_total===165&&+x.o.total===165?'Pass':'Fail','1 แถวเมนู 1 qty 3 165.00',`id=${x.id} items=${JSON.stringify(x.it.map(i=>[i.menu_item_id,i.qty,i.line_total,i.option_set_key]))} err=${x.id?'':x.r.text}`)});
await T('UC06-045',async()=>{const x=await S('K08',[L(4,1,[1,7]),L(4,2,[7,1])]);rec('UC06-045',x.id&&x.it.length===1&&x.it[0].qty===3&&+x.it[0].line_total===150&&+x.o.total===150?'Pass':'Fail','รวม 1 แถว qty 3 150.00',`id=${x.id} items=${JSON.stringify(x.it.map(i=>[i.qty,i.line_total,i.option_set_key,i.order_item_options.length]))} ${x.id?'':x.r.text}`)});
await T('UC06-046',async()=>{const x=await S('K05',[L(4,99,[1,7])]);rec('UC06-046',x.id&&+x.o.total===4950&&x.it.length===1&&x.it[0].qty===99&&+x.it[0].line_total===4950?'Pass':'Fail','สำเร็จ 4,950.00 qty 99',`id=${x.id} total=${x.o?.total} ${x.id?'':x.r.text}`)});
await RT('UC06-047',[['qty 100',[L(4,100,[1,7])]]]);
await RT('UC06-048',[['qty 0',[L(4,0,[1,7])]],['qty -1',[L(4,-1,[1,7])]],['qty 1.5',[L(4,1.5,[1,7])]],['qty "2"',[L(4,'2',[1,7])]],['qty null',[L(4,null,[1,7])]],['no qty',[{menu_item_id:4,option_ids:[1,7]}]]]);
await T('UC06-049',async()=>{const x=await S('K14',[L(4,99,[1,7]),L(4,99,[2,8])]);rec('UC06-049',x.id&&+x.o.total===9900&&x.it.length===2&&x.it.every(i=>i.qty===99&&+i.line_total===4950)?'Pass':'Fail','1 บิล 9,900.00 · 2 แถว qty 99 4,950.00',`id=${x.id} total=${x.o?.total} ${x.id?'':x.r.text}`)});
await RT('UC06-050',[['60+60 same set',[L(4,60,[1,7]),L(4,60,[7,1])]]],'รวม 120 > 99 → ปฏิเสธทั้งบิล (R,G)');
// ---------- AC8 ----------
await RT('UC06-051',[['no option_ids',[L(4,1)]]]);
await RT('UC06-052',[['[]',[L(4,1,[])]]]);
await RT('UC06-053',[['null',[L(4,1,null)]]]);
await RT('UC06-054',[['[N1]',[L(4,1,[1])]]]);
await RT('UC06-055',[['[S1]',[L(4,1,[7])]]]);
await RT('UC06-056',[['[N1,N2,S1]',[L(4,1,[1,2,7])]]]);
await RT('UC06-057',[['[N1,S1,S2]',[L(4,1,[1,7,8])]]]);
await RT('UC06-058',[['[N1,N2,S1,S2]',[L(4,1,[1,2,7,8])]],['all 8',[L(4,1,[1,2,3,4,5,6,7,8])]]]);
await RT('UC06-059',[['[N1,N1,S1]',[L(4,1,[1,1,7])]],['[N1,S1,S1]',[L(4,1,[1,7,7])]]]);
await RT('UC06-060',[['[S1,S2]',[L(4,1,[7,8])]],['[N1,N2]',[L(4,1,[1,2])]]]);
await RT('UC06-062',[['[N1,999999]',[L(4,1,[1,999999])]],['[999999,S1]',[L(4,1,[999999,7])]],['[999999,888888]',[L(4,1,[999999,888888])]]]);
await RT('UC06-063',[['[0,S1]',[L(4,1,[0,7])]],['[-1,S1]',[L(4,1,[-1,7])]],['[1.5,S1]',[L(4,1,[1.5,7])]],['["1",S1]',[L(4,1,['1',7])]],['[null,S1]',[L(4,1,[null,7])]],['[true,S1]',[L(4,1,[true,7])]],['[{},S1]',[L(4,1,[{},7])]],['[[N1],S1]',[L(4,1,[[1],7])]],['[2147483648,S1]',[L(4,1,[2147483648,7])]],['[9223372036854775808,S1]',[L(4,1,[9223372036854775808n.toString()==='x'?0:9223372036854775808,7])]],['"1,7"',[L(4,1,'1,7')]],['{}',[L(4,1,{})]],['1',[L(4,1,1)]]],'ปฏิเสธทั้งบิล (R,G) ไม่มี 500/timeout');
await RT('UC06-064',[['["1 OR 1=1",S1]',[L(4,1,['1 OR 1=1',7])]],['["1\'--",S1]',[L(4,1,["1'--",7])]]]);
await RT('UC06-065',[['m1 [N1,S1]',[L(1,1,[1,7])]],['m3 [N1,S1]',[L(3,1,[1,7])]],['m8 [S1]',[L(8,1,[7])]],['m10 [N1]',[L(10,1,[1])]]]);
await RT('UC06-066',[['m4 ok + m3 with opts',[L(4,1,[1,7]),L(3,1,[1,7])]]],'ปฏิเสธทั้งบิล (atomic) ก๋วยเตี๋ยวที่ถูกต้องไม่ถูกบันทึก');
await RT('UC06-067',[['m1 ok + m4 [N1]',[L(1,2),L(4,1,[1])]]],'ปฏิเสธทั้งบิล (atomic) กะเพราไม่ถูกบันทึก');
await T('UC06-068',async()=>{const t=[];let ok=true;for(const [m,price] of [[1,55],[8,1]])for(const [lab,ln] of [['[]',L(m,1,[])],['null',L(m,1,null)],['omitted',L(m,1)]]){const x=await S('K13',[ln]);const g=x.id&&+x.o.total===price&&x.it.length===1&&x.it[0].qty===1&&x.it[0].order_item_options.length===0&&x.it[0].option_set_key==='';if(!g)ok=false;t.push(`m${m} ${lab}: ${x.id?x.id.slice(0,8)+' '+x.o.total:'ERR '+x.r.text.slice(0,100)}`)}
 rec('UC06-068',ok?'Pass':'Fail','เมนูไม่มีกลุ่ม options []/null/ไม่ใส่ → สำเร็จ 1 บิล/กรณี 55.00 (และเมนู 8 = 1.00) ไม่มีตัวเลือก',t.join(' | '))});
await T('UC06-069',async()=>{const fake={menu_item_id:4,qty:1,option_ids:[1,7],price:1,unit_price:1,line_total:1,total:1,name:'x',name_snapshot:'x',option_name:'เส้นปลอม',group_name:'กลุ่มปลอม',user_id:B.id,order_id:'00000000-0000-0000-0000-000000000001',status:'completed',created_at:'2020-01-01'};
 const r=await fetch(SB+'/rest/v1/rpc/place_order',{method:'POST',headers:{apikey:K,Authorization:'Bearer '+tA,'Content-Type':'application/json'},body:JSON.stringify({items:[fake],total:1,user_id:B.id,status:'completed'})});const t=await r.text();let j=null;try{j=JSON.parse(t)}catch{}
 let detail=`HTTP ${r.status} ${t.slice(0,200)}`;let ok=false;
 if(r.status>=400){// top-level extra params may make PostgREST reject (no matching function) — then retry with only line-level extras
  const r2=await rpc(tA,[fake]);detail+=` || line-level only: HTTP ${r2.status} ${r2.text.slice(0,200)}`;j=typeof r2.json==='string'?r2.json:null;if(!j){const gg=gcheck(r2);ok=gg.length===0;detail+=' (ก) ปฏิเสธ G='+JSON.stringify(gg)}}
 if(typeof j==='string'){addMock('K06',j);const od=(await rest(`/rest/v1/orders?select=*&id=eq.${j}`,{tok:tA})).json[0];const it=await items(tA,j);const age=(Date.now()-Date.parse(od.created_at))/1000;
  const s=it[0]?.order_item_options||[];ok=od.user_id===A.id&&od.status==='confirmed'&&age<120&&+od.total===50&&it.length===1&&+it[0].unit_price_snapshot===50&&+it[0].line_total===50&&it[0].name_snapshot==='ก๋วยเตี๋ยวเรือ'&&s.map(y=>y.group_name_snapshot+'='+y.option_name_snapshot).sort().join()==='ชนิดเส้น=เส้นเล็ก,น้ำ/แห้ง=น้ำ';
  detail+=` → (ข) สำเร็จ id=${j} user=${od.user_id===A.id?'A':od.user_id} status=${od.status} created_age=${age.toFixed(0)}s total=${od.total} item=${JSON.stringify(it)}`}
 rec('UC06-069',ok?'Pass':'Fail','(ก) ปฏิเสธ (R,G) หรือ (ข) สำเร็จโดยไม่เชื่อค่าปลอม: A, confirmed, now, 50.00, ชื่อ/snapshot จาก Master',detail)});
rec('UC06-070','N/A','ถ้า payload เป็นอาร์เรย์ id ล้วน = N/A','UC06-OD1: option_ids เป็นอาร์เรย์ id ล้วน (ไม่มีวัตถุ {id,name}) → ไม่เกี่ยวข้อง (N/A)');
rec('UC06-071','N/A','ถ้า payload ไม่มี group id = N/A','UC06-OD1: payload ไม่มี group id (ฝั่ง server หา group จาก option id เอง) → N/A');
await T('UC06-072',async()=>{const x=await R('UC06-072','anon [N1,S1]',[L(4,1,[1,7])],{tok:null});rec('UC06-072',[401,403].includes(x.e.status)||x.e.code==='42501'?(x.e.rowsSame?'Pass':'Fail'):'Fail','anon → 401/403/42501 ไม่มีแถวใหม่',x.txt)});
await T('UC06-073',async()=>{const big=Array.from({length:1000},(_,i)=>i+1);const lines51=[];const nm=[1,2,3,5,6,7,8,9,10];let i=0;while(lines51.length<51){lines51.push(i%2?L(nm[i%9],1):L(4,1,[1+(i%6),7+(i%2)]));i++}
 await RT('UC06-073',[['1000 ids',[L(4,1,big)]],['51 lines',lines51]],'ปฏิเสธทั้งบิล (R,G) ภายใน 10 วินาที ไม่ 5xx');const last=rejects.filter(r=>r.tc==='UC06-073');if(last.some(r=>r.ms>10000))rec('UC06-073b','Fail','≤10s',JSON.stringify(last.map(r=>r.ms)))});
// ---------- RG-04 old place_order contract (menus without options) ----------
await T('RG04-UC03-01',async()=>{const x=await S('K16',[L(1,2),L(5,1)]);rec('RG04-UC03-01',x.id&&+x.o.total===155.5&&x.it.find(i=>i.menu_item_id===1)?.line_total==110&&x.it.find(i=>i.menu_item_id===5)?.line_total==45.5&&x.it.every(i=>i.option_set_key==='')?'Pass':'Fail','UC03-01 id1×2 + id5×1 = 155.50 (110.00/45.50) snapshot ชื่อ+ราคา',`id=${x.id} total=${x.o?.total} ${JSON.stringify(x.it.map(i=>[i.menu_item_id,i.name_snapshot,i.unit_price_snapshot,i.line_total]))}`)});
await RT('RG04-UC03-02',[['items []',[]]],'UC03-02 RPC items ว่าง → ปฏิเสธ');
await T('RG04-UC03-03',async()=>{const x=await R('RG04-UC03-03','anon m1',[L(1,1)],{tok:null});rec('RG04-UC03-03',([401,403].includes(x.e.status)||x.e.code==='42501')&&x.e.rowsSame?'Pass':'Fail','UC03-03 anon → ปฏิเสธ ไม่มีแถว',x.txt)});
await T('RG04-UC03-05',async()=>{const x=await S('K17',[L(8,1),L(10,2)]);rec('RG04-UC03-05',x.id&&+x.o.total===2501?'Pass':'Fail','UC03-05 id8×1 + id10×2 = 2,501.00',`id=${x.id} total=${x.o?.total}`)});
await T('RG04-UC03-06',async()=>{const x=await S('K18',[1,2,3,5,6,7,8,9,10].map(m=>L(m,1)).concat([L(4,1,[1,7])]));rec('RG04-UC03-06',x.id&&+x.o.total===1781.25&&x.it.length===10?'Pass':'Fail','UC03-06 ทุกเมนู ×1 (ก๋วยเตี๋ยว [N1,S1]) = 1,781.25',`id=${x.id} total=${x.o?.total} rows=${x.it.length}`)});
await T('RG04-UC03-14',async()=>{const x=await S('K19',[{menu_item_id:1,qty:1,price:1,unit_price:1,line_total:1}]);rec('RG04-UC03-14',x.id?(+x.o.total===55&&+x.it[0].line_total===55?'Pass':'Fail'):(x.r.status>=400&&gcheck(x.r).length===0?'Pass':'Fail'),'UC03-14 ราคาปลอม → ใช้ราคาจริง (หรือปฏิเสธ)',x.id?`id=${x.id} total=${x.o.total}`:x.r.text.slice(0,200))});
await T('RG04-UC03-15',async()=>{const x=await S('K20',[{menu_item_id:1,qty:1,user_id:B.id}]);rec('RG04-UC03-15',x.id?(x.o.user_id===A.id?'Pass':'Fail'):(x.r.status>=400?'Pass':'Fail'),'UC03-15 user_id ของ B → บิลเป็นของ A หรือปฏิเสธ',x.id?`id=${x.id} user=${x.o.user_id===A.id?'A':x.o.user_id}`:x.r.text.slice(0,200))});
await RT('RG04-UC03-16',[['id11',[L(11,1)]],['id12',[L(12,1)]]],'UC03-16 id11/12 ไม่พร้อมขาย → ปฏิเสธทั้งบิล');
await RT('RG04-UC03-17',[['qty 0',[L(1,0)]],['qty -1',[L(1,-1)]],['qty 1.5',[L(1,1.5)]],['qty "x"',[L(1,'x')]],['menu 9999',[L(9999,1)]],['qty 1e9',[L(1,1000000000)]]],'UC03-17 ข้อมูลผิด → ปฏิเสธ ไม่มีแถว ข้อความไม่เผยรายละเอียด');
// ---------- AC9 ----------
const md5=async()=>JSON.stringify([(await rest('/rest/v1/menu_option_groups?select=*&order=id')).json,(await rest('/rest/v1/menu_options?select=*&order=id')).json,(await rest('/rest/v1/menu_item_option_groups?select=*&order=menu_item_id,option_group_id')).json]);
const W=[['menu_option_groups','POST','',{code:'fake_g',name:'ปลอม',is_required:true,sort_order:99}],['menu_option_groups','PATCH','?id=eq.1',{name:'แก้'}],['menu_option_groups','DELETE','?id=gt.0',null],
 ['menu_options','POST','',{option_group_id:1,code:'fake',name:'ปลอม',sort_order:99,is_active:true}],['menu_options','PATCH','?id=eq.5',{is_active:false}],['menu_options','DELETE','?id=gt.0',null],
 ['menu_item_option_groups','POST','',{menu_item_id:1,option_group_id:1,sort_order:1}],['menu_item_option_groups','PATCH','?menu_item_id=eq.4',{sort_order:99}],['menu_item_option_groups','DELETE','?menu_item_id=gt.0',null]];
for(const [tc,tok,who] of [['UC06-076',null,'anon'],['UC06-077',tA,'A'],['UC06-078',tB,'B']])await T(tc,async()=>{const before=await md5();const t=[];let ok=true;
 for(const [tb,m,q,body] of W){const r=await rest(`/rest/v1/${tb}${q}`,{method:m,tok,body,headers:{Prefer:'return=representation'}});const rows=Array.isArray(r.json)?r.json.length:null;const den=r.status===401||r.status===403||r.json?.code==='42501'||rows===0;if(!den)ok=false;t.push(`${m} ${tb}${q}: ${r.status}${r.json?.code?' '+r.json.code:''}${rows!=null?' rows='+rows:''}`)}
 const after=await md5();const same=before===after;rec(tc,ok&&same?'Pass':'Fail',`${who}: 9 คำสั่งเขียน Master/ตารางเชื่อม ถูกปฏิเสธทั้งหมด · Master เท่าเดิม`,t.join(' | ')+` · Master same=${same}`)});
await T('UC06-079',async()=>{const q=['/rest/v1/menu_option_groups?select=*&order=id','/rest/v1/menu_options?select=*&order=id','/rest/v1/menu_item_option_groups?select=*&order=menu_item_id'];const an=[],aa=[];for(const p of q){an.push(await rest(p));aa.push(await rest(p,{tok:tA}))}
 const same=JSON.stringify(an.map(x=>x.json))===JSON.stringify(aa.map(x=>x.json));rec('UC06-079 (ปกติ)',an.every(x=>x.status===200)&&aa.every(x=>x.status===200)&&same&&an[0].json.length===2&&an[1].json.length===8&&an[1].json.every(x=>x.is_active)?'Pass':'Fail','anon = A (200) 2 กลุ่ม 8 ตัวเลือก active',`anon ${an.map(x=>x.status+':'+x.json.length)} A ${aa.map(x=>x.status+':'+x.json.length)} same=${same}`)});
await T('UC06-081',async()=>{const M=mocks();const k01=M.K01,k04=M.K04;const a1=await items(tA,k01);const aB=await items(tA,k04);const bA=await items(tB,k01);const bB=await items(tB,k04);const an=await rest('/rest/v1/order_item_options?select=*');const an2=await rest('/rest/v1/order_items?select=*');
 const aOpt=await rest('/rest/v1/order_item_options?select=order_item_id',{tok:tA});const bOpt=await rest('/rest/v1/order_item_options?select=order_item_id',{tok:tB});
 const ok=a1.length===2&&a1.every(i=>i.order_item_options.length===2)&&aB.length===0&&bA.length===0&&bB.length===1&&bB[0].order_item_options.length===2&&(an.status===401||(Array.isArray(an.json)&&an.json.length===0))&&(an2.status===401||(Array.isArray(an2.json)&&an2.json.length===0))&&bOpt.json.length===2;
 rec('UC06-081',ok?'Pass':'Fail','A เห็นของ A (รวมตัวเลือก); A อ่าน K04 ของ B = []; B อ่าน K01 = []; B เห็นของ B; anon 401/[]',`A K01 rows=${a1.length} opts=${a1.map(i=>i.order_item_options.length)}; A→K04=${aB.length}; B→K01=${bA.length}; B K04 rows=${bB.length} opts=${bB[0]?.order_item_options.length}; anon order_item_options=${an.status} ${an.text.slice(0,60)}; anon order_items=${an2.status}; A all opts=${aOpt.json.length}; B all opts=${bOpt.json.length}`)});
await T('UC06-082',async()=>{const M=mocks();const it=await items(tA,M.K01);const iid=it[0].id;const t=[];let ok=true;
 const ops=[['order_items','POST','',{order_id:M.K01,menu_item_id:1,name_snapshot:'x',unit_price_snapshot:1,qty:1,line_total:1}],['order_items','PATCH',`?id=eq.${iid}`,{qty:5}],['order_items','DELETE',`?id=eq.${iid}`,null],
  ['order_item_options','POST','',{order_item_id:iid,option_group_id:1,option_id:2,group_name_snapshot:'ชนิดเส้น',option_name_snapshot:'แก้ไข'}],['order_item_options','PATCH',`?order_item_id=eq.${iid}`,{option_name_snapshot:'แก้ไข'}],['order_item_options','DELETE',`?order_item_id=eq.${iid}`,null]];
 for(const [tb,m,q,body] of ops){const r=await rest(`/rest/v1/${tb}${q}`,{method:m,tok:tA,body,headers:{Prefer:'return=representation'}});const rows=Array.isArray(r.json)?r.json.length:null;const den=r.status===401||r.status===403||r.json?.code==='42501'||rows===0;if(!den)ok=false;t.push(`${m} ${tb}: ${r.status}${r.json?.code?' '+r.json.code:''}${rows!=null?' rows='+rows:''}`)}
 const it2=await items(tA,M.K01);const same=JSON.stringify(it)===JSON.stringify(it2);rec('UC06-082',ok&&same?'Pass':'Fail','A เขียน order_items/order_item_options ไม่ได้ · snapshot K01 เท่าเดิม',t.join(' | ')+' · K01 same='+same)});
rec('UC06-085','N/A','ถ้าไม่มีฟังก์ชันอื่นของ UC06 นอกจาก place_order = N/A','ฟังก์ชันใน public (SQL-RO): admin_order_report, handle_new_user, is_admin, place_order, set_updated_at — ไม่มีฟังก์ชันใหม่ของ UC06 → N/A');
fs.writeFileSync(EV+'rest_rejects.json',JSON.stringify({at:ict(),rejects,samples},null,1));
fs.writeFileSync(EV+'rest_results.json',JSON.stringify((await import('./uc06rt_common.mjs')).results,null,1));
