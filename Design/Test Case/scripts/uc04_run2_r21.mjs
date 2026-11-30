// UC04 Run 2 (203): retest UC04-21 only (TC v1.2, avatar always uppercase) — user A only; metadata via A's own PUT /auth/v1/user, restored exactly
import fs from 'fs';
import {A,rec,ict,token,getUser,setMeta,browser,open,login,header,save} from './uc04_common.mjs';
const EV='evidence_uc04_r2/';const log=[];
const before=(await getUser(await token(A))).user_metadata;log.push(`${ict()} BEFORE A user_metadata=${JSON.stringify(before)}`);
const eq=(a,b)=>JSON.stringify(Object.keys(a).sort().map(k=>[k,a[k]]))===JSON.stringify(Object.keys(b).sort().map(k=>[k,b[k]]));
if(!eq(before,A.m0))throw new Error('A metadata not at M-00 before retest: '+JSON.stringify(before));
const mat=[['a',{given_name:'john',family_name:'smith'},'john smith','J'],['b',{given_name:' Ann',family_name:'Lee'},'Ann Lee','A'],['c',{given_name:'😀Ann',family_name:'Lee'},'😀Ann Lee','😀'],['d',{given_name:'สมชาย',family_name:'ใจดี'},'สมชาย ใจดี','ส'],['e',{given_name:'เอกชัย',family_name:'ดี'},'เอกชัย ดี','เ']];
const r=[];
for(const [k,m,name,exp] of mat){await setMeta(A,{mock:true,...m});log.push(`${ict()} SET M-15${k} ${JSON.stringify({mock:true,...m})}`);
 for(const [w,h] of [[1280,800],[360,740]]){const {ctx,page}=await open(w,h);await login(page,A);const hd=await header(page);await page.screenshot({path:EV+`UC04-21_${k}_${w}.png`,clip:{x:0,y:0,width:w,height:260}});await ctx.close();
  const a=hd.avatar;r.push({k,w,name:hd.name.text,expName:name,avatar:a.text,exp,ok:a.text===exp&&hd.name.text===name,size:`${a.st.w}x${a.st.h}`,radius:a.st.br,circle:Math.abs(a.st.w-a.st.h)<1&&a.st.w===40&&parseFloat(a.st.br)>=a.st.w/2-0.5,broken:a.text.includes('\uFFFD'),len:[...a.text].length})}}
await setMeta(A,A.m0);const after=(await getUser(await token(A))).user_metadata;const restoredAt=ict();log.push(`${restoredAt} RESTORE A user_metadata=${JSON.stringify(after)} equal_to_before=${eq(after,before)}`);
fs.writeFileSync(EV+'UC04-21_avatar_matrix.json',JSON.stringify(r,null,1));fs.writeFileSync(EV+'UC04-21_mock_changes_log.txt',log.join('\n')+'\n');
rec('UC04-21',r.every(x=>x.ok&&x.circle&&!x.broken&&x.len===1)&&eq(after,before)?'Pass':'Fail','(TC v1.2) a john smith→J · b " Ann"→A (ชื่อ Ann Lee) · c 😀 ครบตัว · d ส · e เ · วงกลม 40x40 ที่ 1280 และ 360; คืน metadata A ตรงตัว',r.map(x=>`${x.k}@${x.w}: "${x.name}" avatar=${x.avatar} ${x.size} r=${x.radius} ${x.ok&&x.circle&&!x.broken?'✔':'✘'}`).join(' | ')+` ; restored ${restoredAt} equal=${eq(after,before)}`,'UC04-21_a_1280.png, UC04-21_a_360.png, UC04-21_c_1280.png, UC04-21_e_360.png, UC04-21_avatar_matrix.json, UC04-21_mock_changes_log.txt');
await browser.close();save('results_uc04_run2.json');
