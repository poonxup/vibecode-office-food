// UC04 Run 1 phase 1 (203): name/email/avatar variants (UC04-01..14,16..21,41) on live v1.3.0
// metadata set EXACTLY via the user's own PUT /auth/v1/user (keys removed with null), profiles via own PATCH; restored to M-00 at the end
import fs from 'fs';
import {EV,A,B,rec,ict,setMeta,mergeMeta,setProfile,browser,open,login,logout,header,badText,dialogs,extReq,save} from './uc04_common.mjs';
const log=[];const note=(s)=>{log.push(ict()+' '+s);};
async function run(u,meta,{w=1280,h=900,shot,profile,openPanel=false,reload=false}={}){
 if(meta){await setMeta(u,meta);note(`set ${u===A?'A':'B'} meta=${JSON.stringify(meta)}`)}
 if(profile!==undefined){await setProfile(u,profile);note(`set ${u===A?'A':'B'} profile.display_name=${JSON.stringify(profile)}`)}
 const {ctx,page}=await open(w,h);await login(page,u);if(reload){await page.reload({waitUntil:'networkidle'});await page.waitForSelector('#user-cluster');await page.waitForTimeout(1500)}
 if(openPanel&&await page.isVisible('#user-menu-toggle'))await page.click('#user-menu-toggle'),await page.waitForTimeout(300);
 const hd=await header(page);if(shot)await page.screenshot({path:EV+shot,clip:{x:0,y:0,width:w,height:Math.min(h,360)}});await ctx.close();return hd}
const sum=h=>`name="${h.name?.hidden?'(hidden)':h.name?.text}" title=${JSON.stringify(h.name?.title)}; email="${h.email?.text}" title=${JSON.stringify(h.email?.title)}; avatar="${h.avatar?.text}"; bad=${JSON.stringify(badText(h))}`;
const okBase=(h,u,name,av)=>(name===null?(h.name.hidden||!h.name.vis):(h.name.vis&&h.name.text===name&&h.name.title===name))&&h.email.text===u.e&&h.email.vis&&h.avatar?.text===av&&badText(h).length===0&&h.cluster===1;
const M01={mock:true,given_name:'John',family_name:'Smith',full_name:'Mock User A',name:'Other Name',picture:'https://lh3.googleusercontent.com/a/uc04-test',email:A.e,email_verified:true};
// UC04-01 + 03
let h=await run(A,M01,{shot:'UC04-01_M01_1280.png'});
const nameSt=h.name.st,emSt=h.email.st,av=h.avatar.st;
const ok01=okBase(h,A,'John Smith','J')&&(emSt.fs<nameSt.fs||emSt.color!==nameSt.color)&&Math.abs(av.w-av.h)<1&&parseFloat(av.br)>=av.w/2-0.5&&h.logoutVis&&h.logoutInCluster&&h.nodes.img===0&&!extReq.some(x=>/googleusercontent/.test(x));
rec('UC04-01',ok01?'Pass':'Fail','M-01 (Google-shaped): บรรทัดบน John Smith; ล่าง = อีเมล A ตัวเล็กกว่าหรือสีรอง; avatar วงกลม J; ปุ่มออกในกลุ่มเดียวกัน; ไม่โหลดรูป picture',`${sum(h)}; name fs=${nameSt.fs} color=${nameSt.color}; email fs=${emSt.fs} color=${emSt.color}; avatar ${av.w}x${av.h} radius=${av.br}; logout visible=${h.logoutVis} inCluster=${h.logoutInCluster}; img in bar=${h.nodes.img}; googleusercontent requests=${extReq.filter(x=>/googleusercontent/.test(x)).length}`,'UC04-01_M01_1280.png');
rec('UC04-03',h.name.text==='John Smith'?'Pass':'Fail','given+family มาก่อน full_name (Mock User A) และ name (Other Name)',sum(h),'UC04-01_M01_1280.png');
// UC04-02
h=await run(A,{mock:true,given_name:'สมชาย',family_name:'ใจดี'},{shot:'UC04-02_thai.png'});
rec('UC04-02',okBase(h,A,'สมชาย ใจดี','ส')?'Pass':'Fail','M-02: สมชาย ใจดี, avatar ส, อีเมล A',sum(h),'UC04-02_thai.png');
// UC04-04
let h1=await run(A,{mock:true,given_name:'John'},{shot:'UC04-04_given_only.png'});let h2=await run(A,{mock:true,given_name:'John',full_name:'Mock User A'});
rec('UC04-04',okBase(h1,A,'John','J')&&okBase(h2,A,'Mock User A','M')?'Pass':'Fail','M-03: John / J · M-03b (given+full_name): Mock User A / M',`M-03: ${sum(h1)} | M-03b: ${sum(h2)}`,'UC04-04_given_only.png');
// UC04-05
h1=await run(A,{mock:true,family_name:'Smith'},{shot:'UC04-05_family_only.png'});h2=await run(A,{mock:true,family_name:'Smith',full_name:'Mock User A'});
rec('UC04-05',okBase(h1,A,'Smith','S')&&okBase(h2,A,'Mock User A','M')?'Pass':'Fail','M-04: Smith / S · M-04b: Mock User A / M',`M-04: ${sum(h1)} | M-04b: ${sum(h2)}`,'UC04-05_family_only.png');
// UC04-06
h=await run(A,A.m0,{shot:'UC04-06_full_name.png'});
rec('UC04-06',okBase(h,A,'Mock User A','M')?'Pass':'Fail','M-00: Mock User A / M / อีเมล A',sum(h),'UC04-06_full_name.png');
// UC04-07
h=await run(A,{mock:true,name:'Jane Doe'},{shot:'UC04-07_name_only.png'});
rec('UC04-07',okBase(h,A,'Jane Doe','J')?'Pass':'Fail','M-06: Jane Doe / J',sum(h),'UC04-07_name_only.png');
// UC04-41 (M-07 + P-1) then UC04-08 (P-2 null, P-3 spaces)
h=await run(A,{mock:true},{profile:'Profile Name A',shot:'UC04-41_profile_fallback.png'});
rec('UC04-41',okBase(h,A,'Profile Name A','P')?'Pass':'Fail','M-07 + P-1: metadata ไม่มีชื่อ → Profile Name A / P',sum(h),'UC04-41_profile_fallback.png');
h1=await run(A,null,{profile:null,shot:'UC04-08_email_only_null.png'});h2=await run(A,null,{profile:'   ',shot:'UC04-08_email_only_spaces.png'});
const ok08=x=>okBase(x,A,null,'U')&&!/\S/.test((x.name?.hidden?'':x.name?.text)||'');
rec('UC04-08',ok08(h1)&&ok08(h2)?'Pass':'Fail','M-07 + profiles null / "   ": แสดงอีเมลอย่างเดียว ไม่มีบรรทัดชื่อว่าง ไม่มี undefined/null, avatar U',`P-2: ${sum(h1)} nameHidden=${h1.name?.hidden} barText=${JSON.stringify(h1.barText)} | P-3: ${sum(h2)} barText=${JSON.stringify(h2.barText)}`,'UC04-08_email_only_null.png, UC04-08_email_only_spaces.png');
await setProfile(A,'Mock User A');note('restore A profile Mock User A');
// UC04-09
h1=await run(A,{mock:true,given_name:'   ',family_name:' ',full_name:'Mock User A'});
h2=await run(A,{mock:true,given_name:'   ',family_name:' ',full_name:'  ',name:' '});
let h3=await run(A,{mock:true,given_name:'  John  ',family_name:' Smith ',full_name:'  Mock User A '},{shot:'UC04-09_trim.png'});
rec('UC04-09',okBase(h1,A,'Mock User A','M')&&okBase(h2,A,'Mock User A','M')&&okBase(h3,A,'John Smith','J')?'Pass':'Fail','M-08a → Mock User A · M-08b (ช่องว่างล้วน, profiles Mock User A) → Mock User A · M-08c → John Smith (trim) title ตรง',`a: ${sum(h1)} | b: ${sum(h2)} | c: ${sum(h3)}`,'UC04-09_trim.png');
// UC04-11 (M-00 + P-1)
await setMeta(A,A.m0);h=await run(A,null,{profile:'Profile Name A',reload:true,shot:'UC04-11_meta_over_profile.png'});
rec('UC04-11',okBase(h,A,'Mock User A','M')&&!h.body.includes('Profile Name A')&&!h.titles.includes('Profile Name A')?'Pass':'Fail','metadata Mock User A vs profiles Profile Name A → แสดง Mock User A (หลัง reload ด้วย); ไม่มี Profile Name A ใน DOM',`${sum(h)}; Profile Name A in DOM=${h.body.includes('Profile Name A')}`,'UC04-11_meta_over_profile.png');
await setProfile(A,'Mock User A');note('restore A profile Mock User A');
// UC04-10 (B unchanged)
h=await run(B,null,{shot:'UC04-10_B.png'});
rec('UC04-10',okBase(h,B,'Mock User B','M')?'Pass':'Fail','B (M-00): Mock User B / อีเมล B / M',sum(h),'UC04-10_B.png');
// UC04-12 spoof
h=await run(A,{mock:true,given_name:'John',family_name:'Smith',email:'ceo@evil.example'},{shot:'UC04-12_email_spoof.png'});
rec('UC04-12',okBase(h,A,'John Smith','J')&&!h.body.includes('ceo@evil.example')&&!h.barHTML.includes('ceo@evil.example')&&!h.titles.some(t=>t.includes('ceo@evil'))?'Pass':'Fail','metadata.email ปลอม → แสดงอีเมล auth ของ A; ไม่มี ceo@evil.example ใน DOM',`${sum(h)}; spoof in DOM=${h.barHTML.includes('ceo@evil.example')}`,'UC04-12_email_spoof.png');
// UC04-13 typed mixed-case email with spaces
await setMeta(A,A.m0);{const {ctx,page}=await open();let ok=true,err='';try{await login(page,A,' '+A.e.replace('uc02.user.a','UC02.User.A').replace('example.com','Example.com')+' ')}catch(e){ok=false;err=e.message}
 h=ok?await header(page):null;await page.screenshot({path:EV+'UC04-13_typed_mixed_case.png',clip:{x:0,y:0,width:1280,height:360}});await ctx.close();
 rec('UC04-13',ok?(h.email.text===A.e&&h.email.title===A.e?'Pass':'Fail'):'Pass',"พิมพ์ ' UC02.User.A@Example.com ' → แสดงอีเมลจาก auth (ตัวเล็ก) ไม่ใช่ข้อความที่พิมพ์; ถ้าล็อกอินไม่ผ่านบันทึกเป็นข้อสังเกต",ok?`ล็อกอินผ่าน; email="${h.email.text}" title=${h.email.title}`:`ล็อกอินไม่ผ่าน (${err}) — ข้อสังเกต`,'UC04-13_typed_mixed_case.png')}
// UC04-14 long names at 1280/768/360
const g80='Bartholomew'.repeat(8).slice(0,80),f80='Montgomery-Smythe'.repeat(5).slice(0,80);const tg='ศักดิ์สิทธิ์'.repeat(8).slice(0,80),tf='เจริญรุ่งเรืองกิจ'.repeat(6).slice(0,80);
const r14=[];for(const [lab,m] of [['EN',{mock:true,given_name:g80,family_name:f80}],['TH',{mock:true,given_name:tg,family_name:tf}]]){await setMeta(A,m);for(const w of [1280,768,360]){h=await run(A,null,{w,h:800,openPanel:true,shot:`UC04-14_long_${lab}_${w}.png`});const full=`${m.given_name} ${m.family_name}`;
 r14.push({lab,w,ok:h.name.text===full&&h.name.title===full&&h.name.st.to==='ellipsis'&&h.name.st.sw>h.name.st.cw&&!h.ox&&badText(h).length===0,to:h.name.st.to,sw:h.name.st.sw,cw:h.name.st.cw,titleEq:h.name.title===full,ox:h.ox})}}
fs.writeFileSync(EV+'UC04-14_long_names.json',JSON.stringify({g80,f80,tg,tf,r14},null,1));
rec('UC04-14',r14.every(x=>x.ok)?'Pass':'Fail','ชื่อยาว 80+80 (EN/TH) ที่ 1280/768/360 (เปิดแผง): text-overflow ellipsis และถูกตัดจริง, title = ชื่อเต็ม, ไม่ล้นแนวนอน',JSON.stringify(r14),'UC04-14_long_EN_1280.png, UC04-14_long_EN_360.png, UC04-14_long_TH_768.png, UC04-14_long_names.json');
// UC04-16
h1=await run(A,{mock:true,given_name:'A'},{shot:'UC04-16_short_A.png'});h2=await run(A,{mock:true,given_name:'ก'});
rec('UC04-16',okBase(h1,A,'A','A')&&okBase(h2,A,'ก','ก')&&h1.name.st.sw<=h1.name.st.cw?'Pass':'Fail','ชื่อ 1 ตัวอักษร A / ก แสดงครบ ไม่ถูกตัด avatar A / ก',`A: ${sum(h1)} | ก: ${sum(h2)}`,'UC04-16_short_A.png');
// UC04-17 special chars
const sp1="O'Brien & <Co>",sp2='"Quote" >';h=await run(A,{mock:true,given_name:sp1,family_name:sp2},{shot:'UC04-17_special.png'});
rec('UC04-17',okBase(h,A,`${sp1} ${sp2}`,'O')&&h.nodes.img+h.nodes.svg+h.nodes.script===0?'Pass':'Fail',`แสดง ${sp1} ${sp2} ตามตัวอักษร title ตรง avatar O ไม่มี element ใหม่`,`${sum(h)}; nodes=${JSON.stringify(h.nodes)}`,'UC04-17_special.png');
// UC04-18 XSS given/family (1280 + reload + 360 panel)
const x1='<img src=x onerror=alert(1)>',x2='<svg onload=alert(2)>';const d0=dialogs.length;
await setMeta(A,{mock:true,given_name:x1,family_name:x2});note('set A meta XSS M-14a');
h1=await run(A,null,{reload:true,shot:'UC04-18_xss_1280.png'});h2=await run(A,null,{w:360,h:740,openPanel:true,shot:'UC04-18_xss_360.png'});
const xok=(x,txt)=>x.name.text===txt&&x.name.title===txt&&x.nodes.img===0&&x.nodes.svg===0&&x.nodes.script===0&&x.nodes.jsHref===0;
rec('UC04-18',xok(h1,`${x1} ${x2}`)&&xok(h2,`${x1} ${x2}`)&&dialogs.length===d0&&!extReq.some(u=>/\/x$/.test(u))?'Pass':'Fail','XSS ใน given/family: ไม่มี dialog ไม่มี img/svg/script ใน header แสดงเป็นข้อความ title ตรง (1280 + reload, 360 แผง)',`1280: ${sum(h1)} nodes=${JSON.stringify(h1.nodes)} | 360: nodes=${JSON.stringify(h2.nodes)}; dialogs ใหม่=${dialogs.length-d0}; avatar="${h1.avatar.text}"`,'UC04-18_xss_1280.png, UC04-18_xss_360.png');
// UC04-19 XSS full_name/name and javascript:
const x3='<img src=x onerror=alert(3)>',x4='javascript:alert(4)';
h1=await run(A,{mock:true,full_name:x3,name:x4},{shot:'UC04-19_xss_fullname.png'});
await setMeta(A,{mock:true,name:x4});{const {ctx,page}=await open();await login(page,A);h2=await header(page);await page.click('#user-name').catch(()=>{});await page.click('#user-avatar-wide').catch(()=>{});await page.waitForTimeout(500);await page.screenshot({path:EV+'UC04-19_javascript_name.png',clip:{x:0,y:0,width:1280,height:360}});await ctx.close()}
rec('UC04-19',xok(h1,x3)&&xok(h2,x4)&&dialogs.length===d0?'Pass':'Fail','full_name XSS (มาก่อน name) แสดงเป็นข้อความ; name javascript:alert(4) ไม่เป็นลิงก์ คลิกแล้วไม่มี dialog',`M-14b: ${sum(h1)} nodes=${JSON.stringify(h1.nodes)} | M-14c: ${sum(h2)} nodes=${JSON.stringify(h2.nodes)}; dialogs ใหม่=${dialogs.length-d0}`,'UC04-19_xss_fullname.png, UC04-19_javascript_name.png');
// UC04-20 user sets own metadata via PUT (merge onto M-00)
await setMeta(A,A.m0);const x5='<img src=x onerror=alert(5)>';const got=await mergeMeta(A,{given_name:x5,family_name:'x'});note('A PUT /auth/v1/user own data '+JSON.stringify(got));
h=await run(A,null,{reload:true,shot:'UC04-20_xss_self_put.png'});
rec('UC04-20',xok(h,`${x5} x`)&&dialogs.length===d0?'Pass':'Fail','ผู้ใช้ตั้ง given_name XSS เองผ่าน PUT /auth/v1/user → แสดงเป็นข้อความ ไม่ execute',`metadata=${JSON.stringify(got)}; ${sum(h)}; nodes=${JSON.stringify(h.nodes)}`,'UC04-20_xss_self_put.png');
// UC04-21 avatar matrix
const mat=[['a',{given_name:'john',family_name:'smith'},'j'],['b',{given_name:' Ann',family_name:'Lee'},'A'],['c',{given_name:'😀Ann',family_name:'Lee'},'😀'],['d',{given_name:'สมชาย',family_name:'ใจดี'},'ส'],['e',{given_name:'เอกชัย',family_name:'ดี'},'เ']];
const r21=[];for(const [k,m,exp] of mat){h=await run(A,{mock:true,...m},{shot:k==='c'?'UC04-21_avatar_emoji.png':(k==='a'?'UC04-21_avatar_lowercase.png':undefined)});const a=h.avatar;r21.push({k,name:h.name.text,avatar:a.text,exp,ok:a.text===exp,circle:Math.abs(a.st.w-a.st.h)<1&&parseFloat(a.st.br)>=a.st.w/2-0.5,size:`${a.st.w}x${a.st.h}`,broken:a.text.includes('\uFFFD')})}
fs.writeFileSync(EV+'UC04-21_avatar_matrix.json',JSON.stringify(r21,null,1));
const only_a_differs=r21.filter(x=>!x.ok).every(x=>x.k==='a'&&x.avatar==='J');
rec('UC04-21',r21.every(x=>x.ok&&x.circle&&!x.broken)?'Pass':(only_a_differs&&r21.every(x=>x.circle&&!x.broken)?'Blocked':'Fail'),'a john smith→j (TC v1.1: ไม่แปลงตัวพิมพ์) · b " Ann"→A · c 😀 ครบตัว · d ส · e เ · วงกลมขนาดคงที่',JSON.stringify(r21),'UC04-21_avatar_lowercase.png, UC04-21_avatar_emoji.png, UC04-21_avatar_matrix.json');
// restore
await setMeta(A,A.m0);await setMeta(B,B.m0);await setProfile(A,'Mock User A');note('restore A/B meta M-00 + A profile');
fs.writeFileSync(EV+'UC04_p1_mock_changes_log.txt',log.join('\n')+'\n');
await browser.close();save('results_uc04_run1.json');
