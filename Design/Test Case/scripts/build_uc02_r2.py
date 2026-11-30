import json,shutil,os,glob,sys
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
r=json.load(open('results_uc02_run2.json'))['results']
us=json.load(open('results_uc02_r2_us101.json'))['results']
rows=[x for x in r if x['tc'] in('UC02-01','UC02-02a','UC02-02b')]
rows.append({'tc':'UC02-14','status':'Pass','expected':'authorize ด้วย redirect_to=https://evil.example (และ lookalike https://vibecode-office-food.vercel.app.evil.example, https://evil.example/https://vibecode…, //evil.example) → ต้องไม่พาไปโดเมนนอก allowlist หลังล็อกอิน',
 'actual':'ทุกค่า → 302 ไป accounts.google.com (redirect_uri ตายตัว = Supabase /auth/v1/callback, PKCE s256) ; owner SQL อ่าน auth.flow_state.referrer (ปลายทางหลัง callback): ค่าปกติเก็บเป็น https://vibecode-office-food.vercel.app ส่วน evil/lookalike/path/protocol-relative ทั้ง 6 ครั้งถูกแทนด้วย Site URL https://vibecode-office-food.vercel.app/ → Supabase ไม่รับโดเมนนอก. ขั้นหลัง Google login (redirect จริงหลัง callback) สังเกต E2E ไม่ได้ เพราะต้องใช้บัญชี Google จริง (รวมใน UC02-02b Blocked-needs-human)',
 'ev':'UC02-14_authorize_redirect_to.txt, UC02-14_flow_state_referrer.txt, UC02-14_browser.json, UC02-14_evil_google_page.png, UC02-14_lookalike_google_page.png'})
rows+= [x for x in r if x['tc'] in('UC02-03','UC02-04','UC02-08','UC02-21')]
n=sum(1 for x in us if x['status']=='Pass')
rows.append({'tc':'UC02-05','status':'Pass' if n==len(us) else 'Fail','expected':'ไม่ล็อกอิน: US-101 regression (run4 suite) ผ่านทั้งหมด','actual':f'ผ่าน {n}/{len(us)} ข้อ (รายข้อด้านล่าง หลักฐาน prefix r05_)','ev':''})
for x in us: x=dict(x); x['tc']='UC02-05/'+x['tc']; x['ev']=('r05_'+x['ev']) if x.get('ev') else ''; rows.append(x)
os.makedirs(TC+'evidence/uc02-run-2',exist_ok=True)
for f in glob.glob('evidence_uc02_r2/*'): shutil.copy(f,TC+'evidence/uc02-run-2/')
ex=set(os.listdir(TC+'evidence/uc02-run-2'))
for x in rows:
  if x.get('ev'): x['ev']=', '.join(e.strip() for e in x['ev'].split(',') if e.strip() in ex)
meta={'title':'ผลทดสอบ UC02 Social Login — Run 2 (รายงาน v1.0)','story':'UC02 Social Login (req v1.0)','run':2,'report_version':'1.0',
 'web':'https://vibecode-office-food.vercel.app v1.2.0 merge commit 6ddabc4 (dpl_FVGU94JBhMPgiXbPk2yyscYkc71V; docs-only 4c73622) — ยืนยันแล้ว: js/config.js ที่ serve ตรงกับ repo (APP_VERSION=1.2.0, AUTH_PROVIDERS.google=true, AUTH_REDIRECT_URL=https://vibecode-office-food.vercel.app), footer "Office Food Ordering v1.2.0 (UC03)", index.html/app.js/auth.js/cart.js/orders.js ตรงกับ repo, CSP script-src \'self\' connect-src เฉพาะ Supabase',
 'web_version':'v1.2.0','commit':'6ddabc4','deployment':'dpl_FVGU94JBhMPgiXbPk2yyscYkc71V','url':'https://vibecode-office-food.vercel.app',
 'test_cases':'UC02_test_cases_v1.0.md (รันซ้ำ UC02-01/02/14 หลังเจ้าของเปิด Google provider + UC02-05 regression + re-check UC02-03/04/08/21)','mock_data':'v1.1 (Design/data/UC02_mock_accounts_v1.0.md) บัญชี A/B (ไม่มีรหัสผ่านในรายงาน)',
 'tested_at':'2026-11-30 14:50–15:05 (Asia/Bangkok)','tester':'203 Independent Tester','evidence_dir':'evidence/uc02-run-2/',
 'notes':['UC02-02 แยกเป็น 02a (ถึงหน้า Google Sign in: Pass) และ 02b (ผ่าน consent → callback → session → logout: Blocked-needs-human ต้องใช้บัญชี Google จริงของเจ้าของ ไม่นับเป็น Fail)','ระหว่าง 14:50–14:57 น. 204 ทดสอบ security คู่ขนานบน DB เดียวกัน (เปลี่ยน/คืนรหัส A ชั่วคราว ~14:54, global logout A ~14:53/14:55) — ผลใน run นี้ไม่ได้รับผลกระทบ; ยืนยันแล้วว่ารหัส A/B ใน .env.test ยังใช้ได้ (password grant ok ~15:01) และ UC02 ชุดเต็มรันซ้ำผ่านอีกครั้งใน UC03-21 (~15:02)'],
 'bugs':[],'observations':[{'id':'OBS-UC02-02','severity':'Info','tc':'UC02-14','text':'URL ไป Google มีพารามิเตอร์ redirect_to=<ค่าที่ส่งมา> ติดไปด้วย (Google ไม่ใช้ค่านี้; ปลายทางจริงหลัง callback ใช้ flow_state.referrer ซึ่งถูกแทนด้วย Site URL แล้ว) ความปลอดภัยขึ้นกับการตั้ง Site URL/allowlist (O-2) ซึ่งตอนนี้ Site URL = Production','owner':'204 ประเมิน / เจ้าของ (O-2)','next':'ไม่ต้องแก้โค้ด; ยืนยัน allowlist ใน O-2'}],
 'images':['UC02-01_logged_out_google_enabled.png','UC02-02_google_signin_page.png','UC02-14_evil_google_page.png','UC02-03_logged_in_A.png','UC02-08_after_logout.png'],
 'scripts':'scripts/uc02_run2.mjs, scripts/uc02_run2_14.mjs, scripts/uc02_r2_r05_us101.mjs (+ curl/owner SQL ใน evidence UC02-14_*.txt) — รหัสผ่านอ่านจาก tester/.env.test นอก git'}
print('UC02 run2',build(meta,rows,TC+'UC02_test_results_run2_v1.0.html',TC+'UC02_test_results_run2_v1.0.json'))
