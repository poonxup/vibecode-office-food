// UC06 retest v1.6.1 (203): UC06-033 rerun with diagnostics (12 combinations in one cart). No bill is created.
import {URL,A,rec,ict,browser,open,login,save,EV} from './uc06rt_common.mjs';
import {openDlg,pick,okBtn,dlg,cart,cstr,reload} from './uc06rt_ui_lib.mjs';
const {ctx,page}=await open(1280,900);await login(page,A);const reqLog=[];page.on('requestfinished',r=>{if(/menu_item_option_groups/.test(r.url()))reqLog.push(Date.now())});
const steps=[];let fail=null;
try{await reload(page);outer:for(const n of [1,2,3,4,5,6])for(const s of [7,8]){const t0=Date.now();try{await page.click('.menu-card[data-id="4"]');await page.waitForSelector('#opt-dialog[open]',{timeout:8000})}catch(e){fail={n,s,ms:Date.now()-t0,dlg:await dlg(page),state:await page.evaluate(()=>({dialogs:document.querySelectorAll('dialog').length,openDialogs:document.querySelectorAll('dialog[open]').length,active:document.activeElement?.tagName+'#'+document.activeElement?.id,body:document.body.innerText.slice(0,200)}))};await page.screenshot({path:EV+'rt_033_stuck.png'});break outer}
 await pick(page,[n,s]);await okBtn(page);await page.waitForFunction(()=>!document.querySelector('#opt-dialog[open]'),null,{timeout:5000}).catch(()=>{});await page.waitForTimeout(150);steps.push(`${n}+${s}:${Date.now()-t0}ms`)}
 }catch(e){fail={err:e.message.slice(0,200)}}
const c=await cart(page);await page.screenshot({path:EV+'rt_033_12_combos.png',fullPage:true});
const u=new Set(c.lines.map(l=>l.opts));
rec('UC06-033 (rerun)',!fail&&c.lines.length===12&&u.size===12&&c.lines.every(l=>l.qty===1&&/^50\.00/.test(l.total))&&c.qty==='12 ชิ้น'&&/^600\.00/.test(c.total)?'Pass':'Fail','12 บรรทัด ข้อความไม่ซ้ำ 50.00 qty 1 · 12 ชิ้น 600.00',`fail=${JSON.stringify(fail)} steps=${steps.join(' ')} cart=${cstr(c)} optionRequests=${reqLog.length}`,'rt_033_12_combos.png');
await ctx.close();save(EV+'rt_033.json');await browser.close();
