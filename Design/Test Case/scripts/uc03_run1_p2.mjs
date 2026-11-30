// UC03 Run 1 phase 2 (203): UC03-18 snapshot — run ONLY while menu id1 is temporarily changed via owner SQL (price 59.00, name suffix), then restore immediately
import fs from 'fs';
import {EV,A,rec,token,myOrders,browser,allConsole,open,login,openHistory,openDetail,save} from './uc03_common.mjs';
const st=JSON.parse(fs.readFileSync('uc03_state.json','utf8'));
let {ctx,page}=await open();
const card=await page.evaluate(()=>{const c=document.querySelector('.menu-card[data-id="1"]');return c.innerText.replace(/\s+/g,' ')});
await login(page,A);const h=await openHistory(page);const c=h.cards.find(x=>x.id===st.A1);
const d=await openDetail(page,st.A1);await page.screenshot({path:EV+'UC03-18_snapshot_after_price_change.png',fullPage:true});
const db=(await myOrders(await token(A))).find(x=>x.id===st.A1);const i1=db.order_items.find(i=>i.menu_item_id===1);
const ok=/59\.00/.test(card)&&c.lines.some(l=>l.startsWith('ข้าวกะเพราหมูสับไข่ดาว ×')&&l.includes('55.00'))&&c.total.startsWith('155.50')&&d.lines.some(l=>l.name==='ข้าวกะเพราหมูสับไข่ดาว'&&l.calc.startsWith('55.00')&&l.total.startsWith('110.00'))&&d.grand.startsWith('155.50')&&Number(i1.unit_price_snapshot)===55&&i1.name_snapshot==='ข้าวกะเพราหมูสับไข่ดาว';
rec('UC03-18',ok?'Pass':'Fail','เปลี่ยนชื่อ+ราคาเมนู id1 ชั่วคราว (55.00→59.00) หลังสั่ง → ประวัติ/รายละเอียด/DB ของบิลเดิมยังเป็นชื่อเดิมและ 55.00 (ยอด 155.50); แล้วคืนค่าทันที',`เมนูบนเว็บตอนนั้น="${card.slice(0,80)}"; history line="${c.lines[0]}" total=${c.total}; detail=${JSON.stringify(d.lines[0])} grand=${d.grand}; DB snapshot=${i1.name_snapshot} ${i1.unit_price_snapshot}`,'UC03-18_snapshot_after_price_change.png');
await ctx.close();await browser.close();save('results_uc03_run1.json');
