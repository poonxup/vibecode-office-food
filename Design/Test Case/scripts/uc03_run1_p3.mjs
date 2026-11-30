// UC03 Run 1 phase 3 (203): UC03-09 re-run (B's mock order temporarily removed via owner SQL) then recreate B's mock order v1.2 via UI
import fs from 'fs';
import {EV,B,rec,token,myOrders,browser,open,login,add,confirmAndWait,openHistory,save} from './uc03_common.mjs';
const st=JSON.parse(fs.readFileSync('uc03_state.json','utf8'));const tB=await token(B);
const before=await myOrders(tB);
let {ctx,page}=await open();await login(page,B);let h=await openHistory(page);
await page.screenshot({path:EV+'UC03-09_empty_state_B_rerun.png',fullPage:true});
rec('UC03-09',before.length===0&&h.cards.length===0&&/ยังไม่มี/.test(h.msg)?'Pass':'Fail','B (ยังไม่มีออเดอร์) เปิดประวัติ: แสดงข้อความสถานะว่างภาษาไทย ไม่มีรายการ (รันซ้ำ)',`REST B orders=${before.length}; msg="${h.msg}", cards=${h.cards.length}`,'UC03-09_empty_state_B_rerun.png');
await page.evaluate(()=>{location.hash=''});await page.waitForTimeout(500);
await add(page,6,1);await add(page,7,1);const after=await confirmAndWait(page);const bo=await myOrders(tB);st.B1_old=st.B1;st.B1=bo[0].id;
h=await openHistory(page);
rec('UC03-B1',bo.length===1&&Number(bo[0].total)===209.75&&after.success&&h.cards.length===1&&h.cards[0].total.startsWith('209.75')?'Pass':'Fail','(mock data v1.2, สร้างใหม่) B สั่ง id6 x1 + id7 x1 ผ่าน UI → 1 ออเดอร์ total 209.75 ประวัติแสดง 1 บิล',`B orders=${bo.length}, id=${bo[0]?.id}, total=${bo[0]?.total}, history cards=${h.cards.length}`);
await ctx.close();await browser.close();fs.writeFileSync('uc03_state.json',JSON.stringify(st,null,1));save('results_uc03_run1.json');
