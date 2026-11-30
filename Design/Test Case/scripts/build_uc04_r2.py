import json,shutil,os,glob,sys
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
R=json.load(open('results_uc04_run2.json'));r21=R['results'][0]
r21['ev']+=', UC04-21_baseline_after_retest.txt'
r1=json.load(open(TC+'UC04_test_results_run1_v1.0.json'))['results']
r1=[x for x in r1 if '/' not in x['tc']]
final=[]
for x in r1:
  if x['tc']=='UC04-21': final.append(('UC04-21','Pass (Run 2 retest)'))
  elif x['tc']=='UC04-36': final.append(('UC04-36','Blocked — limitation (รอบัญชี Google จริงของ owner)'))
  else: final.append((x['tc'],x['status']+' (Run 1)'))
fp=sum(s.startswith('Pass') for _,s in final);ff=sum(s.startswith('Fail') for _,s in final);fb=sum(s.startswith('Blocked') for _,s in final)
rows=[r21]
rows.append({'tc':'UC04-36/carry-over','status':'Blocked-limitation','expected':'(ไม่ได้ทดสอบซ้ำ) ตาม TC v1.2 เป็นข้อจำกัด รอบัญชี Google จริงของ owner','actual':'ยกจาก Run 1: ทดสอบถึงหน้า Google Sign in (accounts.google.com) แล้ว — ไม่ใช่ Fail','ev':''})
os.makedirs(TC+'evidence/uc04-run-2',exist_ok=True)
for f in glob.glob('evidence_uc04_r2/*'): shutil.copy(f,TC+'evidence/uc04-run-2/')
meta={'title':'ผลทดสอบ UC04 — Run 2 (Retest UC04-21) (รายงาน v1.0)','story':'US-UC04-01 + D-UC04-01 + คำตัดสิน 201 OBS-UC04-01 (2026-11-30: avatar เป็นตัวพิมพ์ใหญ่เสมอ)','run':2,'report_version':'1.0',
 'web':'https://vibecode-office-food.vercel.app v1.3.0 commit 0552c8d (main) — ยืนยันซ้ำ ~16:30 ICT: config.js APP_VERSION 1.3.0, CSP เหมือนเดิมทุกตัวอักษร, ไฟล์ที่ serve ตรงกับ repo',
 'web_version':'v1.3.0','commit':'0552c8d','deployment':'dpl_HeXsVRRh2VuAV1xZLdgxXbRAcKLP','url':'https://vibecode-office-food.vercel.app',
 'test_cases':'UC04_test_cases_v1.2.md (42 TC; UC04-21a คาด J; UC04-36 = limitation)','mock_data':'Design/data/UC04_mock_metadata_v1.1.md (ไม่ต้องแก้) — ใช้เฉพาะผู้ใช้ A, M-15a–e, คืนค่าตรงตัวแล้ว',
 'tested_at':'2026-11-30 16:30–16:31 (Asia/Bangkok)','tester':'203 Independent Tester','evidence_dir':'evidence/uc04-run-2/',
 'notes':['Retest เฉพาะ UC04-21 ด้วยผู้ใช้ A เท่านั้น (ไม่แตะ B เพราะ 204 อาจใช้อยู่)',
  'metadata A ก่อน (16:30:07 ICT): {"mock":true,"full_name":"Mock User A"} → ตั้ง M-15a 16:30:10, b 16:30:21, c 16:30:31, d 16:30:42, e 16:30:53 ICT → คืนค่า 16:31:04 ICT (ค่าที่ API คืน = ก่อน) → SQL jsonb equality = true 16:31:12 ICT',
  'Baseline หลังรอบ (SQL 16:31:12 ICT): menu 12/10/1,781.25 · orders/items 3/6 · users 2 · metadata A/B = M-00 · profiles เดิม · schema md5 เดิม',
  f'ผลรวม UC04 สุดท้าย (Run 1 + Retest, 42 TC): Pass {fp} · Fail {ff} · Blocked {fb} (UC04-36 limitation รอบัญชี Google จริงของ owner) · Bug 0',
  'ไม่มี console error / CSP violation / dialog ระหว่าง retest'],
 'final_tally':{'Pass':fp,'Fail':ff,'Blocked_limitation':fb,'total':len(final),'per_tc':dict(final)},
 'bugs':[],'observations':[{'id':'OBS-UC04-01','severity':'Closed','tc':'UC04-21a','text':'201 ตัดสิน 2026-11-30: avatar ตัวพิมพ์ใหญ่เสมอ ไม่ใช่บั๊ก → TC v1.2 → retest Pass','owner':'—','next':'ปิด'}],
 'images':['UC04-21_a_1280.png','UC04-21_a_360.png','UC04-21_c_1280.png','UC04-21_d_1280.png','UC04-21_e_360.png'],
 'scripts':'scripts/uc04_run2_r21.mjs (ใช้ uc04_common.mjs), build_uc04_r2.py, gen_report.py — รหัสผ่านอ่านจาก tester/.env.test นอก git'}
print(build(meta,rows,TC+'UC04_test_results_run2_v1.0.html',TC+'UC04_test_results_run2_v1.0.json'))
print('FINAL',fp,ff,fb,len(final))
