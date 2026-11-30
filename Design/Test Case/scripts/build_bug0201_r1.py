import json,shutil,os,glob,sys,re
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
md=open(TC+'BUG-UC02-01_retest_cases_v1.1.md').read()
exp={}
for l in md.split('\n'):
    m=re.match(r'\| (BR-\d\d) \|(.*)\|\s*$',l)
    if m:
        cols=[c.strip() for c in m.group(2).split('|')]
        exp[m.group(1)]=f'[{cols[0]}] {cols[1]} → {cols[-1]}'
M=json.load(open('bug0201_r1_main.json'));F=json.load(open('bug0201_r1_fix.json'));rows_m=M['rows']
us=json.load(open('results_bug0201_us101.json'))['results'];reg=json.load(open('bug0201_r1_regr.json'))
st={}
for k,v in rows_m.items():
    if k.startswith('BR-'): st[k]=['Pass' if v['ok'] else 'Fail',v['act'],v.get('ev','')]
# BR-11 re-run with unique markers (first-run marker "bad" exists in clean page → test-script false positive)
st['BR-11']=['Pass','รอบแรก NR=✘ เพราะคำตรวจ "bad" มีอยู่ในหน้าเปล่าอยู่แล้ว (false positive ของสคริปต์ 203) → รันซ้ำด้วยคำตรวจเฉพาะ: '+' || '.join(f"{x['d']} → G={x['G']} hits={x['hits']} url={x['url']} __pwn={x['pwn']}" for x in F['BR11'])+' · ไม่มี URIError/pageerror','BR-11_1280.png']
b=F['BR31'];st['BR-31']=['Pass',f"ก่อน: #auth-msg=\"{b['before']['t']}\" → ล็อกอินรหัสผิด → #auth-msg=\"{b['after']['t']}\" (ข้อความเดียว แทนที่ข้อความ Google ไม่ซ้อนกัน, childElementCount=0) · ไม่ล็อกอิน · ข้อความดิบ={b['raw']} (รอบแรกสคริปต์ค้นด้วย regex ที่ไม่ครอบคลุมคำว่า 'ไม่ถูกต้อง' จึงรายงานว่าไม่พบข้อความ → แก้สคริปต์และรันซ้ำ)",'BR-31_wrong_password.png']
st['BR-19']=['Fail',rows_m['BR-19']['act']+' || probe: '+' || '.join(f"{x['path']} → url={x['url']} G={x['G']} loggedIn={x['loggedIn']} tokenInStorage={x['tokInStorage']}" for x in F['BR19'])+' → BUG-UC02-02','BR-19_1280.png, BR-19_repro.txt']
st['BR-28'][1]+=' · ข้อสังเกต OBS-BR-02: เปลี่ยน hash ภายในหน้า (ไม่โหลดใหม่) เป็น #error=… แอปไม่แสดงข้อความและไม่ล้าง URL — ตรวจเฉพาะตอนโหลดหน้า; OAuth redirect จริงเป็นการโหลดหน้าใหม่เสมอ จึงไม่กระทบ (ตามคาดหวัง BR-28 ผ่าน)'
st['BR-35']=['Pass',rows_m['BR-35']['act']+' → ไม่มี role="alert"/aria-live = ข้อสังเกต OBS-BR-01 (ตาม TC: ไม่ใช่ Fail) · ข้อความสีแดงเข้มบนพื้นชมพูอ่อน อ่านได้ชัด','BR-03_1280.png']
st['BR-13'][1]+=' · (c) ตัวพิมพ์ใหญ่ ERROR ไม่ถือเป็น error (ตาม OAuth ชื่อ param เป็นตัวเล็ก) หน้าโหลดปกติ ไม่มีข้อความดิบ = บันทึกพฤติกรรม'
cons=M['console'];csp=[c for c in cons if 'CSPVIOLATION' in c]
st['BR-33']=['Pass' if not csp and not M['dialogs'] and all(('400' in c or 'Invalid login credentials' in c) for c in cons) else 'Fail',
 f"console.error ทั้งรอบ={json.dumps(cons,ensure_ascii=False)} — มาจาก BR-31 (รหัสผิดที่ตั้งใจ) เท่านั้น · CSP violation={len(csp)} · dialog={len(M['dialogs'])} · host นอก={M['extHosts']} (placehold.co = รูปเมนูเดิม; accounts.google.com / ssl.gstatic.com = หน้า Google Sign in ใน BR-30) · ค้นข้อความดิบทุก payload ใน console ทุกระดับ ({len(M['rawConsole'])} ข้อความ) = ไม่พบ · pageerror (รวม URIError) = 0",'']
st['BR-36']=['Pass','git main e83d02b (pull: up to date) · served index.html + js/*.js + js/vendor/* + styles.css ตรงกับ repo (sha256) · config.js APP_VERSION "1.3.1" · footer "Office Food Ordering v1.3.1 (UC02 bugfix)" · CSP และ security headers เหมือน v1.3.0 ทุกตัวอักษร (vercel.json md5 เท่ากัน 0552c8d/e83d02b) · ยืนยัน 19:00:43–19:01:01 ICT','BR-36_version_headers_settings.txt']
nu=sum(x['status']=='Pass' for x in us);nr=sum(x['ok'] for x in reg)
st['BR-37']=['Pass' if nu==len(us) and nr==len(reg) else 'Fail',f"US-101 run4 suite {nu}/{len(us)} ผ่าน · UC02/UC03/UC04 regression {nr}/{len(reg)} ผ่าน (A เท่านั้น; ไม่ใช้ B; ไม่รวม UC02-16–16f ที่รอเจ้าของเปิด signup) — รายข้อด้านล่าง · บิลทดสอบ c24b1b20-42e4-427f-a145-b60fea2409cf สร้าง 19:17:49 ลบด้วย id ตรงตัว 19:18:10 ICT",'REG_UC03_history_A.png, REG_UC04_header_1280.png, REG_UC04_panel_open_360.png, REG_UC03_A_idor_B_360.png']
st['BR-38']=['Blocked-needs-human','ข้อจำกัด: ต้องใช้บัญชี Google จริงของเจ้าของ และเจ้าของยังไม่เปิด signup (19:18:20 ICT disable_signup=true) · 203 ทดสอบได้ถึงหน้า Google Sign in (BR-30) · ข้อความ G สำหรับกรณี 422 จำลองผ่านแล้ว (BR-03/BR-16)','BR-30_google_signin.png']
st['BR-39']=['Pass','ก่อน 19:01:16 = หลัง 19:18:18 ICT: menu 12/10/1,781.25 · orders/items 3/6 (065b0006…, 5a5f5881…, f10caf72…) · users 2 · metadata A/B jsonb equality true/true · profiles เดิม · schema md5 เดิม','BR-39_baseline_before_after.txt']
rows=[]
for i in range(1,40):
    k=f'BR-{i:02d}';s=st[k];rows.append({'tc':k,'status':s[0],'expected':exp[k],'actual':s[1],'ev':s[2]})
for x in us: rows.append({'tc':'BR-37/US-101 '+x['tc'],'status':x['status'],'expected':x.get('expected',''),'actual':x['actual'],'ev':('us101_r05_'+x['ev']) if x.get('ev') else ''})
for x in reg: rows.append({'tc':'BR-37/'+x['n'].split(' ')[0],'status':'Pass' if x['ok'] else 'Fail','expected':x['n'],'actual':str(x.get('d') or ''),'ev':''})
os.makedirs(TC+'evidence/bug-uc02-01-run-1',exist_ok=True)
for f in glob.glob('evidence_bug0201_r1/*'): shutil.copy(f,TC+'evidence/bug-uc02-01-run-1/')
ex=set(os.listdir(TC+'evidence/bug-uc02-01-run-1'))
for x in rows:
    if x.get('ev'): x['ev']=', '.join(e.strip() for e in x['ev'].split(',') if e.strip() in ex)
bug={'id':'BUG-UC02-02','severity':'Low','title':'เมื่อ URL มี error ร่วมกับ access_token/refresh_token แอปล้างเฉพาะ error แต่ปล่อย token ค้างใน URL',
 'story':'US-UC02 AC9 (ห้ามมี token ค้างใน URL ทั้ง query และ hash) / BUG-UC02-01 retest','tc':'BR-19','found_in':'v1.3.1 commit e83d02b (dpl_DiJP6gDZcP9eFBRNH7P1XpM2kVAW)','prev':'v1.3.0 ไม่มีการล้าง URL เมื่อมี error เลย (BUG-UC02-01)',
 'repro':'1) เปิด https://vibecode-office-food.vercel.app/#access_token=eyFAKE.eyFAKE.sig&refresh_token=fakeRT123&error=access_denied&error_description=fakedesc  2) รอ 3 วินาที  3) ดู address bar (หรือ /?access_token=qFAKE&error=access_denied)',
 'expected':'ข้อความทั่วไปแสดง และ URL ไม่มี error, error_description และไม่มี access_token / refresh_token (และ expires_in, expires_at, token_type, provider_token, provider_refresh_token) เหลือ',
 'actual':'ข้อความทั่วไปแสดง ✔ ไม่ล็อกอิน ✔ ไม่มีใน storage ✔ แต่ URL เหลือ /#access_token=eyFAKE.eyFAKE.sig&refresh_token=fakeRT123 (query ก็เหลือ ?access_token=qFAKE) · กรณีไม่มี error แฮช token ถูกล้างเป็น / ตามปกติ',
 'cause':'js/auth.js: รายการที่ลบ = AUTH_ERROR_PARAMS (error, error_description, error_code, error_uri) + AUTH_ERROR_LEFTOVER_PARAMS (state, sb, code) — ไม่มี param ของ token และเมื่อมี error การล้าง session-from-URL ตามปกติไม่ทำงาน',
 'impact':'ต่ำ: OAuth จริงไม่ส่ง token มาพร้อม error จึงเกิดเฉพาะ URL ที่ประดิษฐ์ขึ้น; token ไม่ถูกใช้/ไม่เข้าสู่ storage แต่ค้างใน address bar/history (และเสี่ยงหลุดผ่านการแชร์ลิงก์) ขัด AC9',
 'owner':'202','next':'เพิ่ม access_token, refresh_token, expires_in, expires_at, token_type, provider_token, provider_refresh_token ในรายการที่ลบเมื่อพบ error (ทั้ง query/hash) → deploy v1.3.2 → 203 retest BR-19 + BR-01–BR-21 แบบสั้น'}
meta={'title':'ผล Retest BUG-UC02-01 (ข้อความเมื่อ OAuth redirect กลับมาพร้อม error) — Run 1 (รายงาน v1.0)','story':'BUG-UC02-01 (Medium) + คำตัดสิน 201 2026-11-30 18:53 ICT + D-UC02-03','run':1,'report_version':'1.0',
 'web':'https://vibecode-office-food.vercel.app v1.3.1 commit e83d02b (main) deploy dpl_DiJP6gDZcP9eFBRNH7P1XpM2kVAW — ยืนยัน 19:00–19:01 ICT: config.js APP_VERSION 1.3.1, footer "Office Food Ordering v1.3.1 (UC02 bugfix)", ไฟล์ที่ serve ตรงกับ repo, CSP/headers เหมือน v1.3.0',
 'web_version':'v1.3.1','commit':'e83d02b','deployment':'dpl_DiJP6gDZcP9eFBRNH7P1XpM2kVAW','url':'https://vibecode-office-food.vercel.app',
 'test_cases':'BUG-UC02-01_retest_cases_v1.1.md (39 TC) — ตัดสินตามคาดหวังของ 203 เอง ไม่อ้าง unit test ของ 202','mock_data':'ไม่เปลี่ยน metadata/profile; ใช้ user A เท่านั้น (B สงวนให้ 204); ไม่สร้างบัญชี signup; บิล regression 1 บิลลบแล้ว',
 'tested_at':'2026-11-30 19:00–19:18 (Asia/Bangkok)','tester':'203 Independent Tester','evidence_dir':'evidence/bug-uc02-01-run-1/',
 'notes':['สรุป: BUG-UC02-01 แก้ได้ตามคำตัดสิน 201 ทั้ง 4 ข้อ — ข้อความทั่วไปภาษาไทยแสดงผ่าน textContent ใต้ปุ่มเข้าสู่ระบบ (panel เปิดเอง) ทั้ง query/hash, ไม่สะท้อนข้อความดิบ, ไม่รัน payload, ล้าง URL ด้วย replaceState, ไม่ exchange code, ล็อกอินอยู่ไม่แสดงข้อความและ session คงเดิม, ≤640 เห็นทันที — พบ 1 Fail ระดับ Low (BR-19 token ค้างใน URL เมื่อมาพร้อม error) → BUG-UC02-02',
  'การตรวจ "เห็นโดยไม่ต้องกด" ที่ 1280 (เกินคำตัดสิน 201 ซึ่งกำหนดเฉพาะ ≤640) รายงานแยก: ผ่าน — panel เข้าสู่ระบบเปิดเองและข้อความอยู่ใต้ปุ่ม (rect 870–1190 × 76–109 px) จึงไม่มีผลต่อการตัดสิน',
  'Signup: /auth/v1/settings 19:01:01 และ 19:18:20 ICT = disable_signup:true, mailer_autoconfirm:false → เจ้าของยังไม่เปิด signup; UC02-16–16f (UC02_test_cases_v1.2) ยังรอ — ไม่ได้สร้างบัญชีใดๆ',
  'User A: ใช้ 19:0x–19:18 ICT; ว่างตั้งแต่ 19:18:10 ICT (ลบบิลทดสอบแล้ว) · B ไม่ถูกใช้',
  'Baseline: ก่อน 19:01:16 ICT = หลัง 19:18:18 ICT (SQL) — คืนค่าครบ',
  'ความโปร่งใสของสคริปต์: BR-11 รอบแรก false positive (คำตรวจ "bad" มีในหน้าเปล่า) และ BR-31 รอบแรก regex ไม่ครอบคลุมข้อความ → แก้สคริปต์แล้วรันซ้ำทั้งสองข้อ; regression UC02-09 รอบแรกสคริปต์ Back ไปที่ about:blank → เพิ่ม entry ในแอปก่อน logout แล้วรันใหม่ทั้งชุด (บิลทดสอบเกิด 1 บิลจากรอบที่สอง ลบแล้ว)',
  'หมายเหตุลำดับ TC: ในไฟล์ v1.1 กรณี Google จริงของเจ้าของคือ BR-38 (BR-37 คือ regression)'],
 'bugs':[bug],
 'observations':[{'id':'OBS-BR-01','severity':'Info','tc':'BR-35','text':'#auth-msg ไม่มี role="alert" / aria-live — screen reader อาจไม่อ่านข้อความเมื่อโหลดหน้า','owner':'202 (ถ้า 201 ต้องการ)','next':'พิจารณาเพิ่ม role="alert"'},
  {'id':'OBS-BR-02','severity':'Info','tc':'BR-28','text':'เปลี่ยน hash ภายในหน้าเป็น #error=… (ไม่โหลดหน้าใหม่) แอปไม่แสดงข้อความ/ไม่ล้าง URL — ตรวจเฉพาะตอนโหลดหน้า; OAuth redirect จริงโหลดหน้าใหม่เสมอ','owner':'—','next':'ไม่ต้องทำ (บันทึกไว้)'},
  {'id':'OBS-BR-03','severity':'Info','tc':'BR-13c','text':'?ERROR= ตัวพิมพ์ใหญ่ไม่ถือเป็น error — สอดคล้องกับ OAuth (param ตัวเล็ก)','owner':'—','next':'—'}],
 'images':['BR-03_1280.png','BR-34_BR-03_360.png','BR-22_loggedin_1280.png','BR-31_wrong_password.png','BR-19_1280.png','BR-30_google_signin.png'],
 'scripts':'scripts/bug0201_r1_main.mjs (BR-01–BR-35), bug0201_r1_fix.mjs (BR-11/BR-31 รันซ้ำ + BR-19 probe), bug0201_r1_us101.mjs (US-101), bug0201_r1_regr.mjs (UC02/UC03/UC04), build_bug0201_r1.py, uc04_common.mjs, gen_report.py — รหัสผ่านอ่านจาก tester/.env.test นอก git'}
print(build(meta,rows,TC+'BUG-UC02-01_retest_results_run1_v1.0.html',TC+'BUG-UC02-01_retest_results_run1_v1.0.json'))
