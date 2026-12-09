import json
E='evidence_uc06_r1/';SB=json.load(open(E+'snapshot_before.json'));SA=json.load(open(E+'snapshot_after.json'));WL=json.load(open(E+'window_log.json'))
bl=[]
for k in ['users','profiles','orders','order_items','order_item_options','app_admins','menu','master_md5','menu_md5','app_admins_md5','owner_users_md5','owner_profiles_md5','baseline_items_n','baseline_keys']:
    bl.append([k,json.dumps(SB[k],ensure_ascii=False),json.dumps(SA[k],ensure_ascii=False)+(' ✓' if SB[k]==SA[k] else ' ✗')])
for o in SB['baseline_orders_md5']:
    bl.append([f'บิล {o} orders/items md5',SB['baseline_orders_md5'][o]+' / '+SB['baseline_items_md5'][o],SA['baseline_orders_md5'][o]+' / '+SA['baseline_items_md5'][o]+(' ✓' if SB['baseline_orders_md5'][o]==SA['baseline_orders_md5'][o] and SB['baseline_items_md5'][o]==SA['baseline_items_md5'][o] else ' ✗')])
for k in ['policies','grants','functions','rls','fk_all','oi_columns','oi_indexes','oi_constraints']:
    bl.append([k+' (ทั้งก้อน)','เหมือนหลัง cleanup' if SB[k]==SA[k] else 'ต่าง','✓' if SB[k]==SA[k] else '✗'])
meta={'title':'UC06 Test Results — Run 1 v1.0 (เลือกตัวเลือกเมนู ก๋วยเตี๋ยวเรือ)',
'web':'https://vibecode-office-food.vercel.app — Office Food Ordering v1.6.0 (UC06) · commit ca1427b4b1c4733d3111287e9afb137388777540 · Vercel dpl_vd6NJMCoHVvPXKzH3FKRDoPBgpyQ (READY, production) · CSP เดิม',
'db':'Supabase yhcjsgbffgabsmsybnle · migrations uc06_menu_options (20261209011342), uc06_menu_options_r2_place_order (20261209011452), uc06_option_set_key (20261209012324) · db/012 ใช้แล้ว (option_set_key, order_items_order_menu_optset_uniq, order_item_options)',
'test_cases':'UC06_test_cases_v1.2.md (124 TC ที่ใช้งาน) + US-101_test_cases_v1.3.md + คำตัดสิน 201 (08:32 ICT)',
'mock_data':'UC06_mock_data_plan_v1.2.md → Design/data/UC06_mock_metadata_v1.0.md',
'tested_at':'2026-12-09 08:31–09:10 ICT (UTC+7)','tester':'203 Independent Tester',
'evidence_dir':'evidence/uc06-run-1/',
'notes':['ค่าคาดหวังเขียนโดย 203 จาก TC v1.2 / Master / SQL อ่านอย่างเดียวของ 203 เอง ไม่ใช้ผลจากโปรแกรมของ 202',
 'บิลทดสอบสร้างผ่าน UI หรือ RPC place_order ในฐานะ A/B เท่านั้น (ไม่มี SQL INSERT บิล) · คำสั่งเขียน DB ของ 203: INSERT/DELETE mock admin ชั่วคราว, UPDATE menu_options.is_active 3 ครั้งในหน้าต่างเดียว, DELETE ตาม id ที่ติดตาม (มี guard user_id in (A,B)) · ไม่มี DROP/TRUNCATE/ALTER',
 'ตามคำตัดสิน 08:32: UC06-125 และบรรทัดค้างในตะกร้า = Info อ้าง BL-UC06-CARTLINE (ไม่ใช่ Fail) · การไม่มี groups.is_active และการ DROP ตาราง draft = ยอมรับ ไม่ใช่ defect · Q18 บิลเจ้าของ = อ่านอย่างเดียว รายงานเป็น limitation (UC06-110)',
 'Info/N/A/Limitation ไม่นับเป็น Pass/Fail · Blocked 0'],
'regression_sets':[
 {'id':'RG-01','scope':'US-101 run4 (UC06-115)','result':'21/21 Pass','tc':'UC06-115'},
 {'id':'RG-02','scope':'UC02 login/logout/guard/IDOR (UC06-116)','result':'10/10 Pass','tc':'UC06-116'},
 {'id':'RG-03','scope':'UC03 ประวัติ/รายละเอียด/IDOR (UC06-117)','result':'4/4 Pass','tc':'UC06-117'},
 {'id':'RG-04','scope':'สัญญา place_order เดิม UC03-01..06,14..17 (UC06-117)','result':'11/11 Pass (10 ข้อ + UC03-02 UI)','tc':'UC06-117'},
 {'id':'RG-05','scope':'UC04 header (UC06-118)','result':'2/2 Pass','tc':'UC06-118'},
 {'id':'RG-06','scope':'UC05 รายงาน 21 ข้อ (UC06-119) + 111–114','result':'21/21 Pass + 111–114 Pass','tc':'UC06-111..114,119'},
 {'id':'RG-07','scope':'DB contract / baseline (UC06-106,107,120,126,127)','result':'4 Pass · 1 Fail (106 คอลัมน์ใหม่ไม่ nullable)','tc':'UC06-106,107,120,126,127'}],
'window':WL,'baseline':bl,
'bugs':[
 {'id':'BUG-UC06-01','severity':'Medium','story':'UC06 AC2','tc':'UC06-013 (+ US-101 TC-18b ที่เกี่ยวข้อง)','versions':'web v1.6.0 ca1427b / db uc06_option_set_key','repro':'1) เปิด https://vibecode-office-food.vercel.app/ โดยทำให้ GET /rest/v1/menu_item_option_groups (โหลดตัวเลือก) ล้มเหลว (Playwright route abort หรือ ตอบ 500) 2) รอหน้าโหลด','expected':'ก๋วยเตี๋ยวเรือเพิ่มไม่ได้ + ข้อความไทย แต่เมนูอื่น (เช่น กะเพรา) ยังแสดงและสั่งได้ตามปกติ','actual':'ทั้งหน้าเมนูแสดง "⚠️ ไม่สามารถโหลดเมนูได้ในขณะนี้ กรุณาลองใหม่อีกครั้ง" การ์ดเมนู 0 ใบ สั่งเมนูใดไม่ได้เลย (กรณีล้มตอนกดเมนูทำงานถูกต้อง)','evidence':'ui_013_abort_page.png, ui_013_500_page.png, ui3b.log; เทียบ ui_013_click_abort.png','suspected_cause':'init รอโหลดเมนูกับตัวเลือกพร้อมกัน (เช่น Promise.all) ถ้าตัวเลือกล้มจึงล้มทั้งเมนู','owner':'202','next':'แยกการโหลดตัวเลือกออกจากเมนู (ล้มเฉพาะเมนูที่มีตัวเลือก) → 203 retest UC06-013 + US-101 TC-18b'},
 {'id':'BUG-UC06-02','severity':'Low','story':'UC06 AC11','tc':'UC06-099','versions':'web v1.6.0 ca1427b','repro':'เปิด dialog ก๋วยเตี๋ยวเรือ → กด Tab ×20 แล้ว Shift+Tab ×20 ตรวจ document.activeElement ทุกครั้ง','expected':'focus ไม่ออกนอก dialog ตลอด (คำตัดสิน 201 ข้อ 15)','actual':'ทุกรอบการวน focus ออกไปที่ BODY/UI ของเบราว์เซอร์ 1 จังหวะก่อนกลับเข้า dialog; ไม่เคยลงที่ element นอก dialog (พื้นหลัง inert)','evidence':'ui2.log, ui3.log (UC06-099-detail)','suspected_cause':'ใช้ native <dialog>.showModal() โดยไม่มี focus wrap ที่ปุ่มแรก/สุดท้าย','owner':'202 (หรือ 201 ตัดสินยอมรับพฤติกรรม native)','next':'เพิ่ม focus wrap หรือ 201 ปรับเกณฑ์ → 203 retest UC06-099'},
 {'id':'BUG-UC06-03','severity':'Low','story':'UC06 AC12','tc':'UC06-106','versions':'db migration uc06_option_set_key (20261209012324)','repro':'อ่าน information_schema.columns ของ public.order_items','expected':'คอลัมน์ใหม่ของ order_items (ถ้ามี) เป็น nullable ตาม TC v1.2 (คำตัดสิน 8:10)','actual':"option_set_key text NOT NULL DEFAULT '' (+ CHECK รูปแบบ) — ไม่ nullable; ทำงานสอดคล้องกับ Q1 (บิลเดิม key ว่าง) ส่วนอื่นของ 106 ผ่าน",'evidence':'snapshot_before.json (oi_columns)','suspected_cause':'ออกแบบให้ NOT NULL เพื่อใช้ใน unique index (NULL ไม่ชนกันใน unique)','owner':'201 ตัดสิน แล้ว 202','next':'201 ตัดสิน: ยอมรับ → TC v1.3 ปรับเกณฑ์ / ไม่ยอมรับ → 202 แก้ → 203 retest UC06-106'}],
'observations':[
 {'id':'OBS-UC06-01','severity':'Info','tc':'UC06-123','text':'ข้อความเมื่อทั้งกลุ่ม น้ำ/แห้ง ไม่มีตัวเลือก = "ขออภัย เมนูนี้ไม่พร้อมจำหน่ายชั่วคราว กรุณาเลือกเมนูอื่น" ระดับเมนู ไม่ระบุชื่อกลุ่ม; dialog ไม่แสดงกลุ่ม มีปุ่มปิดเท่านั้น','owner':'201','next':'ยืนยันว่ายอมรับ'},
 {'id':'OBS-UC06-02','severity':'Info','tc':'UC06-125, 075','text':'BL-UC06-CARTLINE: ไม่มีปุ่มลบ/ลดบรรทัด บรรทัดที่มีตัวเลือกถูกปิดค้างในตะกร้า ล้างได้ด้วยรีเฟรชเท่านั้น','owner':'201','next':'backlog'},
 {'id':'OBS-UC06-03','severity':'Info','tc':'UC06-072, 074','text':'anon เรียก RPC ได้ 401/42501 "permission denied for function place_order" ดิบจาก PostgREST (072 อนุญาต); UI ไม่แสดงเพราะ guard','owner':'—','next':'ไม่มี'},
 {'id':'OBS-UC06-04','severity':'Info','tc':'UC06-047..050','text':'จำนวน/จำนวนบรรทัดผิดใช้รหัส UC03_BAD_QTY / UC03_BAD_ITEMS เดิม (ไม่มีรหัส UC06 ใหม่) ข้อความไทยถูกต้อง','owner':'—','next':'ไม่มี'},
 {'id':'OBS-UC06-05','severity':'Info','tc':'UC06-069','text':'พารามิเตอร์เกินระดับบนสุด → PGRST202 404 (ไม่พบฟังก์ชัน) ส่วน field เกินในบรรทัดถูกเพิกเฉย ไม่มีผลต่อราคา','owner':'—','next':'ไม่มี'},
 {'id':'OBS-UC06-06','severity':'Info','tc':'UC06-101','text':'ปิด dialog แล้ว focus กลับไปที่การ์ดก๋วยเตี๋ยวเรือ','owner':'—','next':'ไม่มี'},
 {'id':'OBS-UC06-07','severity':'Limitation','tc':'UC06-084, 106, 107','text':'ไม่มี snapshot ก่อน deploy v1.6.0 → เทียบ policy กับคำนิยามที่บันทึกใน UC05 Run 1 และคอลัมน์กับ db/006; md5 บิลเดิมเทียบก่อนรอบ/หลังรอบ','owner':'203','next':'รอบหน้าถ่าย snapshot ก่อน deploy'},
 {'id':'OBS-UC06-08','severity':'Info','tc':'UC06-013','text':'การรัน 013 ครั้งแรกใน ui2 สคริปต์ match query string ผิด → แทนที่ด้วย ui3/ui3b/ui3c (ใช้ผลชุดหลัง)','owner':'203','next':'—'},
 {'id':'OBS-UC06-09','severity':'Info','tc':'หน้าต่าง','text':'dry-run สคริปต์หน้าต่าง (08:54 ICT ไม่แก้ DB) สร้างบิล DRY 6 บิล — ติดตามและลบแล้ว ผลไม่นับเป็นหลักฐาน','owner':'203','next':'—'},
 {'id':'OBS-UC06-10','severity':'Info','tc':'UC06-007','text':'OpenAPI /rest/v1/ ด้วย publishable key ตอบ 401 "Secret API key required" จึงตรวจคอลัมน์ด้วย information_schema','owner':'—','next':'—'},
 {'id':'OBS-UC06-11','severity':'Info','tc':'UC06-102','text':'console error ทั้งรอบมีเฉพาะ 2 รายการจาก UC06-075 (server ปฏิเสธโดยตั้งใจ: 400 + log ของแอป)','owner':'—','next':'—'}],
'images':['ui_008_dialog_1280.png','ui_030_two_lines.png','ui_033_12_combos.png','ui_037_K01_success.png','ui_086_K01_detail.png','ui_093_K01_360.png','ui_125_cart_no_buttons.png','ui_013_abort_page.png','ui_013_click_abort.png','win_012_dialog_no_wunsen.png','win_075_reject_cart_kept.png','win_091_K09_history.png','win_123_dialog_soup_unavailable.png','uc05_today_1280.png','us101_r05_TC-12_all.png','REG_UC03_history_A.png'],
'scripts':'scripts/uc06_common.mjs, uc06_ui_lib.mjs, uc06_r1_ui1.mjs, uc06_r1_rest.mjs, uc06_r1_window.mjs, uc06_r1_ui2.mjs, uc06_r1_ui3*.mjs, uc06_r1_us101.mjs, uc06_r1_regr.mjs, uc06_r1_uc05.mjs, uc06_sql/*.sql, build_uc06_r1.py, gen_report_uc06.py (รหัสผ่านอ่านจาก tester/.env.test เท่านั้น)'}
json.dump(meta,open('uc06_r1_meta.json','w'),ensure_ascii=False,indent=1)
