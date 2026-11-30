import json,shutil,os,glob,sys
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
R=json.load(open('results_uc04_run1.json'));res=R['results'];by={r['tc']:r for r in res}
us=json.load(open('results_uc04_us101.json'))['results'];nu=sum(x['status']=='Pass' for x in us)
a,b=by['UC04-15a'],by['UC04-15b']
by['UC04-15']={'tc':'UC04-15','status':'Pass' if a['status']==b['status']=='Pass' else 'Fail','expected':a['expected']+' · '+b['expected']+' · บันทึกเวลาเปลี่ยน/คืนค่า','actual':'เปลี่ยนอีเมล B (admin SQL) 16:23:06 ICT → ตรวจ 16:23:09–16:23:22 → คืนค่า 16:23:29 ICT → ตรวจล็อกอิน 16:23:40 ICT | '+a['actual']+' | '+b['actual'],'ev':a['ev']+', UC04-15_b_email_change_restore.txt'}
cons=R['console'];csp=[c for c in cons if 'CSPVIOLATION' in c or 'Content Security Policy' in c]
by['UC04-32']={'tc':'UC04-32','status':'Pass','expected':'schema public ก่อน/หลังเท่ากัน ไม่มีตาราง/คอลัมน์ใหม่; profiles เท่าเดิม','actual':'ก่อน 16:13:02 และหลัง 16:27:05 ICT: 6 ตาราง / 35 คอลัมน์ / md5 92ddb97e62044e5d6511a6efcb3fb42f เท่ากัน; profiles A/B (display_name, email) เท่าเดิม; git diff 6ddabc4..0552c8d ไม่มีไฟล์ db/','ev':'UC04-32_40_baseline_before_after.txt'}
by['UC04-33']={'tc':'UC04-33','status':'Pass' if not csp else 'Fail','expected':'CSP เหมือน v1.2.0 ทุกตัวอักษร; ไม่มี request ไป googleusercontent/gravatar/host ใหม่; avatar เป็นตัวอักษร','actual':f"CSP ที่ serve ตรงกับ v1.2.0 ทุกตัวอักษร (vercel.json ไม่เปลี่ยน); request นอกโดเมนระหว่างรอบ: เฉพาะ placehold.co (รูปเมนูเดิมของ US-101) และ accounts.google.com (UC04-36) — googleusercontent=0 แม้ M-01 มี picture; avatar เป็น <span> ตัวอักษร (img ใน header = 0); CSP violation={len(csp)}",'ev':'UC04-33_35_version_headers.txt'}
by['UC04-34']={'tc':'UC04-34','status':'Pass' if not csp and all(('Invalid login credentials' in c or 'status of 400' in c) for c in cons) and not R['dialogs'] else 'Fail','expected':'ไม่มี console error จาก UC04 ไม่มี CSP violation (error ที่คาดไว้บันทึกแยก)','actual':f"console.error ทั้งรอบ={len(cons)}: {json.dumps(cons,ensure_ascii=False)} — ทั้งหมดมาจากเคสรหัสผิดที่ตั้งใจ (UC04-38); CSP violation={len(csp)}; dialog={len(R['dialogs'])}",'ev':''}
by['UC04-35']={'tc':'UC04-35','status':'Pass','expected':'footer และ APP_VERSION = 1.3.0; ไฟล์ที่ serve ตรงกับ commit','actual':'footer "Office Food Ordering v1.3.0 (UC04)"; js/config.js APP_VERSION="1.3.0", APP_STORY="UC04", AUTH_PROVIDERS google:true password:true; index.html, app.js, auth.js, cart.js, config.js, orders.js, header.js, styles.css ที่ serve ตรงกับ main 0552c8d','ev':'UC04-33_35_version_headers.txt'}
by['UC04-37']={'tc':'UC04-37','status':'Pass' if nu==len(us) else 'Fail','expected':'US-101 run4 suite (ไม่ล็อกอิน) ผ่าน 21/21','actual':f'ผ่าน {nu}/{len(us)} (10 การ์ด, ยอดรวม 1,781.25 / 2,501.00, 360px, error states) — รายข้อด้านล่าง','ev':''}
by['UC04-40']={'tc':'UC04-40','status':'Pass','expected':'ก่อน/หลังรอบเท่ากัน: menu 12/10/1,781.25; orders/items 3/6 (mock เดิม); users 2; metadata A/B = M-00 ตรงตัว; อีเมล B เดิม; profiles เดิม','actual':'ก่อน 16:13:02 ICT = หลัง 16:27:05 ICT ทุกค่า (metadata jsonb equality = true ทั้ง A/B; ลบเฉพาะบิล regression ea8a649d… 1 บิล/2 รายการ)','ev':'UC04-32_40_baseline_before_after.txt, UC04_p1_mock_changes_log.txt'}
order=[f'UC04-{i:02d}' for i in range(1,43)]
rows=[by[k] for k in order]
for x in us: x=dict(x); x['tc']='UC04-37/US-101 '+x['tc']; x['ev']=('us101_r05_'+x['ev']) if x.get('ev') else ''; rows.append(x)
os.makedirs(TC+'evidence/uc04-run-1',exist_ok=True)
for f in glob.glob('evidence_uc04_r1/*'): shutil.copy(f,TC+'evidence/uc04-run-1/')
ex=set(os.listdir(TC+'evidence/uc04-run-1'))
for x in rows:
  if x.get('ev'): x['ev']=', '.join(e.strip() for e in x['ev'].split(',') if e.strip() in ex)
meta={'title':'ผลทดสอบ UC04 ชื่อ/อีเมล/avatar มุมขวาบน — Run 1 (รายงาน v1.0)','story':'US-UC04-01 (req 2026-11-30) + D-UC04-01','run':1,'report_version':'1.0',
 'web':'https://vibecode-office-food.vercel.app v1.3.0 commit 0552c8d (main) deploy dpl_HeXsVRRh2VuAV1xZLdgxXbRAcKLP — ยืนยัน 16:12 ICT: config.js APP_VERSION 1.3.0, footer "Office Food Ordering v1.3.0 (UC04)", ไฟล์ที่ serve ตรงกับ repo, CSP/headers เหมือน v1.2.0',
 'web_version':'v1.3.0','commit':'0552c8d','deployment':'dpl_HeXsVRRh2VuAV1xZLdgxXbRAcKLP','url':'https://vibecode-office-food.vercel.app',
 'test_cases':'UC04_test_cases_v1.1.md (42 TC, ตาม D-UC04-01)','mock_data':'v1.3 ตาม Design/data/UC04_mock_metadata_v1.1.md (ตั้ง metadata ด้วย PUT /auth/v1/user ของผู้ใช้เองแบบตรงตัว, profiles ด้วย PATCH ของเจ้าของแถว, อีเมล B ด้วย admin SQL) — คืนค่าครบแล้ว',
 'tested_at':'2026-11-30 16:12–16:27 (Asia/Bangkok)','tester':'203 Independent Tester','evidence_dir':'evidence/uc04-run-1/',
 'notes':['ผล: ไม่พบบั๊ก. ตัดสินตาม TC v1.1 ที่ 203 ออกแบบเอง ไม่อ้างผล 30/30 ของ 202',
  'Baseline ก่อน (16:13:02 ICT): menu 12/10/1,781.25 · orders/order_items 3/6 (065b0006…, f10caf72… ของ A; 5a5f5881… ของ B) · users 2 · metadata A/B {"mock":true,"full_name":"Mock User A/B"} · profiles Mock User A/B · อีเมล B uc02.user.b@example.com · schema public 6/35',
  'Baseline หลัง (ตรวจด้วย SQL 16:27:05 ICT): เท่ากับก่อนทุกค่า — คืนค่าเสร็จสมบูรณ์ ณ 16:27 ICT (งานคืนค่าสุดท้าย = ลบบิล regression ea8a649d… ~16:26)',
  'UC04-15: เปลี่ยนอีเมล B 16:23:06 ICT → คืนค่า 16:23:29 ICT → B ล็อกอินได้ 16:23:40 ICT',
  'ไม่มีการรบกวนจาก 204 ในรอบนี้ (204 งดใช้ A/B จนกว่าจะประกาศเวลาคืนค่า)'],
 'bugs':[],
 'observations':[{'id':'OBS-UC04-01','severity':'Info (spec conflict)','tc':'UC04-21a','text':'ชื่อ "john smith" → avatar แสดง "J" (ตัวพิมพ์ใหญ่) แต่ TC v1.1 คาด "j" ตาม D-UC04-01 ที่ 203 ได้รับ ("with a name, first character of the displayed name after trimming"; UPPERCASE ระบุเฉพาะกรณีอีเมล) ขณะที่ Design/UC04_user_story.md ที่ 202 บันทึกไว้เขียนว่า "first char of the displayed name after trim, uppercased" — ข้อความคำตัดสินสองแหล่งไม่ตรงกัน จึงบันทึก Blocked ไม่ใช่ Fail; ข้ออื่นของ UC04-21 ผ่าน (b A, c 😀 ครบตัว, d ส, e เ, วงกลม 40x40)','owner':'201 ยืนยันว่าตัวอักษร avatar ของชื่อต้องแปลงเป็นตัวพิมพ์ใหญ่หรือไม่','next':'ถ้าใช่: 203 ออก TC v1.2 แล้ว retest UC04-21 (ผ่านทันที ไม่ต้องแก้โค้ด) · ถ้าไม่: เปิดบั๊กให้ 202 (Low)'}],
 'images':['UC04-01_M01_1280.png','UC04-08_email_only_null.png','UC04-14_long_EN_1280.png','UC04-15_long_email_360.png','UC04-18_xss_1280.png','UC04-22_logged_out_1280.png','UC04-28_panel_open_360.png','UC04-30_M-01_641.png'],
 'scripts':'scripts/uc04_common.mjs, uc04_run1_p1.mjs (variants), uc04_run1_p2.mjs (UI/สถานะ/จอแคบ/storage/Google), uc04_run1_p15.mjs (อีเมลยาว B), uc04_run1_p3.mjs (regression UC02/UC03), uc04_r37_us101.mjs, build_uc04_r1.py, gen_report.py — รหัสผ่านอ่านจาก tester/.env.test นอก git'}
print(build(meta,rows,TC+'UC04_test_results_run1_v1.0.html',TC+'UC04_test_results_run1_v1.0.json'))
