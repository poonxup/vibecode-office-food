// UC04-15 (203): run ONLY while B's auth email is temporarily the long address (admin SQL), then restore immediately
import {EV,B,rec,ict,browser,open,login,header,badText,token,save} from './uc04_common.mjs';
const LONG='uc04.very.long.email.address.for.ellipsis.testing.b@example.com';
const mode=process.argv[2];
if(mode==='check'){const r=[];for(const [w,hh] of [[1280,800],[768,800],[360,740]]){const {ctx,page}=await open(w,hh);await login(page,B,LONG);if(await page.isVisible('#user-menu-toggle'))await page.click('#user-menu-toggle'),await page.waitForTimeout(300);
  const h=await header(page);await page.screenshot({path:EV+`UC04-15_long_email_${w}.png`,clip:{x:0,y:0,width:w,height:360}});
  r.push({w,text:h.email.text,title:h.email.title,to:h.email.st.to,sw:h.email.st.sw,cw:h.email.st.cw,ox:h.ox,name:h.name.text,bad:badText(h)});await ctx.close()}
 console.log('CHECK',ict(),JSON.stringify(r));
 const ok=r.every(x=>x.text===LONG&&x.title===LONG&&x.to==='ellipsis'&&x.sw>x.cw&&!x.ox&&x.bad.length===0);
 rec('UC04-15a',ok?'Pass':'Fail','อีเมลยาว (ชั่วคราว) ที่ 1280/768/360: ตัดด้วย … (text-overflow ellipsis + ถูกตัดจริง), title = อีเมลเต็ม, ไม่ล้นแนวนอน',JSON.stringify(r),'UC04-15_long_email_1280.png, UC04-15_long_email_360.png');}
if(mode==='verify'){let api='';try{await token(B);api='200'}catch(e){api=e.message}const {ctx,page}=await open();let ui='';try{await login(page,B);const h=await header(page);ui=`${h.name.text} / ${h.email.text}`}catch(e){ui='FAIL '+e.message}await ctx.close();
 let oldLong='';try{await token(B,LONG);oldLong='200 (ยังล็อกอินด้วยอีเมลยาวได้!)'}catch(e){oldLong='rejected'}
 console.log('VERIFY',ict(),api,ui,oldLong);rec('UC04-15b',api==='200'&&ui==='Mock User B / '+B.e&&oldLong==='rejected'?'Pass':'Fail','หลังคืนอีเมล: B ล็อกอินด้วยอีเมลเดิมได้ (password grant 200 + UI) และอีเมลยาวใช้ไม่ได้แล้ว',`password grant=${api}; UI=${ui}; ล็อกอินด้วยอีเมลยาว=${oldLong}`);}
await browser.close();save('results_uc04_run1.json');
