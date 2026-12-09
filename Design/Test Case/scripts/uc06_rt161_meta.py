import json
E='evidence_uc06_rt161/';SB=json.load(open(E+'snapshot_before.json'));SA=json.load(open(E+'snapshot_after.json'))
bl=[]
for k in ['users','profiles','orders','order_items','order_item_options','app_admins','menu','master_md5','menu_md5','app_admins_md5','owner_users_md5','owner_profiles_md5','baseline_items_n','baseline_keys']:
    bl.append([k,json.dumps(SB[k],ensure_ascii=False),json.dumps(SA[k],ensure_ascii=False)+(' ✓' if SB[k]==SA[k] else ' ✗')])
for o in SB['baseline_orders_md5']:
    bl.append([f'บิล {o} orders/items md5',SB['baseline_orders_md5'][o]+' / '+SB['baseline_items_md5'][o],SA['baseline_orders_md5'][o]+' / '+SA['baseline_items_md5'][o]+(' ✓' if SB['baseline_orders_md5'][o]==SA['baseline_orders_md5'][o] and SB['baseline_items_md5'][o]==SA['baseline_items_md5'][o] else ' ✗')])
for k in ['policies','grants','functions','rls','fk_all','oi_columns','oi_indexes','oi_constraints','options','links','groups']:
    bl.append([k+' (ทั้งก้อน)','—' ,'เหมือนก่อนรอบ ✓' if SB[k]==SA[k] else 'ต่าง ✗'])
bl.insert(0,['เวลา snapshot',SB['at_ict'],SA['at_ict']])
R1=json.load(open('evidence_uc06_r1/snapshot_after.json'))
same_r1=all(R1.get(k)==SB.get(k) for k in SB if k not in('at_ict','latest_order_ict'))
bl.append(['ก่อนรอบเทียบ UC06 Run 1 หลัง cleanup (09:10:08)','เหมือนทุก key ✓' if same_r1 else 'ต่าง ✗','—'])
meta={'title':'UC06 Retest Results — v1.6.1 v1.0 (BUG-UC06-01 / BUG-UC06-02 + regression)',
'web':'https://vibecode-office-food.vercel.app — Office Food Ordering v1.6.1 (UC06) · commit 728365ab6d1d6a85e0733325b5758575dc7ad5ef · Vercel dpl_6L1gLDVThxhCwAVuRgt1XqyQgy6a (READY, production, สร้าง 2026-12-09 09:20:15 ICT) · CSP เดิม',
'db':'Supabase yhcjsgbffgabsmsybnle · ไม่มี migration ใหม่ (ล่าสุด uc06_option_set_key 20261209012324) · schema/policy/grant/function เหมือน UC06 Run 1',
'test_cases':'UC06_test_cases_v1.3.md + US-101_test_cases_v1.3.md + UC06_retest_plan_v1.6.1_v1.0.md + คำสั่ง 201 09:22 ICT (123/124 ด้วย DB จริง น้ำ/แห้ง)',
'mock_data':'Design/data/UC06_mock_metadata_v1.1.md','tested_at':'2026-12-09 09:22–09:54 ICT (UTC+7)','tester':'203 Independent Tester',
'evidence_dir':'evidence/uc06-retest-v161/',
'versions':[
 ['V-1','202 handoff 09:21 ICT','Pass','commit 728365a, deploy dpl_6L1gLDVThxhCwAVuRgt1XqyQgy6a; origin/main = 728365ab (git ls-remote 09:22)'],
 ['V-2','หน้าเว็บแสดงเวอร์ชัน','Pass','footer "Office Food Ordering v1.6.1 (UC06)" (us101.log VERSION, rt_013.log) · config.js APP_VERSION "1.6.1" APP_STORY "UC06"'],
 ['V-3','Vercel get_deployment','Pass','READY · target=production · githubCommitSha 728365ab… · alias vibecode-office-food.vercel.app · createdAt 09:20:15, ready 09:20:22 ICT'],
 ['V-4','ไฟล์ที่ serve = git 728365a','Pass','12 ไฟล์ md5 ตรง (served_vs_git.txt) · เทียบ ca1427b ต่างเฉพาะ js/app.js, js/menu-options.js, js/config.js (+CHANGELOG ไม่ถูก serve) ตรงตามที่ 202 แจ้ง'],
 ['V-5','CSP header','Pass','เหมือน v1.6.0/v1.5.0 ทุกตัวอักษร (hdr.txt)'],
 ['V-6','DB / migrations','Pass','list_migrations 13 รายการ ล่าสุด 20261209012324 uc06_option_set_key (ไม่มีใหม่) · snapshot ก่อนรอบเทียบ Run 1: policies/grants/functions/FK/index/columns เหมือน'],
 ['V-7','Baseline ก่อนรอบ (หลัง 204 คืนค่า)','Pass','snapshot 09:23:17.900 เหมือน UC06 Run 1 หลัง cleanup ทุก key: users/profiles 4/4, orders/items 6/12 key \'\', order_item_options 0, app_admins 2, menu 12/10/1,781.25, master_md5 c7a13594…, 8 ตัวเลือก active, 2 ลิงก์ (snapshot_before.json)']],
'notes':['ค่าคาดหวังเขียนโดย 203 จาก TC v1.3 / US-101 v1.3 / SQL อ่านอย่างเดียวของ 203 เอง — ผลการอ่านโค้ด/สรุปของ 202 ใช้เป็นข้อมูลเท่านั้น ไม่ใช้เป็นหลักฐาน',
 'บิลทดสอบสร้างผ่าน UI หรือ RPC place_order ในฐานะ A/B เท่านั้น · คำสั่งเขียน DB ของ 203: INSERT mock admin (09:29:19), UPDATE menu_options.is_active ids 7,8 (หน้าต่าง 09:52:04–09:52:25), DELETE ตาม id (09:54:00, 09:54:08) · ไม่มี DROP/TRUNCATE/ALTER · ไม่แตะข้อมูลเจ้าของ',
 'UC06-123/124 ทดสอบด้วย DB จริง (น้ำ/แห้ง ids 7,8 ปิดตามคำสั่ง 201 09:22) · การจำลองฝั่ง client ของ 123 เป็นหลักฐานเสริม (ข้อย่อย 123/sim) · วุ้นเส้นไม่อยู่ในหน้าต่างนี้ (หลักฐานหน้าต่าง Run 1 ของ 012/061/075/091 ยังใช้)',
 'ชุดที่รันซ้ำ: เป้าหมาย retest (013, 099, TC-18b) + 098/100/101 + 123/124 + core happy path + RG-01…07 + TC อื่นของ UI/REST ที่รันในรอบเดียวกัน (กลุ่ม 5) · ไม่ได้รันซ้ำ: 006, 007, 011, 012, 040, 061, 074, 075, 080, 083, 084, 091, 092, 102, 110, 121, 122 และข้อหน้าต่างวุ้นเส้น และข้ออ่านอย่างเดียวบางข้อ (ผล Run 1 v1.1 ยังใช้)',
 'Info/N/A นับแยก ไม่รวมใน Pass/Fail · Blocked 0'],
'regression_sets':[
 {'id':'RG-01','scope':'US-101 run4 (UC06-115) รวม TC-18b','result':'21/21 Pass','tc':'UC06-115'},
 {'id':'RG-02','scope':'UC02 login/logout/guard/IDOR (UC06-116)','result':'10/10 Pass','tc':'UC06-116'},
 {'id':'RG-03','scope':'UC03 ประวัติ/รายละเอียด/IDOR (UC06-117)','result':'4/4 Pass','tc':'UC06-117'},
 {'id':'RG-04','scope':'สัญญา place_order เดิม UC03-01..06,14..17','result':'11/11 Pass','tc':'UC06-117'},
 {'id':'RG-05','scope':'UC04 header (UC06-118)','result':'2/2 Pass','tc':'UC06-118'},
 {'id':'RG-06','scope':'UC05 รายงาน 21 ข้อ + UC06-111–114','result':'21/21 Pass (UC05-49/50 และ 111 ประเมินใหม่จากหลักฐาน — OBS-RT-03) + 111–114 Pass','tc':'UC06-111..114,119'},
 {'id':'RG-07','scope':'DB contract / baseline (UC06-106,107,120,126,127)','result':'5/5 Pass','tc':'UC06-106,107,120,126,127'}],
'window':json.load(open(E+'window_log.json')),'baseline':bl,
'bugs':[
 {'id':'BUG-UC06-01','severity':'Medium','status':'Closed — Fixed in v1.6.1 (retest รอบที่ 1 ผ่าน)','round':'retest round 1','tc':'UC06-013 (+ US-101 TC-18b)','result':'ตัวเลือก Master ล้ม (abort/500) ตั้งแต่เปิดหน้า: เมนู 10 การ์ดแสดงครบ กะเพราเพิ่มได้ · กดก๋วยเตี๋ยวเรือ → "โหลดตัวเลือกของเมนูไม่สำเร็จ ยังไม่ได้เพิ่มลงตะกร้า กรุณาลองใหม่อีกครั้ง" ไม่เพิ่มบรรทัด · ล้มตอนกด/ปลด route/รีเฟรช ทำงานถูกต้อง · TC-18b (โหลดเมนูล้ม) Pass','evidence':'rt_013.log, rt_013_*_page.png, rt_013_*_tap.png, us101.log'},
 {'id':'BUG-UC06-02','severity':'Low','status':'Closed — Fixed in v1.6.1 (retest รอบที่ 1 ผ่าน)','round':'retest round 1','tc':'UC06-099','result':'Tab ×20 / Shift+Tab ×20 ที่ 1280 และ 360 ทั้งสถานะยังไม่เลือก/เลือกครบ: focus อยู่ใน dialog ทุก 40/40 จังหวะ, วนครบรอบ, ลูกศร/Space เข้าถึงตัวเลือกครบ, dialog ข้อความก็ไม่หลุด (radio กลุ่มละ 1 จุด, ปุ่ม disabled ถูกข้าม ตาม 202)','evidence':'rt_099.log, rt_099_*.png'},
 {'id':'BUG-UC06-03','severity':'Low','status':'Closed — Not a bug (requirement clarified) — 201 09:16 ICT; UC06-106 = Pass ใน TC v1.3','round':'—','tc':'UC06-106','result':'option_set_key NOT NULL DEFAULT \'\' ยอมรับ · รอบนี้ 106 Pass ตาม v1.3','evidence':'snapshot_before.json'}],
'observations':[
 {'id':'OBS-RT-01','severity':'Info','tc':'UC06-033','text':'ui1 รันแรกของ 033 ล้ม (dialog ไม่เปิดใน 8 วินาที) ขณะมีเบราว์เซอร์รันพร้อมกัน 3 ตัว; console บันทึก "โหลดตัวเลือกเมนูไม่สำเร็จ: Failed to fetch" (ข้อผิดพลาดเครือข่ายชั่วคราวฝั่งเบราว์เซอร์ แอปแสดงข้อความล้มเหลวตามออกแบบ) · รันแยก 3 ครั้ง Pass (0.7–1.8 วินาทีต่อการกด) → ทำซ้ำไม่ได้ ไม่เปิด bug · ถ้าพบอีกจะเปิดเป็น Medium','owner':'203','next':'เฝ้าดู'},
 {'id':'OBS-RT-02','severity':'Info','tc':'UC06-088','text':'ui2 รันแรก timeout: สคริปต์อ่านรหัสบิล K03 ตอนเริ่มก่อนสคริปต์ REST (รันพร้อมกัน) สร้าง K03 = race ของสคริปต์ทดสอบ ไม่ใช่แอป · รันซ้ำเดี่ยว Pass','owner':'203','next':'—'},
 {'id':'OBS-RT-03','severity':'Info','tc':'UC05-49, UC05-50, UC06-111','text':'สคริปต์ RG-06 รันแรกตัดสิน Fail 3 ข้อ เพราะ hard-code ค่าคาดหวังของ Run 1 (ก๋วยเตี๋ยวเรือ 331 / 16,550.00 / กะเพรา 16) ทั้งที่ UI ตรงกับ SQL อ้างอิงของ 203 (09:44:41 ICT: 325 / 16,250.00 / 13) ทุกค่า · แก้สคริปต์ให้ดึงจาก SQL อ้างอิง และประเมินใหม่จากหลักฐานที่บันทึก (ไม่ได้รันใหม่เพราะ mock admin ถูกลบแล้ว) · เกณฑ์ไม่ลดลง','owner':'203','next':'—'},
 {'id':'OBS-RT-04','severity':'Info','tc':'UC06-013','text':'013 รันแรกมี script error (รอ selector ของ dialog ที่ถูกลบจาก DOM) → แก้และรันใหม่ทั้งชุด ผลรันแรกเก็บไว้ rt_013_firstrun_scripterror.*','owner':'203','next':'—'},
 {'id':'OBS-RT-05','severity':'Info','tc':'UC06-123','text':'ข้อความระดับเมนู "ขออภัย เมนูนี้ไม่พร้อมจำหน่ายชั่วคราว กรุณาเลือกเมนูอื่น" (201 ยอมรับ) แสดงในกล่องข้อความ (opt-notice) ที่มีเฉพาะปุ่ม "ปิด" ทั้งกรณี DB จริงและจำลอง client','owner':'—','next':'—'},
 {'id':'OBS-RT-06','severity':'Info','tc':'UC06-125','text':'BL-UC06-CARTLINE ยังเป็น Info (ไม่มีปุ่มลบ/ลดบรรทัดในตะกร้า) ไม่เปลี่ยนจาก Run 1','owner':'201','next':'backlog'},
 {'id':'OBS-RT-07','severity':'Info','tc':'UC06-105','text':'a11y พื้นฐานของ dialog เป็น Info เหมือน Run 1','owner':'—','next':'—'}],
'images':['rt_013_abort_page.png','rt_013_abort_tap.png','rt_013_500_page.png','rt_013_click_abort.png','rt_013_recover_abort.png','rt_099_1280_chosen.png','rt_099_360_chosen.png','rt_123sim_page-load+tap.png','win_123_dialog_soup_unavailable.png','rt_033_12_combos.png','ui_037_K01_success.png','ui_086_K01_detail.png','us101_r05_TC-12_all.png','us101_r05_OBS-01_load_error.png','uc05_today_1280.png','REG_UC03_history_A.png'],
'scripts':'scripts/uc06rt_common.mjs, uc06rt_ui_lib.mjs, uc06rt_013.mjs, uc06rt_focus.mjs, uc06rt_033.mjs, uc06rt_088.mjs, uc06rt_win123.mjs, uc06rt_123sim.mjs, uc06rt_ui1.mjs, uc06rt_rest.mjs, uc06rt_ui2.mjs, uc06rt_us101.mjs, uc06rt_regr.mjs, uc06rt_uc05.mjs, uc06_sql/rt_*.sql, build_uc06_rt161.py, gen_report_uc06_rt.py (รหัสผ่านอ่านจาก tester/.env.test เท่านั้น)'}
json.dump(meta,open('uc06_rt161_meta.json','w'),ensure_ascii=False,indent=1)
