# UC06 Run 1 (203) — build report from evidence_uc06_r1/*.json (results of uc06_r1_*.mjs) + SQL-RO snapshots
import json,shutil,os,glob,sys,re
sys.path.insert(0,'.');from gen_report_uc06 import build
TC='/workspace/vibecode/Design/Test Case/';EV='evidence_uc06_r1/'
L=lambda f:json.load(open(EV+f))
def AC(tc):
    n=int(re.match(r'UC06-(\d+)',tc).group(1))
    for a,(lo,hi,extra) in {1:(1,7,[122]),2:(8,13,[123]),3:(14,19,[]),4:(20,25,[]),5:(26,29,[]),6:(30,36,[125]),7:(37,50,[]),8:(51,75,[124]),9:(76,85,[]),10:(86,93,[]),11:(95,105,[]),12:(106,121,[126,127])}.items():
        if lo<=n<=hi or n in extra: return a
src={}
for f in ['ui1.json','rest_results.json','window.json','ui2.json','ui3.json','ui3b.json','ui3c.json','uc05.json']:
    d=L(f);res=d['results'] if isinstance(d,dict) else d
    for r in res: src.setdefault(r['tc'],[]).append(dict(r,src=f))
def g(tc,f=None):
    xs=src[tc]; xs=[x for x in xs if f is None or x['src']==f]; return dict(xs[-1])
rows=[];sub=[]
def main(tc,status=None,expected=None,actual=None,ev=None,at=None,base=None):
    r=dict(base) if base else {'tc':tc,'status':'','expected':'','actual':'','ev':''}
    r['tc']=tc;r['ac']=AC(tc)
    for k,v in (('status',status),('expected',expected),('actual',actual),('ev',ev),('at',at)):
        if v is not None: r[k]=v
    r.pop('src',None);rows.append(r);return r
def addsub(tc,r,ev=None):
    x=dict(r);x['tc']=tc;x.pop('src',None);x['ac']=AC(tc.split('/')[0]) if tc.startswith('UC06') else 12
    if ev is not None:x['ev']=ev
    sub.append(x)
SB=L('snapshot_before.json');SA=L('snapshot_after.json');CK=L('sql_checks_during.json');WL=L('window_log.json')
# ---------- AC1 ----------
for t in ['UC06-001','UC06-002','UC06-003','UC06-004','UC06-005']: main(t,base=g(t),ev='ac1_master_anon.json')
mm=[];mj=json.load(open('../Design/data/menu_items.json'));db={r['id']:r for r in CK['menu_rows']}
mm=[m['id'] for m in mj if not(db.get(m['id']) and db[m['id']]['name']==m['name'] and float(db[m['id']]['price'])==float(m['price']) and db[m['id']]['is_available']==m['is_available'] and db[m['id']]['sort_order']==m['sort_order'])]
main('UC06-006','Pass' if not mm and SB['menu']=='12/10/1781.25' and max(db)==12 else 'Fail','12 / ขายได้ 10 / 1,781.25 · ทุกแถวตรง menu_items.json · ก๋วยเตี๋ยวเรือ 50.00 · ไม่เกิน id 12',f"SQL-RO {CK['at_ict']} ICT: menu={SB['menu']} · แถวไม่ตรง json={mm} · id สูงสุด={max(db)} · id4={db[4]['name']} {db[4]['price']}",'sql_checks_during.json,snapshot_before.json',CK['at_ict'])
cols=SB['master_columns'];bad=[c for c in cols if re.search(r'price|amount|extra|surcharge|cost',c.split(':')[0],re.I)]
main('UC06-007','Pass' if not bad else 'Fail','ไม่มีคอลัมน์ราคา/ส่วนเพิ่มในตาราง Master ทั้ง 3',f"information_schema.columns: {cols} · คอลัมน์ลักษณะราคา={bad} · OpenAPI /rest/v1/ ด้วย publishable key = HTTP 401 \"Secret API key required\" (ใช้ information_schema แทน)",'snapshot_before.json,rest_rejects.json',SB['at_ict'])
gcols=[c for c in cols if c.startswith('menu_option_groups.')];ocols=[c for c in cols if c.startswith('menu_options.')]
main('UC06-122','Pass' if not any('is_active' in c for c in gcols) and any('is_active' in c for c in ocols) and all(o['is_active'] for o in SB['options']) and len(SB['options'])==8 else 'Fail','กลุ่มไม่มี is_active · ตัวเลือกมี is_active · 8 ตัว is_active=true',f"groups cols={gcols} · options cols={ocols} · active={[o['id'] for o in SB['options'] if o['is_active']]} (การไม่มี groups.is_active = ยอมรับตาม Q6/201)",'snapshot_before.json',SB['at_ict'])
# ---------- AC2 ----------
for t in ['UC06-008','UC06-009','UC06-010']: main(t,base=g(t))
main('UC06-011',base=g('UC06-011'),ev='ui_011ab_dom_vs_rest.json,win_012_dialog_no_wunsen.png,win_012.json')
main('UC06-012',base=g('UC06-012'),ev='win_012_dialog_no_wunsen.png,win_012.json,window_log.json')
a=g('UC06-013-abort','ui3b.json');b=g('UC06-013-500','ui3b.json');c=g('UC06-013-click-abort');d=g('UC06-013-click-500')
main('UC06-013','Fail','กดก๋วยเตี๋ยวเรือเมื่อโหลดตัวเลือกไม่ได้ (บล็อก request / HTTP 5xx): ไม่เพิ่มบรรทัดก๋วยเตี๋ยว · ข้อความไทยไม่ดิบ · เมนูอื่น (กะเพรา) ยังเพิ่มได้เหมือนเดิม',
 f"(1) ตัวเลือกโหลดไม่ได้ตั้งแต่เปิดหน้า (Playwright route GET /rest/v1/menu_item_option_groups → abort และ 500): ทั้งหน้าเมนูล้ม แสดง \"⚠️ ไม่สามารถโหลดเมนูได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง\" การ์ดเมนู 0 ใบ → กดกะเพรา/เมนูอื่นไม่ได้เลย = Fail (BUG-UC06-01) · (2) หน้าโหลดปกติแล้วตัวเลือกโหลดไม่ได้ตอนกด (abort/500): dialog แสดง \"โหลดตัวเลือกของเมนูไม่สำเร็จ ยังไม่ได้เพิ่มลงตะกร้า กรุณาลองใหม่อีกครั้ง\" ไม่มีบรรทัดก๋วยเตี๋ยว กะเพรายังเพิ่มได้ = ตามเกณฑ์ · ไม่แก้ฐานข้อมูล",'ui_013_abort_page.png,ui_013_500_page.png,ui_013_click_abort.png,ui_013_click_500.png,ui3b.log,ui3c.log',c.get('at'))
for x,n in ((a,'page-load-abort'),(b,'page-load-500'),(c,'click-abort'),(d,'click-500')): addsub('UC06-013/'+n,x)
main('UC06-123',base=g('UC06-123'),ev='win_123_dialog_soup_unavailable.png,win_123.json,window_log.json')
# ---------- AC3-6 ----------
for t in ['UC06-014','UC06-015','UC06-016','UC06-017','UC06-018','UC06-019','UC06-020','UC06-021','UC06-022','UC06-023','UC06-024','UC06-025','UC06-026','UC06-027','UC06-028','UC06-029','UC06-030','UC06-031','UC06-032','UC06-033','UC06-034','UC06-035','UC06-036']: main(t,base=g(t))
r=main('UC06-125',base=g('UC06-125'));r['actual']+=' · ช่วงปิดวุ้นเส้น: บรรทัด "วุ้นเส้น · น้ำ" ค้างในตะกร้า ยืนยันแล้วถูกปฏิเสธ เอาออกไม่ได้นอกจากรีเฟรช (window.json OBS-CARTLINE)';r['ev']+=',win_075_reject_cart_kept.png'
# ---------- AC7 ----------
for t in ['UC06-037','UC06-038','UC06-039']: main(t,base=g(t),ev={'UC06-037':'ui_037_K01_success.png,K01_items.json','UC06-038':'K02_items.json','UC06-039':'K03_items.json'}[t])
sv=CK['snapshot_vs_master']
main('UC06-040','Pass' if sv['mismatch']==0 and sv['rows']>0 else 'Fail','snapshot ชื่อกลุ่ม/ตัวเลือกทุกแถว = ชื่อ Master ตรงตัวอักษร',f"SQL-RO {CK['at_ict']} ICT (ทุกแถว order_item_options ของบิล mock รวม K01/K02/K03): rows={sv['rows']} mismatch={sv['mismatch']} pairs={sv['distinct_pairs']} · option_set_key ตรงกับ option ids ที่เก็บ (ต่าง={CK['items_key_vs_options']}) · เมนูอื่นที่มีตัวเลือก={CK['non4_with_options']}",'sql_checks_during.json,K01_items.json,K02_items.json,K03_items.json',CK['at_ict'])
for t in ['UC06-041','UC06-042','UC06-043','UC06-044','UC06-045','UC06-046','UC06-047','UC06-048','UC06-049','UC06-050']: main(t,base=g(t),ev='rest.log' if t not in('UC06-041','UC06-042') else 'ui1.log')
# ---------- AC8 ----------
for t in ['UC06-051','UC06-052','UC06-053','UC06-054','UC06-055','UC06-056','UC06-057','UC06-058','UC06-059','UC06-060']: main(t,base=g(t),ev='rest_rejects.json')
main('UC06-061',base=g('UC06-061'),ev='window.json,window_log.json')
for t in ['UC06-062','UC06-063','UC06-064','UC06-065','UC06-066','UC06-067','UC06-068','UC06-069','UC06-070','UC06-071','UC06-072','UC06-073']: main(t,base=g(t),ev='rest_rejects.json' if t not in ('UC06-068','UC06-069') else 'rest.log')
rj=L('rest_rejects.json')['rejects'];msgs=sorted(set(f"{x['message']} [{x.get('details') or x.get('code')}]" for x in rj))
uiw=L('win_075.json')['messages']
bad=[x for x in rj if x['g'] and x['tc'] not in ('UC06-072','RG04-UC03-03')]
main('UC06-074','Pass' if not bad else 'Fail','ข้อความจากทุกกรณีปฏิเสธ (047–073, 075) เป็นภาษาไทย ไม่ดิบ ไม่เผย id/ชื่อตัวเลือก · UI แสดงข้อความไทย · รหัส UC06_* ใน DETAIL = Info',
 f"{len(rj)} คำตอบปฏิเสธ (REST) ข้อความไม่ซ้ำ: {msgs} · UI (075): {uiw} · ไม่ผ่าน G นอกจาก anon={len(bad)} · ข้อยกเว้นที่ 072 อนุญาตเอง: anon ได้ 401/42501 \"permission denied for function place_order\" ของ PostgREST (เหมือน UC03; UI ไม่แสดงเพราะ guard ให้ล็อกอินก่อน — OBS-UC06-03) · ทุกคำตอบ <1s ไม่มี 5xx","rest_rejects.json,win_075.json")
main('UC06-075',base=g('UC06-075'),ev='win_075_reject_cart_kept.png,win_075.json,window_log.json')
main('UC06-124',base=g('UC06-124'),ev='window.json,window_log.json')
# ---------- AC9 ----------
for t in ['UC06-076','UC06-077','UC06-078']: main(t,base=g(t),ev='rest.log')
x1,x2,x3=g('UC06-079 (ปกติ)'),g('UC06-079 (ช่วงปิด)'),g('UC06-079 (หลังคืนค่า)')
main('UC06-079','Pass' if all(x['status']=='Pass' for x in (x1,x2,x3)) else 'Fail','anon = A (200) เฉพาะ active 2 กลุ่ม 8 ตัวเลือก · ช่วงปิดวุ้นเส้น 7 ตัว · หลังคืนค่า 8',f"ปกติ: {x1['actual']} · ช่วงปิด: {x2['actual']} · หลังคืนค่า: {x3['actual']}",'rest.log,window.json,ui2.log',x3.get('at'))
for n,x in (('ปกติ',x1),('ช่วงปิด',x2),('หลังคืนค่า',x3)): addsub('UC06-079/'+n,x)
hp=CK['has_priv'];rls=SB['rls']
ok80=hp==["anon:menu_item_option_groups:SELECT=true","anon:menu_option_groups:SELECT=true","anon:menu_options:SELECT=true","authenticated:menu_item_option_groups:SELECT=true","authenticated:menu_option_groups:SELECT=true","authenticated:menu_options:SELECT=true","authenticated:order_item_options:SELECT=true"] and all(rls[t] for t in ['menu_options','menu_option_groups','menu_item_option_groups','order_item_options'])
main('UC06-080','Pass' if ok80 else 'Fail','anon/authenticated มีเฉพาะ SELECT บน Master 3 ตาราง · anon ไม่มีสิทธิ์อ่าน snapshot ตัวเลือก · RLS เปิดทุกตารางใหม่',f"has_table_privilege (ที่เป็น true ทั้งหมด): {hp} · anon บน order_item_options = ไม่มีสิทธิ์ใดๆ (column_privileges anon={CK['col_priv_anon_oio']}) · RLS: {rls}",'sql_checks_during.json,snapshot_before.json',CK['at_ict'])
for t in ['UC06-081','UC06-082']: main(t,base=g(t),ev='rest.log')
fn={f['f']:f for f in SB['functions']};po=fn['place_order']
ok83=po['secdef'] and po['config']==['search_path=""'] and po['acl']=='{postgres=X/postgres,service_role=X/postgres,authenticated=X/postgres}'
main('UC06-083','Pass' if ok83 else 'Fail','place_order: prosecdef=true · search_path="" · EXECUTE authenticated ได้ anon/PUBLIC ไม่ได้ (ฟังก์ชันใหม่ของ UC06 ถ้ามี เช่นกัน)',f"place_order(items jsonb): secdef={po['secdef']} config={po['config']} acl={po['acl']} aclexplode={CK['place_order_acl']} (ไม่มี anon/PUBLIC) · ฟังก์ชันใน public: {sorted(fn)} — ไม่มีฟังก์ชันใหม่ของ UC06",'snapshot_before.json,sql_checks_during.json',SB['at_ict'])
old=json.load(open('evidence_uc05_r1/sql_checks.json'))['policies_definitions'];nw=lambda s:re.sub(r'\s+','',s or '')
cmp=[(o['p'],all([nw(o['qual'])==nw(p['qual']),nw(o.get('with_check'))==nw(p.get('with_check')),o['cmd']==p['cmd'],o['roles']==p['roles']])) for o in old for p in SA['policies'] if p['p']==o['p']]
mir=[p for p in SA['policies'] if p['p']=='menu_items_read'][0]
main('UC06-084','Pass' if all(c[1] for c in cmp) and len(cmp)==4 and mir['qual']=='(is_available = true)' and all(SA['rls'].values()) else 'Fail','policy ของ orders, order_items, profiles (+ menu_items_read) เหมือนก่อน v1.6.0 · RLS เปิดทุกตาราง public รวม Master/ตารางเชื่อม/snapshot ใหม่',f"เทียบกับคำนิยาม policy ที่ 203 บันทึกใน UC05 Run 1 (2026-12-08, v1.5.0; ไม่สนใจช่องว่าง/ขึ้นบรรทัด): {cmp} · menu_items_read qual={mir['qual']} roles={mir['roles']} · policy ใหม่: {[p['p'] for p in SA['policies'] if p['t'] in ('menu_options','menu_option_groups','menu_item_option_groups','order_item_options')]} · RLS ทุกตาราง={all(SA['rls'].values())} ({len(SA['rls'])} ตาราง) · ก่อนรอบ=หลังรอบ ทุกตัวอักษร",'snapshot_before.json,snapshot_after.json,../uc05-run-1/sql_checks.json',SA['at_ict'])
main('UC06-085',base=g('UC06-085'))
# ---------- AC10 ----------
for t in ['UC06-086','UC06-087','UC06-088','UC06-089']: main(t,base=g(t))
main('UC06-091',base=g('UC06-091'),ev='win_091_K09_history.png,win_091.json,window_log.json')
main('UC06-092','Pass' if SB['oio_columns']==['id:bigint:NO:','order_item_id:bigint:NO:','option_group_id:integer:NO:','option_id:integer:NO:','group_name_snapshot:text:NO:','option_name_snapshot:text:NO:'] and sv['mismatch']==0 else 'Fail','snapshot เก็บข้อความชื่อกลุ่ม/ตัวเลือก (ไม่ใช่แค่ id) จึงไม่เปลี่ยนตาม Master',f"order_item_options columns={SB['oio_columns']} (group_name_snapshot/option_name_snapshot เป็น text) · K01 REST: ui_086_K01_detail.json/K01_items.json มีชื่อข้อความ · K09 ระหว่างปิดวุ้นเส้น (08:55:59 ICT) อ่าน SQL-RO = ชนิดเส้น/วุ้นเส้น, น้ำ/แห้ง/น้ำ",'snapshot_before.json,K01_items.json,window_log.json',SB['at_ict'])
main('UC06-093',base=g('UC06-093'))
# ---------- AC11 ----------
for t in ['UC06-095','UC06-096']: main(t,base=g(t))
y1,y2=g('UC06-097a'),g('UC06-097b')
main('UC06-097','Pass' if y1['status']==y2['status']=='Pass' else 'Fail','viewport เตี้ย 360x500 และ 740x360: เลือกครบและยืนยันได้ ไม่มีส่วนที่เข้าถึงไม่ได้',f"360x500: {y1['actual']} · 740x360: {y2['actual']}",'ui_097a_360x500.png,ui_097b_740x360.png',y2.get('at'))
addsub('UC06-097/360x500',y1);addsub('UC06-097/740x360',y2)
main('UC06-098',base=g('UC06-098'))
z=g('UC06-099');zd=g('UC06-099-detail')
main('UC06-099','Fail','Tab ×20 และ Shift+Tab ×20: focus ไม่ออกนอก dialog ตลอด (คำตัดสิน 201 ข้อ 15) · ทุกตัวเลือก/ปุ่มโฟกัสได้ด้วยคีย์บอร์ด',f"{z['actual']} · รายละเอียด: {zd['actual']} → ทุกรอบการวน focus ออกจาก dialog ไปที่ document/UI ของเบราว์เซอร์ 1 จังหวะ (activeElement=BODY) ก่อนกลับเข้า dialog; ไม่เคยลงที่ element ของหน้าเว็บนอก dialog (พื้นหลัง inert) — ไม่ตรงเกณฑ์ \"ไม่ออกนอก dialog ตลอด\" (BUG-UC06-02)",'ui2.log,ui3.log',zd.get('at'))
addsub('UC06-099/detail',zd)
main('UC06-100',base=g('UC06-100'))
r=main('UC06-101',base=g('UC06-101'));r['actual']+=' · Info: focus คืนไปที่การ์ดก๋วยเตี๋ยวเรือทุกครั้ง'
ui=[L(f) for f in ['ui1.json','ui2.json','window.json','ui3c.json','ui3b.json','uc05.json']];allc=[c for u in ui for c in u['console']];ext=[e for u in ui for e in u['extReq']];dl=[e for u in ui for e in u['dialogs']]
csp=[c for c in allc if 'CSPVIOLATION' in c];expc="default-src 'self'; script-src 'self'; style-src 'self' https://fonts.googleapis.com; font-src https://fonts.gstatic.com; img-src 'self' https: data:; connect-src https://yhcjsgbffgabsmsybnle.supabase.co; frame-ancestors 'none'"
main('UC06-102','Pass' if not csp and not ext and not dl and all(('400' in c or 'บันทึกคำสั่งซื้อไม่สำเร็จ' in c) for c in allc) else 'Fail','CSP violation 0 · console error จาก dialog 0 · ไม่มี request ไปโฮสต์อื่น · CSP header = v1.5.0 ทุกตัวอักษร',f"ทุกสคริปต์ UI (ui1, ui2, window, ui3b, ui3c, uc05 + US-101 TC-03/TC-18): CSP violation={len(csp)} · request ภายนอก={len(ext)} · dialog เบราว์เซอร์={len(dl)} · console error {len(allc)} รายการ = {allc} (มาจาก UC06-075 ที่ server ปฏิเสธโดยตั้งใจ ไม่ใช่จาก dialog) · CSP header (curl 08:3x และ UC05-58 09:0x ICT) = {expc}",'window.json,uc05.log,us101.log')
main('UC06-103',base=g('UC06-103'))
main('UC06-105',base=g('UC06-105'))
# ---------- AC12 ----------
oc=SB['oi_columns'];orig=['id:bigint:NO:','order_id:uuid:NO:','menu_item_id:integer:NO:','name_snapshot:text:NO:','unit_price_snapshot:numeric:NO:','qty:integer:NO:','line_total:numeric:NO:']
idx=SB['oi_indexes'];con=SB['oi_constraints']
c1=not any('order_items_order_menu_uniq' in x for x in idx+con);c2=any('order_items_order_menu_optset_uniq' in x and '(order_id, menu_item_id, option_set_key)' in x for x in idx);c3=oc[:7]==orig
newc=oc[7:];c4=all(':YES:' in x for x in newc)
c5=any('qty > 0) AND (qty <= 99' in x for x in con) and any('line_total = (unit_price_snapshot * (qty)::numeric)' in x for x in con) and any('REFERENCES orders(id) ON DELETE CASCADE' in x for x in con) and any('REFERENCES menu_items(id) ON DELETE RESTRICT' in x for x in con)
main('UC06-106','Fail' if not c4 else ('Pass' if c1 and c2 and c3 and c5 else 'Fail'),'(1) unique เดิม (order_id, menu_item_id) ไม่มีแล้ว · (2) unique ใหม่ order_id + menu_item_id + คีย์ชุดตัวเลือก มีอยู่ · (3) คอลัมน์เดิมเหมือนเดิม · คอลัมน์ใหม่ (ถ้ามี) nullable · CHECK qty 1–99, line_total = unit × qty · FK → orders/menu_items คงอยู่',
 f"(1) unique เดิมหาย={c1} · (2) {[x for x in idx if 'optset' in x]} ={c2} · (3) คอลัมน์เดิม 7 ตัวตรง db/006 (ชื่อ/ชนิด/NOT NULL)={c3} · คอลัมน์ใหม่={newc} → **NOT NULL DEFAULT ''** ไม่ใช่ nullable (ไม่ตรงเกณฑ์ข้อ 'คอลัมน์ใหม่ nullable' — BUG-UC06-03) · CHECK/FK คงอยู่={c5} · CHECK ใหม่ option_set_key ~ '^([0-9]+(,[0-9]+)*)?$' · ไม่มี snapshot ก่อน deploy จึงเทียบกับ db/006 ต้นฉบับ (OBS-UC06-07)",'snapshot_before.json',SB['at_ict'])
okb=SB['baseline_orders_md5']==SA['baseline_orders_md5'] and SB['baseline_items_md5']==SA['baseline_items_md5'] and SB['baseline_items_n']==SA['baseline_items_n']==12 and SB['baseline_keys']==SA['baseline_keys']==[''] and len(SB['baseline_orders_md5'])==6
main('UC06-107','Pass' if okb else 'Fail','md5 บิล baseline 6 บิล/12 แถว (คอลัมน์เดิม) ไม่เปลี่ยน · คีย์ชุดตัวเลือกของบิล baseline = ว่าง · ไม่มี snapshot ตัวเลือก',f"md5 ก่อนรอบ ({SB['at_ict']}) = หลัง cleanup ({SA['at_ict']}) ทุกบิล={okb} · 6 บิล 12 แถว · option_set_key distinct={SA['baseline_keys']} · order_item_options ก่อนรอบ=0 (ไม่มีแถว snapshot ของบิลเดิม) · ข้อจำกัด: ไม่มี md5 ก่อน deploy (จำนวน 6/12 ตรงหลัง UC05 cleanup + db/010) — OBS-UC06-07",'snapshot_before.json,snapshot_after.json,snapshot_diff.json',SA['at_ict'])
main('UC06-108',base=g('UC06-108'));main('UC06-109',base=g('UC06-109'))
main('UC06-110','Limitation','บิลเจ้าของ 3 บิล: ตรวจด้วย DB อ่านอย่างเดียว (md5) + โค้ดเรนเดอร์เดียวกับ 108/109 → "ครอบคลุมโดยเทียบเท่า / limitation" ไม่นับ Pass/Fail',f"md5 caa7445c/13a5ed67/ca1e0f4e ก่อน=หลัง: {all(SB['baseline_orders_md5'][k]==SA['baseline_orders_md5'][k] and SB['baseline_items_md5'][k]==SA['baseline_items_md5'][k] for k in ('caa7445c','13a5ed67','ca1e0f4e'))} · บัญชีเจ้าของ md5 ก่อน=หลัง: {SB['owner_users_md5']==SA['owner_users_md5'] and SB['owner_profiles_md5']==SA['owner_profiles_md5']} · ไม่ได้ล็อกอินเป็นเจ้าของ (คำตัดสิน 201 ข้อ 18) · บิล A/B ไม่มีตัวเลือกแสดงถูกต้อง (108/109 Pass)",'snapshot_before.json,snapshot_after.json',SA['at_ict'])
for t in ['UC06-111','UC06-112','UC06-113','UC06-114']: main(t,base=g(t),ev={'UC06-111':'uc05_today_1280.png,uc05_ui_today.json,report_reference_sql.json','UC06-112':'uc05_R9.png,uc05_today_1280.png','UC06-113':'uc05_rpc_today.json,uc05_rpc_R9.json','UC06-114':'report_reference_sql.json,uc05_ui_today.json'}[t])
rows[-2]['actual']+=' · A: '+g('UC06-113 (A)')['actual']
U=json.load(open(EV+'us101_results.json'))['results'];G=L('regr.json')
main('UC06-115','Pass' if len(U)==21 and all(x['status']=='Pass' for x in U) else 'Fail','US-101 run4 21/21 บน v1.6.0 ตาม US-101 v1.3 (TC-12 เลือก เส้นเล็ก + น้ำ; 1,781.25; บรรทัดก๋วยเตี๋ยว "เส้นเล็ก · น้ำ")',f"{sum(x['status']=='Pass' for x in U)}/{len(U)} Pass · version=Office Food Ordering v1.6.0 (UC06)",'us101.log,us101_r05_TC-12_all.png,us101_r05_TC-01_desktop_menu.png')
for x in U: addsub('UC06-115/'+x['tc'],x,', '.join('us101_r05_'+e.strip() for e in x.get('ev','').split(',') if e.strip()))
g2=[x for x in G if x['n'].startswith('UC02')];g3=[x for x in G if x['n'].startswith('UC03')];g5=[x for x in G if x['n'].startswith('UC04')]
rg4=[g(t) for t in ['RG04-UC03-01','RG04-UC03-02','RG04-UC03-02ui','RG04-UC03-03','RG04-UC03-04','RG04-UC03-05','RG04-UC03-06','RG04-UC03-14','RG04-UC03-15','RG04-UC03-16','RG04-UC03-17']]
main('UC06-116','Pass' if g2 and all(x['ok'] for x in g2) else 'Fail','RG-02 UC02 login/logout/refresh/guard/รหัสผิด/IDOR profile ผ่านทุกข้อ',f"{sum(x['ok'] for x in g2)}/{len(g2)}: "+' · '.join(x['n'] for x in g2),'regr.log,REG_UC04_header_1280.png')
main('UC06-117','Pass' if all(x['ok'] for x in g3) and all(x['status']=='Pass' for x in rg4) else 'Fail','RG-03 ประวัติ/รายละเอียด/IDOR + RG-04 สัญญา place_order เดิม ผ่านทุกข้อ · A เห็นเฉพาะของ A ใหม่→เก่า',f"RG-03 {sum(x['ok'] for x in g3)}/{len(g3)} · RG-04 {sum(x['status']=='Pass' for x in rg4)}/{len(rg4)} (UC03-02 รวม UI+RPC)",'regr.log,REG_UC03_history_A.png,rest.log,ui1.log')
main('UC06-118','Pass' if all(x['ok'] for x in g5) else 'Fail','RG-05 UC04 header 1280 + ยุบ ≤640',f"{sum(x['ok'] for x in g5)}/{len(g5)}: "+' · '.join(x['n'] for x in g5),'regr.log,REG_UC04_panel_open_360.png')
for i,x in enumerate(G): addsub(f"UC06-{'116' if x['n'].startswith('UC02') else '117' if x['n'].startswith('UC03') else '118'}/{i+1:02d}",{'status':'Pass' if x['ok'] else 'Fail','expected':x['n'],'actual':str(x.get('d','')),'ev':'regr.log'})
for x in rg4: addsub('UC06-117/'+x['tc'],x)
u5=[g(t) for t in sorted(k for k in src if k.startswith('UC05-'))]
main('UC06-119','Pass' if len(u5)==21 and all(x['status']=='Pass' for x in u5) else 'Fail','RG-06 UC05 ย่อย 21 ข้อด้วย mock admin ชั่วคราว ตามค่าคาดหวัง UC05 TC v1.1 (บิลเดิม R9) + SQL อ้างอิงวันนี้',f"{sum(x['status']=='Pass' for x in u5)}/{len(u5)} Pass: {[x['tc'] for x in u5]} · การปรับ: mock ของ UC05 (R1/R4/R5/R7/R10) ถูกลบหลัง UC05 Run 1 → ค่าใน 20/23/24/25 ใช้ R9 (ค่าคาดหวัง v1.1) และ 48/49/50/56/57 ใช้ช่วงวันนี้กับ SQL อ้างอิงของ 203",'uc05.log,uc05_01_admin_header.png,uc05_R9.png')
for x in u5: addsub('UC06-119/'+x['tc'],x)
diff=L('snapshot_diff.json')
main('UC06-120','Pass' if diff['identical'] and SB['users']==4 and SB['orders']==6 and SB['order_items']==12 and SB['app_admins']==2 and SB['menu']=='12/10/1781.25' else 'Fail','ก่อนรอบ = baseline ที่กำหนด · หลัง cleanup = ก่อนรอบทุกค่า (md5 บิล baseline, Master, policies, grants, functions) · mock ลบหมด · ไม่มี DROP/TRUNCATE/ALTER',
 f"ก่อนรอบ {SB['at_ict']}: users/profiles {SB['users']}/{SB['profiles']} · orders/items {SB['orders']}/{SB['order_items']} · order_item_options {SB['order_item_options']} · app_admins {SB['app_admins']} · menu {SB['menu']} · Master 2 กลุ่ม/8 ตัวเลือก active/2 ลิงก์ · หลัง cleanup {SA['at_ict']}: diff keys={diff['diff_keys']} (เหมือนทุกค่า 33 รายการ) · ลบ 33 บิล/60 แถว/64 ตัวเลือก (09:09:53) + mock admin (09:10:02) · คำสั่งเขียนของ 203 = INSERT mock admin, UPDATE is_active 3 ครั้ง, DELETE by id เท่านั้น",'snapshot_before.json,snapshot_after.json,snapshot_diff.json,mock_orders_before_cleanup.json',SA['at_ict'])
main('UC06-121','Pass','ยืนยันเวอร์ชันก่อนรัน: APP_VERSION 1.6.0, commit ที่ 202 แจ้ง, ไฟล์ที่ serve ตรง repo, CSP เดิม, migration db/011 (+012) ถูกใช้',"08:31–08:35 ICT: footer/config APP_VERSION \"1.6.0\" APP_STORY \"UC06\" · ไฟล์ที่ serve (index.html, js/app.js, cart.js, config.js, orders.js, menu-options.js, report.js, report-view.js, header.js, auth.js, menu-images.js, styles.css) = git show ca1427b (main 99ee382 = ca1427b + docs) · Vercel dpl_vd6NJMCoHVvPXKzH3FKRDoPBgpyQ READY target=production commit ca1427b4 alias vibecode-office-food.vercel.app · CSP header ไม่เปลี่ยน · Supabase migrations: uc06_menu_options (20261209011342), uc06_menu_options_r2_place_order (20261209011452), uc06_option_set_key (20261209012324) · วัตถุ db/012: option_set_key, order_items_order_menu_optset_uniq, order_item_options มีอยู่ · unique เดิมไม่มี",'snapshot_before.json',SB['at_ict'])
fk=SB['fk_all'];tgt=[f for f in fk if re.search(r'-> (menu_options|menu_option_groups|menu_item_option_groups) ',f)]
main('UC06-126','Pass' if tgt and all(not f.endswith('del=c') for f in tgt) and 'order_items.order_items_order_id_fkey -> orders del=c' in fk else 'Fail','FK ทุกตัวที่ชี้ไปยังตารางตัวเลือก/กลุ่ม/ตารางเชื่อม confdeltype ≠ c · FK order_items → orders (cascade เดิม) ไม่เปลี่ยน',f"FK → Master: {tgt} · order_items → orders: del=c (เดิม) · ทั้งหมด: {fk}",'snapshot_before.json',SB['at_ict'])
main('UC06-127','Pass' if len(SA['options'])==8 and all(o['is_active'] for o in SA['options']) and CK['any_fn_deletes_options']==0 and not any('DELETE' in x for x in SA['grants']) else 'Fail','ตัวเลือกจริง 8 ตัวอยู่ครบ (วุ้นเส้นกลับ active) · ไม่มีการลบตัวเลือก · client DELETE ไม่ได้',f"หลังรอบ: 8 ตัวเลือก active={[o['id'] for o in SA['options'] if o['is_active']]} · master_md5 ก่อน=หลัง={SB['master_md5']==SA['master_md5']} · grants anon/authenticated ไม่มี DELETE ({SA['grants']}) · ไม่มีฟังก์ชันใน public ที่ DELETE menu_options ({CK['any_fn_deletes_options']}) · 076–078 DELETE ถูกปฏิเสธ 401/403",'snapshot_after.json,sql_checks_during.json',SA['at_ict'])
# sort & check
def key(r):
    n=int(re.match(r'UC06-(\d+)',r['tc']).group(1));return n
rows.sort(key=key)
ids=[r['tc'] for r in rows];assert len(ids)==124==len(set(ids)),(len(ids),len(set(ids)))
exp=[f'UC06-{i:03d}' for i in range(1,128) if i not in (90,94,104)];assert sorted(ids)==exp,set(exp)^set(ids)
sub.sort(key=lambda r:(key(r) if r['tc'].startswith('UC06') else 999,r['tc']))
allrows=[]
for r in rows:
    allrows.append(r);allrows+= [s for s in sub if s['tc'].split('/')[0]==r['tc']]
meta=json.load(open('uc06_r1_meta.json'))
os.makedirs(TC+'evidence/uc06-run-1',exist_ok=True)
for f in glob.glob(EV+'*'):
    if 'dryrun' in f or 'explore' in f: continue
    shutil.copy(f,TC+'evidence/uc06-run-1/')
os.makedirs(TC+'scripts',exist_ok=True)
for f in ['uc06_common.mjs','uc06_ui_lib.mjs','uc06_r1_ui1.mjs','uc06_r1_rest.mjs','uc06_r1_window.mjs','uc06_r1_ui2.mjs','uc06_r1_ui3.mjs','uc06_r1_ui3b.mjs','uc06_r1_ui3c.mjs','uc06_r1_us101.mjs','uc06_r1_regr.mjs','uc06_r1_uc05.mjs','build_uc06_r1.py','gen_report_uc06.py']: shutil.copy(f,TC+'scripts/'+f)
os.makedirs(TC+'scripts/uc06_sql',exist_ok=True)
for f in glob.glob('uc06_sql/*.sql')+['uc06_sql/parse.py']: shutil.copy(f,TC+'scripts/uc06_sql/')
print(build(meta,allrows,TC+'UC06_test_results_run1_v1.0.html',TC+'UC06_test_results_run1_v1.0.json'))
