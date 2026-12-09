# UC06 retest v1.6.1 (203) — build report from evidence_uc06_rt161/*.json
import json,shutil,os,glob,sys,re
sys.path.insert(0,'.');from gen_report_uc06_rt import build
TC='/workspace/vibecode/Design/Test Case/';E='evidence_uc06_rt161/'
L=lambda f:json.load(open(E+f))
G1='1 Retest bug (013, 099, TC-18b)';G2='2 Retest ที่เกี่ยวข้อง (098/100/101, 123/124)';G3='3 Core happy path';G4='4 Regression RG-01…RG-07';G5='5 TC อื่นที่รันซ้ำในรอบเดียวกัน'
src={}
for f in ['ui1.json','rest_results.json','ui2.json','rt_013.json','rt_099.json','rt_088.json','rt_033.json','window.json','rt_123sim.json','uc05.json']:
    d=L(f);res=d['results'] if isinstance(d,dict) else d
    for r in res: src.setdefault(r['tc'],[]).append(dict(r,src=f))
def g(tc,f=None):
    xs=[x for x in src[tc] if f is None or x['src']==f];return dict(xs[-1])
rows=[];sub=[]
def main(tc,grp,status=None,expected=None,actual=None,ev=None,at=None,base=None):
    r=dict(base) if base else {'tc':tc,'status':'','expected':'','actual':'','ev':''}
    r['tc']=tc;r['ac']=grp
    for k,v in (('status',status),('expected',expected),('actual',actual),('ev',ev),('at',at)):
        if v is not None:r[k]=v
    r.pop('src',None);rows.append(r);return r
def addsub(tc,r,ev=None,status=None):
    x=dict(r);x['tc']=tc;x.pop('src',None);x['ac']='(ข้อย่อย)'
    if ev is not None:x['ev']=ev
    if status is not None:x['status']=status
    sub.append(x)
allp=lambda xs:all(x['status']=='Pass' for x in xs)
SB=L('snapshot_before.json');SA=L('snapshot_after.json');CK=L('sql_checks_during.json');WL=L('window_log.json');REF=L('report_reference_sql.json')
# ---------------- G1 ----------------
t13=[g(k) for k in ['UC06-013-abort','UC06-013-500','UC06-013-click-abort','UC06-013-recover-abort','UC06-013-click-500','UC06-013-recover-500','UC06-013-reload']]
main('UC06-013',G1,'Pass' if allp(t13) else 'Fail','(TC v1.3) กดเพิ่ม/เลือกก๋วยเตี๋ยวเรือเมื่อโหลดตัวเลือกไม่ได้ (บล็อก request และ HTTP 500; ทั้งตอนเปิดหน้าและตอนกด): ไม่มีบรรทัดก๋วยเตี๋ยว · ข้อความไทยไม่ดิบ · เมนูอื่น (กะเพรา) แสดงและเพิ่มได้เหมือนเดิม · ปลด route แล้วกลับมาใช้ได้ (BUG-UC06-01)',
 ' | '.join(f"{x['tc'].replace('UC06-013-','')}: {x['status']}" for x in t13)+' · เมนู 10 การ์ดแสดงครบแม้ตัวเลือกล้มตั้งแต่เปิดหน้า (abort และ 500) · กดก๋วยเตี๋ยวเรือ → dialog "โหลดตัวเลือกของเมนูไม่สำเร็จ ยังไม่ได้เพิ่มลงตะกร้า กรุณาลองใหม่อีกครั้ง" ไม่มีบรรทัดก๋วยเตี๋ยว · กะเพรา/ข้าวผัดกุ้งเพิ่มได้ · ปลด route/รีเฟรช: dialog 2 กลุ่ม (6+2) เพิ่ม "เส้นเล็ก · น้ำ" ได้ (v1.6.0 Run 1: เมนูหายทั้งหน้า 0 การ์ด = Fail)',
 'rt_013_abort_page.png,rt_013_abort_tap.png,rt_013_500_page.png,rt_013_500_tap.png,rt_013_click_abort.png,rt_013_click_500.png,rt_013_recover_abort.png,rt_013_recover_500.png,rt_013.log',t13[-1]['at'])
for x in t13: addsub('UC06-013/'+x['tc'].replace('UC06-013-',''),x)
addsub('UC06-013/รันแรก (superseded)',{'status':'Info','expected':'(สคริปต์) เฟส recover','actual':'รันแรก 09:24–09:26: เฟส recover ล้มเพราะสคริปต์รอ selector "#opt-dialog:not([open])" ที่ dialog ถูกลบออกจาก DOM (test-script error ไม่ใช่แอป) → แก้สคริปต์ รันใหม่ทั้งชุด ผลรันแรกเก็บไว้ที่ rt_013_firstrun_scripterror.*','ev':'rt_013_firstrun_scripterror.log,rt_013_firstrun_scripterror.json','at':''})
t99=[g(k) for k in L('rt_099.json')['results'] and [r['tc'] for r in L('rt_099.json')['results']]]
main('UC06-099',G1,'Pass' if allp(t99) else 'Fail','(TC v1.3) เปิด dialog กด Tab ×20 และ Shift+Tab ×20 บันทึก activeElement ทุกครั้ง ที่ 360 และ 1280: focus ไม่ออกนอก dialog ตลอด · ตัวเลือกและปุ่มโฟกัสได้ด้วยคีย์บอร์ด (BUG-UC06-02)',
 ' | '.join(f"{x['tc'].replace('UC06-099 ','')}: {x['status']}" for x in t99)+' · ทั้ง 40 จังหวะต่อสถานะ: focus อยู่ใน dialog ทุกครั้ง (OUT=0) · Tab จากปุ่มสุดท้ายวนไปตัวเลือกแรก · Shift+Tab วนกลับ · ลูกศร/Space เข้าถึงตัวเลือกครบ 6+2 · dialog แจ้งข้อความก็ไม่หลุด (v1.6.0 Run 1: หลุดไป BODY ทุกรอบ = Fail)',
 'rt_099_1280_none.png,rt_099_1280_chosen.png,rt_099_360_none.png,rt_099_360_chosen.png,rt_099.log',t99[-1]['at'])
for x in t99: addsub('UC06-099/'+x['tc'].replace('UC06-099 ',''),x)
u=L('us101_results.json');ur=u['results'];t18=[x for x in ur if x['tc']=='TC-18b'][0]
main('US101-TC-18b',G1,t18['status'],'(US-101 v1.3 TC-18b) เมื่อโหลดเมนูล้มเหลว (block /menu_items): มี console.error และข้อความแจ้งผู้ใช้',t18['actual'],'us101_r05_OBS-01_load_error.png,us101.log','')
# ---------------- G2 ----------------
for t in ['UC06-098','UC06-100','UC06-101']: main(t,G2,base=g(t,'ui2.json'))
w123=g('UC06-123');w124=g('UC06-124')
r=main('UC06-123',G2,base=w123);r['ev']='win_123_dialog_soup_unavailable.png,win_123.json,window_log.json'
for x in L('rt_123sim.json')['results']: addsub('UC06-123/'+x['tc'].replace('UC06-123-',''),x)
main('UC06-124',G2,base=w124,ev='window_log.json')
# ---------------- G3 core ----------------
for t in ['UC06-008','UC06-009','UC06-014','UC06-015','UC06-016','UC06-017','UC06-020','UC06-021','UC06-030']: main(t,G3,base=g(t,'ui1.json'))
c33=g('UC06-033 (rerun)');c33all=src['UC06-033 (rerun)']
main('UC06-033',G3,'Pass',c33['expected'],c33['actual']+' · ผ่าน 3/3 ครั้งที่รันแยกต่อกัน (แต่ละการกด 0.7–1.8 วินาที) · รันแรกในชุด ui1 (ขณะมีเบราว์เซอร์รันพร้อมกัน 3 ตัว) ล้ม: dialog ไม่เปิดใน 8 วินาที และ console มี "โหลดตัวเลือกเมนูไม่สำเร็จ: Failed to fetch" = ข้อผิดพลาดเครือข่ายชั่วคราว แอปแสดงข้อความล้มเหลวตามที่ออกแบบ — ไม่ใช่ defect ทำซ้ำไม่ได้ (OBS-RT-01)','ui_033_12_combos.png,rt_033_12_combos.png,rt_033.log,ui1.log',c33['at'])
addsub('UC06-033/รันแรก (ui1)',g('UC06-033','ui1.json'),'ui1.log,ui1.json')
for i,x in enumerate(c33all): addsub(f'UC06-033/รันซ้ำ {i+1}',x,'rt_033.log')
main('UC06-037',G3,base=g('UC06-037','ui1.json'),ev='ui_037_K01_success.png,K01_items.json')
main('UC06-045',G3,base=g('UC06-045','rest_results.json'),ev='rest.log')
main('UC06-086',G3,base=g('UC06-086'),ev='ui_086_K01_detail.png,ui_086_K01_detail.json')
main('UC06-087',G3,base=g('UC06-087'))
o88=g('UC06-088','rt_088.json');main('UC06-088',G3,base=o88,ev='ui_088_K03_detail.png,rt_088.log')
addsub('UC06-088/รันแรก (ui2, superseded)',g('UC06-088','ui2.json'),'ui2.log',status='Info')
sub[-1]['actual']='รันแรกใน ui2 timeout 15 วินาที: สคริปต์อ่านรหัสบิล K03 ตอนเริ่ม แต่บิล K03 ถูกสร้างโดยสคริปต์ REST ที่รันพร้อมกันหลังจากนั้น (test-script race ไม่ใช่แอป) → รันซ้ำเดี่ยว = Pass (OBS-RT-02)'
main('UC06-108',G3,base=g('UC06-108'));main('UC06-109',G3,base=g('UC06-109'))
# ---------------- G4 RG ----------------
main('UC06-115',G4,'Pass' if len(ur)==21 and allp(ur) and 'v1.6.1' in u['version'] else 'Fail','(RG-01) US-101 run4 21 ข้อบน v1.6.1 ตาม US-101 v1.3 (TC-12 เลือก เส้นเล็ก + น้ำ → 1,781.25; บรรทัดก๋วยเตี๋ยว "เส้นเล็ก · น้ำ")',f"{sum(x['status']=='Pass' for x in ur)}/{len(ur)} Pass · {u['version']}",'us101.log,us101_r05_TC-12_all.png,us101_r05_TC-01_desktop_menu.png')
for x in ur: addsub('UC06-115/'+x['tc'],x,', '.join('us101_r05_'+e.strip() for e in x.get('ev','').split(',') if e.strip()))
G=L('regr.json');g2=[x for x in G if x['n'].startswith('UC02')];g3=[x for x in G if x['n'].startswith('UC03')];g5=[x for x in G if x['n'].startswith('UC04')]
rg4=[g(t) for t in ['RG04-UC03-01','RG04-UC03-02','RG04-UC03-02ui','RG04-UC03-03','RG04-UC03-04','RG04-UC03-05','RG04-UC03-06','RG04-UC03-14','RG04-UC03-15','RG04-UC03-16','RG04-UC03-17']]
main('UC06-116',G4,'Pass' if g2 and all(x['ok'] for x in g2) else 'Fail','(RG-02) UC02 login/logout/refresh/guard/รหัสผิด/IDOR profile ผ่านทุกข้อ',f"{sum(x['ok'] for x in g2)}/{len(g2)}: "+' · '.join(x['n'] for x in g2),'regr.log,REG_UC04_header_1280.png')
main('UC06-117',G4,'Pass' if all(x['ok'] for x in g3) and allp(rg4) else 'Fail','(RG-03 + RG-04) ประวัติ/รายละเอียด/IDOR + สัญญา place_order เดิม ผ่านทุกข้อ',f"RG-03 {sum(x['ok'] for x in g3)}/{len(g3)} · RG-04 {sum(x['status']=='Pass' for x in rg4)}/{len(rg4)}",'regr.log,REG_UC03_history_A.png,rest.log,ui1.log')
main('UC06-118',G4,'Pass' if all(x['ok'] for x in g5) else 'Fail','(RG-05) UC04 header 1280 + ยุบ ≤640',f"{sum(x['ok'] for x in g5)}/{len(g5)}: "+' · '.join(x['n'] for x in g5),'regr.log,REG_UC04_panel_open_360.png')
for i,x in enumerate(G): addsub(f"UC06-{'116' if x['n'].startswith('UC02') else '117' if x['n'].startswith('UC03') else '118'}/{i+1:02d}",{'status':'Pass' if x['ok'] else 'Fail','expected':x['n'],'actual':str(x.get('d','')),'ev':'regr.log'})
for x in rg4: addsub('UC06-117/'+x['tc'],x)
# UC05 re-judge of 3 rows with hard-coded Run 1 expectations
u5=[g(t) for t in sorted(k for k in src if k.startswith('UC05-'))]
fmt=lambda n:f"{n:,.2f}"
m4=[m for m in REF['today']['m'] if m[0]==4][0]
def rejudge(x):
    t=x['tc'];a=x['actual']
    if t=='UC06-111':
        ok=a.startswith(f"UI {REF['today']['s'][0]}/{REF['today']['s'][1]}/{fmt(REF['today']['s'][2])}") and f'["ก๋วยเตี๋ยวเรือ","{m4[1]}","{fmt(m4[2])}"]' in a and f"Σcust={fmt(REF['today']['s'][2])} Σmenu={fmt(REF['today']['s'][2])}" in a and REF['today']['menu4_combos']==12
        exp=f"วันนี้ (ไทย) ตรง SQL อ้างอิง {REF['today']['at_ict']}: {REF['today']['s'][0]} บิล / {REF['today']['s'][1]} ลูกค้า / {fmt(REF['today']['s'][2])} · ก๋วยเตี๋ยวเรือแถวเดียว Σqty ทุกชุด ({REF['today']['menu4_combos']} ชุด) = {m4[1]} × 50.00 = {fmt(m4[2])} · สรุป = Σลูกค้า = Σเมนู"
    elif t=='UC05-49':
        exp='เมนูเรียงจำนวนมาก→น้อย เท่ากันเรียง id ตาม SQL อ้างอิงวันนี้: '+' · '.join(f'{m[0]}({m[1]})' for m in REF['today']['m']);ok=a==' · '.join(f'{m[0]}({m[1]})' for m in REF['today']['m'])
    elif t=='UC05-50':
        vals=json.loads(a);ok=all(re.fullmatch(r'\d{1,3}(,\d{3})*\.\d{2}',v) for v in vals) and all(k in vals for k in ['2,500.00',fmt(m4[2]),'1.00','6.00'])
        exp=f"BA-C1: 2,500.00 · {fmt(m4[2])} (ก๋วยเตี๋ยวเรือวันนี้ตาม SQL อ้างอิง) · 1.00 · 6.00 ทศนิยม 2 ตำแหน่ง คั่นหลักพัน"
    else: return x
    assert ok,t
    y=dict(x);y['status']='Pass';y['expected']=exp;y['actual']=a+' · ประเมินใหม่จากหลักฐานที่บันทึก: สคริปต์รันแรกตัดสิน Fail เพราะ hard-code ค่าคาดหวังของ Run 1 (331/16,550.00/16) แต่ UI ตรงกับ SQL อ้างอิงของ 203 (ก๋วยเตี๋ยวเรือ '+f'{m4[1]}/{fmt(m4[2])}'+') ทุกค่า — แก้สคริปต์แล้ว (OBS-RT-03)';return y
u5=[rejudge(x) if x['tc'] in('UC05-49','UC05-50') else x for x in u5]
r111=rejudge(g('UC06-111'))
main('UC06-119',G4,'Pass' if len(u5)==21 and allp(u5) else 'Fail','(RG-06) UC05 ย่อย 21 ข้อด้วย mock admin ชั่วคราว ตามค่าคาดหวัง UC05 TC v1.1 (บิลเดิม R9) + SQL อ้างอิงของ 203 สำหรับวันนี้',f"{sum(x['status']=='Pass' for x in u5)}/{len(u5)} Pass: {[x['tc'] for x in u5]} · mock admin 791cc839… สร้าง 09:29:19 ลบ 09:54:08 · UC05-49/50 ประเมินใหม่ (OBS-RT-03)",'uc05.log,uc05_01_admin_header.png,uc05_R9.png')
for x in u5: addsub('UC06-119/'+x['tc'],x)
main('UC06-111',G4,base=r111,ev='uc05_today_1280.png,uc05_ui_today.json,report_reference_sql.json')
main('UC06-112',G4,base=g('UC06-112'),ev='uc05_R9.png,uc05_today_1280.png')
r=main('UC06-113',G4,base=g('UC06-113','uc05.json'),ev='uc05_rpc_today.json,uc05_rpc_R9.json');r['actual']+=' · A: '+g('UC06-113 (A)')['actual']
main('UC06-114',G4,base=g('UC06-114'),ev='report_reference_sql.json,uc05_ui_today.json')
# RG-07 (SQL-RO)
oc=SB['oi_columns'];idx=SB['oi_indexes'];con=SB['oi_constraints'];orig=['id:bigint:NO:','order_id:uuid:NO:','menu_item_id:integer:NO:','name_snapshot:text:NO:','unit_price_snapshot:numeric:NO:','qty:integer:NO:','line_total:numeric:NO:']
c1=not any('order_items_order_menu_uniq' in x for x in idx+con);c2=any('order_items_order_menu_optset_uniq' in x and '(order_id, menu_item_id, option_set_key)' in x for x in idx);c3=oc[:7]==orig
newc=oc[7:];c4=all(x.startswith('option_set_key:text:NO:')and "''" in x or ':YES:' in x for x in newc)
c5=any('qty > 0) AND (qty <= 99' in x for x in con) and any('line_total = (unit_price_snapshot * (qty)::numeric)' in x for x in con) and any('REFERENCES orders(id) ON DELETE CASCADE' in x for x in con) and any('REFERENCES menu_items(id) ON DELETE RESTRICT' in x for x in con)
main('UC06-106',G4,'Pass' if c1 and c2 and c3 and c4 and c5 and SB['baseline_keys']==['']  else 'Fail',"(TC v1.3) unique เดิม (order_id, menu_item_id) ไม่มีแล้ว · unique ใหม่ + option_set_key มีอยู่ · คอลัมน์เดิมเหมือนเดิม · คอลัมน์ใหม่ nullable หรือ NOT NULL DEFAULT '' ก็ได้ · บิลเดิมคีย์ '' · CHECK/FK คงอยู่",f"unique เดิมหาย={c1} · unique ใหม่={[x for x in idx if 'optset' in x]} ={c2} · คอลัมน์เดิม 7 ตัวตรง db/006={c3} · คอลัมน์ใหม่={newc} (NOT NULL DEFAULT '' = ยอมรับตาม v1.3)={c4} · CHECK/FK={c5} · baseline_keys={SB['baseline_keys']} · schema เหมือน Run 1 (ไม่มี migration ใหม่)",'snapshot_before.json',SB['at_ict'])
okb=SB['baseline_orders_md5']==SA['baseline_orders_md5'] and SB['baseline_items_md5']==SA['baseline_items_md5'] and SB['baseline_items_n']==SA['baseline_items_n']==12 and len(SB['baseline_orders_md5'])==6 and SA['baseline_keys']==['']
main('UC06-107',G4,'Pass' if okb else 'Fail','md5 บิล baseline 6 บิล/12 แถว ไม่เปลี่ยน · คีย์ชุดตัวเลือกบิลเดิมว่าง · ไม่มี snapshot ตัวเลือกของบิลเดิม',f"md5 ก่อนรอบ ({SB['at_ict']}) = หลัง cleanup ({SA['at_ict']}) ทุกบิล={okb} · 6 บิล 12 แถว · option_set_key distinct={SA['baseline_keys']} · order_item_options หลัง cleanup={SA['order_item_options']}",'snapshot_before.json,snapshot_after.json',SA['at_ict'])
diff=L('snapshot_diff.json')
main('UC06-120',G4,'Pass' if diff['identical'] and SB['users']==4 and SB['orders']==6 and SB['order_items']==12 and SB['app_admins']==2 and SB['menu']=='12/10/1781.25' and SB['order_item_options']==0 else 'Fail','ก่อนรอบ = baseline ของ UC06 Run 1 · หลัง cleanup = ก่อนรอบทุกค่า · mock ลบหมด · ไม่มี DROP/TRUNCATE/ALTER',f"ก่อนรอบ {SB['at_ict']} = UC06 Run 1 หลัง cleanup (09:10:08) ทุก key · หลัง cleanup {SA['at_ict']}: diff keys={diff['diff_keys']} · users/profiles {SA['users']}/{SA['profiles']} orders/items {SA['orders']}/{SA['order_items']} options {SA['order_item_options']} app_admins {SA['app_admins']} menu {SA['menu']} master_md5 {SA['master_md5']} · ลบ 26 บิล/52 รายการ/52 ตัวเลือก (09:54:00) + mock admin (09:54:08) · คำสั่งเขียน: INSERT mock admin, UPDATE is_active (window), DELETE ตาม id เท่านั้น",'snapshot_before.json,snapshot_after.json,snapshot_diff.json,mock_orders_before_cleanup.json',SA['at_ict'])
fk=SB['fk_all'];tgt=[f for f in fk if re.search(r'-> (menu_options|menu_option_groups|menu_item_option_groups) ',f)]
main('UC06-126',G4,'Pass' if tgt and all(not f.endswith('del=c') for f in tgt) and 'order_items.order_items_order_id_fkey -> orders del=c' in fk else 'Fail','FK ทุกตัวที่ชี้ไปยังตัวเลือก/กลุ่ม/ตารางเชื่อม confdeltype ≠ c · order_items → orders (cascade เดิม) ไม่เปลี่ยน',f"FK → Master: {tgt} · order_items → orders del=c (เดิม)",'snapshot_before.json',SB['at_ict'])
main('UC06-127',G4,'Pass' if len(SA['options'])==8 and all(o['is_active'] for o in SA['options']) and CK['any_fn_deletes_options']==0 and not any('DELETE' in x for x in SA['grants']) and SB['master_md5']==SA['master_md5']==WL['steps'][-1]['master_md5'] else 'Fail','ตัวเลือกจริง 8 ตัวอยู่ครบ (น้ำ/แห้งกลับ active หลังหน้าต่าง) · ไม่มีการลบตัวเลือก · client DELETE ไม่ได้',f"หลังรอบ: 8 ตัวเลือก active={[o['id'] for o in SA['options'] if o['is_active']]} · master_md5 ก่อนรอบ=ก่อนหน้าต่าง=หลังหน้าต่าง=หลัง cleanup ({SA['master_md5']}) · grants ไม่มี DELETE · ไม่มีฟังก์ชันที่ลบ menu_options ({CK['any_fn_deletes_options']}) · 076–078 DELETE ถูกปฏิเสธ",'snapshot_after.json,sql_checks_during.json,window_log.json',SA['at_ict'])
# ---------------- G5 other TCs rerun ----------------
done={r['tc'] for r in rows}
for t in ['UC06-010','UC06-018','UC06-019','UC06-022','UC06-023','UC06-024','UC06-025','UC06-026','UC06-027','UC06-028','UC06-029','UC06-031','UC06-032','UC06-034','UC06-035','UC06-036','UC06-038','UC06-041','UC06-042','UC06-125']: main(t,G5,base=g(t,'ui1.json'))
for t in ['UC06-001','UC06-002','UC06-003','UC06-004','UC06-005','UC06-039','UC06-043','UC06-044']+[f'UC06-{i:03d}' for i in list(range(46,61))+list(range(62,74))]+['UC06-076','UC06-077','UC06-078','UC06-081','UC06-082','UC06-085']: main(t,G5,base=g(t,'rest_results.json'),ev='rest.log' if t not in('UC06-001','UC06-002','UC06-003','UC06-004','UC06-005') else 'ac1_master_anon.json')
x1,x3=g('UC06-079 (ปกติ)'),g('UC06-079 (หลังคืนค่า)')
main('UC06-079',G5,'Pass' if x1['status']==x3['status']=='Pass' else 'Fail','anon = A (200) เฉพาะ active 2 กลุ่ม 8 ตัว ปกติ/หลังคืนค่า (ช่วงปิดวุ้นเส้นไม่ได้รันซ้ำ; ระหว่างหน้าต่าง 123 anon เห็น 6 ตัว ไม่มี 7,8)',f"ปกติ: {x1['actual']} · หลังคืนค่า: {x3['actual']}",'rest.log,ui2.log',x3['at']);addsub('UC06-079/ปกติ',x1);addsub('UC06-079/หลังคืนค่า',x3)
for t in ['UC06-089','UC06-093','UC06-095','UC06-096']: main(t,G5,base=g(t,'ui2.json'))
y1,y2=g('UC06-097a'),g('UC06-097b');main('UC06-097',G5,'Pass' if y1['status']==y2['status']=='Pass' else 'Fail','viewport เตี้ย 360x500 และ 740x360: เลือกครบและยืนยันได้',f"360x500: {y1['actual']} · 740x360: {y2['actual']}",'ui_097a_360x500.png,ui_097b_740x360.png',y2['at']);addsub('UC06-097/360x500',y1);addsub('UC06-097/740x360',y2)
for t in ['UC06-103','UC06-105']: main(t,G5,base=g(t,'ui2.json'))
# ---------------- checks ----------------
ids=[r['tc'] for r in rows];assert len(ids)==len(set(ids)),[i for i in ids if ids.count(i)>1]
order={G1:1,G2:2,G3:3,G4:4,G5:5}
allrows=[]
for gname in [G1,G2,G3,G4,G5]:
    for r in [r for r in rows if r['ac']==gname]:
        allrows.append(r);allrows+=[s for s in sub if s['tc'].split('/')[0]==r['tc']]
meta=json.load(open('uc06_rt161_meta.json'))
os.makedirs(TC+'evidence/uc06-retest-v161',exist_ok=True)
for f in glob.glob(E+'*'):
    if os.path.isfile(f) and not f.endswith(('hdr.txt','index.html')): shutil.copy(f,TC+'evidence/uc06-retest-v161/')
shutil.copytree(E+'served',TC+'evidence/uc06-retest-v161/served',dirs_exist_ok=True)
os.makedirs(TC+'scripts',exist_ok=True);os.makedirs(TC+'scripts/uc06_sql',exist_ok=True)
for f in glob.glob('uc06rt_*.mjs')+['build_uc06_rt161.py','uc06_rt161_meta.py','gen_report_uc06_rt.py']: shutil.copy(f,TC+'scripts/'+f)
for f in glob.glob('uc06_sql/rt_*.sql'): shutil.copy(f,TC+'scripts/uc06_sql/')
res=build(meta,allrows,TC+'UC06_retest_results_v1.6.1_v1.0.html',TC+'UC06_retest_results_v1.6.1_v1.0.json')
print(res[0]);print({a:{k:v for k,v in d.items() if v} for a,d in res[1].items()})
print([ (r['tc'],r['status']) for r in rows if r['status']!='Pass'])
