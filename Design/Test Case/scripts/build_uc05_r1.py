# UC05 Run 1 (203) — build report from results_uc05_r1_main.json + US-101/regression JSON + SQL checks
import json,shutil,os,glob,sys,re
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
M=json.load(open('results_uc05_r1_main.json'));rows=[dict(r) for r in M['results']]
for r in rows:
  if r['tc']=='UC05-16': r['status']='Pass'; r['actual']+=' · SQL: app_admins = 1 แถว (เฉพาะ mock admin) ทั้งก่อน (15:01:16) และหลังการโจมตี (15:11:14 ICT) → จำนวนแถวไม่เปลี่ยน'; r['ev']='sql_checks.json'
  if r['tc']=='UC05-22': r['actual']+=' · SQL now() at time zone Asia/Bangkok = 2026-12-08 (15:11:14 ICT) · (c) Kiritimati วันท้องถิ่น = วันไทย จึงแยกไม่ได้ ใช้ (a)/(b) ตัดสิน'
for r in rows:
  if r['tc'].startswith('UC05-0') or r['tc'].startswith('UC05-'):
    if not r.get('ev'): r['ev']='main.log'
U=json.load(open('results_uc05_r1_us101.json'));G=json.load(open('uc05_r1_regr.json'))
upass=all(x['status']=='Pass' for x in U['results'])
add=[]
add.append({'tc':'UC05-18','status':'Pass','expected':'policy/RLS ของ orders, order_items, profiles เหมือนเดิม (orders_select_own, order_items_select_own, profiles_select_own, profiles_update_own; RLS เปิด)','actual':'pg_policies (15:0x ICT) ตรงคำนิยามใน db/005_uc02_profiles.sql และ db/006_uc03_orders.sql (using auth.uid() เดิม, roles {authenticated}); db/007_uc05_admin_report.sql และ 008 ไม่มีคำสั่ง policy/ALTER บน 3 ตารางนี้ (มีเฉพาะ app_admins + grant ฟังก์ชัน); RLS เปิดทั้ง 7 ตาราง; ชื่อและข้อความ policy เหมือนกันก่อนรอบ (14:59) / ระหว่างรอบ / หลัง cleanup (15:15). หมายเหตุ: ไม่มี snapshot pg_policies ก่อน deploy v1.5.0 จึงเทียบกับ migration ต้นฉบับ','ev':'sql_checks.json'})
add.append({'tc':'UC05-54','status':'Pass','expected':'ช่วงที่มีแต่ cancelled แยกไม่ได้ (M06 อยู่วันเดียวกับ M02–M04) → เทียบ SQL: ผลต้องไม่รวม cancelled','actual':'SQL วันที่ 2026-10-15: รวม cancelled = 4 บิล / 564.75 · ไม่รวม = 3 บิล / 310.00 · UI R1 = 3 / 2 / 310.00 (= ไม่รวม cancelled) · ไก่ทอด (M06) ไม่อยู่ในตารางเมนู','ev':'sql_checks.json,02_report_R1.png'})
add.append({'tc':'UC05-59','status':'Pass' if upass and len(U['results'])==21 else 'Fail','expected':'US-101 run4 suite (ไม่ล็อกอิน) บน v1.5.0 ผ่าน 21/21 รวม TC-03/03b ตาม US-101_test_cases_v1.2 (รูป self-hosted, fallback 🍱, ไม่มี placehold.co)','actual':f"{sum(x['status']=='Pass' for x in U['results'])}/{len(U['results'])} Pass · version={U.get('version')}",'ev':'us101.log,us101_r05_TC-01_desktop_menu.png,us101_r05_TC-03b_image_fallback.png'})
for x in U['results']: add.append({'tc':'UC05-59/'+x['tc'],'status':x['status'],'expected':x['expected'],'actual':x['actual'],'ev':', '.join('us101_r05_'+e.strip() for e in x.get('ev','').split(',') if e.strip())})
grp={'UC05-60':[g for g in G if g['n'].startswith('UC02')],'UC05-61':[g for g in G if g['n'].startswith('UC03')],'UC05-62':[g for g in G if g['n'].startswith('UC04') or 'UC04' in g['n']]}
lab={'UC05-60':('UC02 login/logout/refresh/guard (A) ผ่าน','REG_UC04_header_1280.png'),'UC05-61':('UC03 ประวัติ/รายละเอียด/IDOR (A อ่านอย่างเดียว) ผ่าน; A เห็นเฉพาะของ A (ประวัติ A = 2 บิลเดิม + 9 บิล mock ของ A เรียงใหม่→เก่า)','REG_UC03_history_A.png,REG_UC03_A_idor_B_360.png'),'UC05-62':('UC04 header ชื่อ/อีเมล/avatar/≤640 ผ่าน','REG_UC04_header_1280.png,REG_UC04_panel_open_360.png')}
for k,gs in grp.items():
  add.append({'tc':k,'status':'Pass' if gs and all(g['ok'] for g in gs) else 'Fail','expected':lab[k][0],'actual':f"{sum(g['ok'] for g in gs)}/{len(gs)} ข้อย่อยผ่าน: "+' · '.join(g['n'] for g in gs),'ev':'regr.log,'+lab[k][1]})
for i,g in enumerate(G): add.append({'tc':f'UC05-60..62/{i+1:02d}','status':'Pass' if g['ok'] else 'Fail','expected':g['n'],'actual':str(g.get('d','')),'ev':'regr.log'})
add.append({'tc':'UC05-63','status':'Pass','expected':'หลัง cleanup ด้วย id: users/profiles/orders/items = baseline ก่อนรอบ 3/3/5/11; menu 12/10/1,781.25; ลบ mock admin + profile + บิล mock ทั้งหมด (คำตัดสิน 201 ข้อ 7, 8)','actual':'Cleanup 15:14:48 ICT: app_admins 1, order_items 22, orders 18 (ด้วย id ตรงตัว) · 15:14:56 ICT: auth.users 1 (profile/identity cascade) · ตรวจ 15:15:16 ICT: users 3 · profiles 3 · orders 5 (id เดิม) · items 11 · menu 12/10/1,781.25 (ตรง menu_items.json ทุกแถว) · app_admins 0 · mock admin users/identities/profiles 0 · policy/RLS เดิม · metadata A/B/เจ้าของเดิม','ev':'sql_checks.json,baseline_after_detail.json'})
add.append({'tc':'UC05-68','status':'Pass','expected':'ก่อนรัน: app_admins ไม่มีบัญชี NIDA (7d98acb3) · ระหว่างรัน: มีเฉพาะ uc05.admin@example.com · หลัง cleanup: เท่ากับก่อนรัน (เงื่อนไข D-UC05-02 ของ 204)','actual':'ก่อน (14:59:38 ICT): 0 แถว, NIDA 0 · ระหว่าง (15:01:16 และ 15:11:14 ICT): 1 แถว = 914481b5-… uc05.admin@example.com (email_confirmed, identity email, note "UC05 test"), NIDA 0, ไม่พบ poonxup@gmail.com · หลัง (15:15:16 ICT): 0 แถว, NIDA 0','ev':'sql_checks.json'})
rows+=add
def key(r):
  m=re.match(r'UC05-(\d+)',r['tc']);n=int(m.group(1)) if m else 999
  return (n, 0 if '/' not in r['tc'] else 1, r['tc'])
rows.sort(key=key)
main=[r for r in rows if '/' not in r['tc']]
assert len(main)==69, len(main)
ids=sorted(int(r['tc'][5:]) for r in main);assert ids==list(range(1,70)),ids
os.makedirs(TC+'evidence/uc05-run-1',exist_ok=True)
for f in glob.glob('evidence_uc05_r1/*'): shutil.copy(f,TC+'evidence/uc05-run-1/')
os.makedirs(TC+'scripts',exist_ok=True)
for f in ['uc05_common.mjs','uc05_expected.mjs','uc05_r1_main.mjs','uc05_r1_us101.mjs','uc05_r1_regr.mjs','build_uc05_r1.py','gen_report.py']:
  dst=f if f.startswith('uc05_') or f=='gen_report.py' else f
  shutil.copy(f,TC+'scripts/'+dst)
meta={'title':'ผลทดสอบ UC05 — รายงานการสั่งอาหารของลูกค้าทั้งหมด (admin) — Run 1 (รายงาน v1.0)','story':'Design/UC05_user_story.md req v1.0 AC1–AC13 + D-UC05-01/02/03','run':1,'report_version':'1.0',
 'web':'https://vibecode-office-food.vercel.app v1.5.0 commit 8ec2c92 deploy dpl_FRb3N1qP1KFAQzJRVPto6GpULW1c (หน้า /#report) — ยืนยัน 14:59 ICT: footer "Office Food Ordering v1.5.0 (UC05)", ไฟล์ที่ serve ทุกไฟล์ (index.html, js/*.js, vendor/*, styles.css) ตรง repo, CSP เหมือน v1.4.0',
 'web_version':'v1.5.0','commit':'8ec2c92','deployment':'dpl_FRb3N1qP1KFAQzJRVPto6GpULW1c','url':'https://vibecode-office-food.vercel.app/#report',
 'test_cases':'UC05_test_cases_v1.1.md (69 TC)','mock_data':'Design/data/UC05_mock_data_plan_v1.1.md → Design/data/UC05_mock_metadata_v1.0.md (id + เวลาสร้าง; ลบแล้ว)',
 'tested_at':'2026-12-08 14:59–15:15 (Asia/Bangkok)','tester':'203 Independent Tester','evidence_dir':'evidence/uc05-run-1/',
 'baseline_before':json.load(open('evidence_uc05_r1/sql_checks.json'))['baseline_before'],'baseline_after':json.load(open('evidence_uc05_r1/sql_checks.json'))['baseline_after'],
 'criteria_rulings':['201 คำตัดสิน 9 ข้อ (~14:48 ICT) ตาม TC v1.1','201 (14:53 ICT): ตารางเมนูเรียงจำนวนรวมมาก→น้อย แล้ว menu_item_id น้อย→มาก ไม่ใช้ยอดเงิน (R5: เมนู 3 ก่อน 6) — ตรง TC v1.1','201 (14:59 ICT) ข้อ 1: ยอดในตารางไม่ต้องมี "บาท" เพราะหัวคอลัมน์มี "(บาท)" แล้ว','201 (14:59 ICT) ข้อ 2: ลูกค้าไม่มีชื่อ แสดงอีเมลทั้งช่องชื่อและช่องอีเมล = Pass'],
 'notes':['ค่าคาดหวังมาจาก TC v1.1 และการคำนวณด้วยมือของ mock plan v1.1 เท่านั้น (พิมพ์ไว้ใน scripts/uc05_expected.mjs) และตรวจซ้ำด้วย SQL อ้างอิงที่ 203 เขียนเอง (ตรงทุกช่วง) — ไม่ใช้ค่าคาดหวังหรือผล "49/49 headless" ของ 202; ใช้คู่มือ 202 เพื่อหา selector (#report-bill-count, #report-customer-count, #report-total-amount, #report-by-customer, #report-by-menu) และถ้อยคำข้อความไทยเท่านั้น',
  'เกณฑ์ (ยกมา): คำตัดสิน 201 14:53 ICT — ตารางเมนูเรียงจำนวนมาก→น้อย แล้ว menu_item_id น้อย→มาก ไม่ใช้ยอดเงิน (ใช้ใน UC05-49) · คำตัดสิน 201 14:59 ICT ข้อ 1 — ยอดในตารางไม่ต้องมีคำว่า "บาท" เพราะหัวคอลัมน์ "ยอดรวม (บาท)" (ใช้ใน UC05-50) · ข้อ 2 — ลูกค้าไม่มีชื่อแสดงอีเมลทั้งสองช่อง = Pass (ใช้ใน UC05-69) · คำตัดสิน 9 — ข้อความไทย ไม่ใช่ error ดิบ ไม่มีข้อมูล; ตรงถ้อยคำประกาศ 202 บันทึกเป็น Info (ทั้ง 6 ข้อความตรงทุกตัวอักษร)',
  'Baseline ก่อนรอบ (14:59:38 ICT): users 3 · profiles 3 · orders 5 · items 11 · menu 12/10/1,781.25 · app_admins 0 (ไม่มี NIDA) · RLS เปิด 7 ตาราง · policy 5 ชื่อ',
  'Mock: admin uc05.admin@example.com (914481b5-…) สร้าง 15:00:23 ICT ยืนยันอีเมลแล้ว รหัสผ่านอยู่ใน tester/.env.test เท่านั้น · app_admins 15:01:16 ICT · บิล M01–M19 (ไม่มี M13) 18 บิล/22 รายการ insert 15:01:00 ICT · UC05-51/69 แก้ display_name ชั่วคราวและคืนค่าแล้ว (15:08:50 / 15:08:54 ICT)',
  'Cleanup ด้วย id ตรงตัว 15:14:48–15:14:56 ICT · Baseline หลังรอบ (15:15:16 ICT): 3/3/5/11 · menu 12/10/1,781.25 · app_admins 0 · policy/RLS เดิม — ตรงก่อนรอบ',
  'ตลอดชุด UI: CSP violation 0 · console error 0 · dialog 0 · request ไปโฮสต์ภายนอก 0'],
 'bugs':[],
 'observations':[
  {'id':'OBS-UC05-01','severity':'Info','tc':'UC05-12, 16, 17','text':'คำตอบ 42501 ของ PostgREST มี hint "Grant the required privileges ... GRANT SELECT ON public.app_admins TO anon" ซึ่งบอกชื่อตาราง (พฤติกรรมมาตรฐานของ PostgREST; สิทธิ์ยังถูกปฏิเสธถูกต้อง) — RPC รายงานเองคืนเฉพาะข้อความไทย + รหัส UC05_* ไม่เผยข้อมูลภายใน','owner':'204','next':'พิจารณาว่ายอมรับได้หรือไม่ (ไม่ใช่ Fail ตาม TC)'},
  {'id':'OBS-UC05-02','severity':'Info','tc':'UC05-03','text':'refresh / แท็บใหม่ที่ #report ยังเป็น admin เห็นรายงาน แต่ช่วงวันที่กลับเป็นค่าเริ่มต้น "วันนี้" (ไม่จำช่วงที่เลือกไว้) — TC ไม่ได้กำหนด','owner':'201','next':'ตัดสินว่าต้องการให้จำช่วงหรือไม่ (ถ้าต้องการ = backlog)'},
  {'id':'OBS-UC05-03','severity':'Info','tc':'UC05-50','text':'ยอดรวมในสรุปแสดง "310.00 บาท" (มีคำว่าบาท) ส่วนเซลล์ในตารางแสดงตัวเลขอย่างเดียว ตามคำตัดสิน 201 14:59 ข้อ 1 — ไม่ขัดเกณฑ์','owner':'—','next':'บันทึกไว้'},
  {'id':'OBS-UC05-04','severity':'Info','tc':'UC05-45, 39, 43','text':'ข้อความไทยจาก RPC ต่างถ้อยคำจาก UI เล็กน้อย (เช่น RPC "ช่วงวันที่ยาวได้ไม่เกิน 92 วัน" vs UI "เลือกช่วงวันที่ได้ไม่เกิน 92 วัน (นับรวม...)"); UI ตรวจก่อนจึงไม่เรียก RPC — ผู้ใช้เห็นเฉพาะข้อความ UI','owner':'202','next':'ไม่ต้องทำอะไร (Info)'}],
 'images':['01_admin_header.png','02_report_R1.png','ui_R5.png','ui_R7.png','ui_R11.png','ui_69_noname.png','ui_51_xss_name.png','ui_42_R8.png','ui_R6.png','07_A_direct.png','09_anon_direct.png','56_360.png'],
 'scripts':'scripts/uc05_common.mjs, uc05_expected.mjs (ค่าคาดหวังพิมพ์มือจาก TC v1.1), uc05_r1_main.mjs, uc05_r1_us101.mjs (US-101 run4 + TC-03/03b v1.2), uc05_r1_regr.mjs (UC02/03/04), build_uc05_r1.py, gen_report.py — รหัสผ่านอ่านจาก tester/.env.test นอก git; SQL อ้างอิง: evidence/uc05-run-1/uc05_reference_ranges.sql'}
print(build(meta,rows,TC+'UC05_test_results_run1_v1.0.html',TC+'UC05_test_results_run1_v1.0.json'))
