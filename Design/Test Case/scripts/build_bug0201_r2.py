import json,shutil,os,glob,sys,re
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
md=open(TC+'BUG-UC02-01_retest_cases_v1.2.md').read()
exp={}
for l in md.split('\n'):
    m=re.match(r'\| (BR-\d\d[bcd]?) \|(.*)\|\s*$',l)
    if m:
        cols=[c.strip() for c in m.group(2).split('|')];exp[m.group(1)]=f'[{cols[0]}] {cols[1]} → {cols[-1]}'
M=json.load(open('bug0201_r2_main.json'));R=M['rows']
us=json.load(open('results_bug0201_r2_us101.json'))['results'];reg=json.load(open('bug0201_r2_regr.json'))
st={k:['Pass' if v['ok'] else 'Fail',v['act'],v.get('ev','')] for k,v in R.items() if k.startswith('BR-')}
st['BR-19'][1]+=' · variant (c) query ครบ 7 ชื่อ, (d) hash ครบ 7 ชื่อ, (e) query+hash ครบทั้งคู่ → URL = / ทุกกรณี (BUG-UC02-02 แก้แล้ว)'
st['BR-19b'][1]+=' → error/state/sb/token ในรายการถูกล้างครบ = Pass · param ที่ไม่อยู่ในรายการเหลือ (foo, custom, id_token, sb_token) = **Info ผูก BL-UC02-HASH** ตามการถอนคำตัดสิน 201 19:25 ICT (ไม่ใช่ Fail ไม่เปิดบั๊ก)'
st['BR-19c']=['Fail',R['BR-19c']['act']+' → แอปไม่ตรวจ error เลยเมื่อ hash ขึ้นต้นด้วย route (hashLooksLikeQuery คืน false) → ไม่แสดงข้อความ และ error/access_token (อยู่ในรายการ) ค้างใน URL = Fail ตามคาดหวัง TC v1.2 (Low; ดู BUG-UC02-03) · route ถูกคง (บันทึกพฤติกรรม)','BR-19c_repro.txt, BR-19b_19c_leftover_info.json']
st['BR-28'][1]+=' · OBS-BR-02 เดิม (เปลี่ยน hash ในหน้าไม่ถูกตรวจ)'
st['BR-35']=['Pass',R['BR-35']['act']+' → OBS-BR-01 เดิม (ไม่มี role=alert/aria-live; ตาม TC ไม่ใช่ Fail)','BR-03_1280.png']
cons=M['console'];csp=[c for c in cons if 'CSPVIOLATION' in c]
st['BR-33']=['Pass' if not csp and not M['dialogs'] and all(('400' in c or 'Invalid login credentials' in c) for c in cons) else 'Fail',f"console.error={json.dumps(cons,ensure_ascii=False)} (จาก BR-31 รหัสผิดที่ตั้งใจเท่านั้น) · CSP violation={len(csp)} · dialog={len(M['dialogs'])} · host นอก={M['extHosts']} · ข้อความดิบใน console = 0",'']
st['BR-36']=['Pass','main dca3b00 (+765ae2f เอกสาร 203) · served ไฟล์ทั้งหมดตรง repo · APP_VERSION "1.3.2" · footer "'+M['footer']+'" · CSP/security headers เหมือน v1.3.1 ทุกตัวอักษร · โค้ดเปลี่ยนเฉพาะ js/auth.js (+7 ชื่อ token) และ config.js','BR-36_version_headers_settings.txt']
nu=sum(x['status']=='Pass' for x in us);nr=sum(x['ok'] for x in reg)
st['BR-37']=['Pass' if nu==len(us) and nr==len(reg) else 'Fail',f'regression แบบสั้น (อ่านอย่างเดียว): US-101 {nu}/{len(us)} · UC02 login/logout A + UC04 header 1280/360/640 + UC03 ประวัติ/รายละเอียด/IDOR/REST {nr}/{len(reg)} — ไม่สร้างบิล ไม่ใช้ B','REG_UC03_history_A.png, REG_UC04_header_1280.png, REG_UC04_panel_open_360.png, REG_UC03_A_idor_B_360.png']
st['BR-38']=['Blocked-needs-human','ข้อจำกัด: Google จริงของเจ้าของ + signup ยังปิด (19:36:35 ICT disable_signup=true) · ทดสอบถึงหน้า Google Sign in แล้ว (BR-30)','BR-30_google_signin.png']
st['BR-39']=['Pass','หลังรอบ 19:36:32 ICT (SQL): menu 12/10/1,781.25 · orders/items 3/6 (3 id เดิม) · users 2 · metadata A/B jsonb equality true/true · profiles เดิม · schema md5 เดิม — รอบนี้ไม่มีการเขียน','BR-39_baseline_after.txt']
order=[f'BR-{i:02d}' for i in range(1,19)]+['BR-19','BR-19b','BR-19c','BR-19d']+[f'BR-{i:02d}' for i in range(20,40)]
rows=[{'tc':k,'status':st[k][0],'expected':exp[k],'actual':st[k][1],'ev':st[k][2]} for k in order]
for x in us: rows.append({'tc':'BR-37/US-101 '+x['tc'],'status':x['status'],'expected':x.get('expected',''),'actual':x['actual'],'ev':('us101_r05_'+x['ev']) if x.get('ev') else ''})
for x in reg: rows.append({'tc':'BR-37/'+x['n'].split(' ')[0],'status':'Pass' if x['ok'] else 'Fail','expected':x['n'],'actual':str(x.get('d') or ''),'ev':''})
D=TC+'evidence/bug-uc02-01-run-2';os.makedirs(D,exist_ok=True)
for f in glob.glob('evidence_bug0201_r2/*'): shutil.copy(f,D)
ex=set(os.listdir(D))
for x in rows:
    if x.get('ev'): x['ev']=', '.join(e.strip() for e in x['ev'].split(',') if e.strip() in ex)
bug={'id':'BUG-UC02-03','severity':'Low','title':'hash ที่ขึ้นต้นด้วย route ของแอปแล้วตามด้วย error (#history&error=…) ไม่ถูกตรวจ: ไม่แสดงข้อความ และ error/token ค้างใน URL',
 'story':'BUG-UC02-01 / US-UC02 AC9','tc':'BR-19c (TC v1.2)','found_in':'v1.3.2 commit dca3b00 (dpl_ALkascyhNJan42WMbamD4M6w48oJ)','prev':'พฤติกรรมเดียวกันใน v1.3.1 (ยังไม่มี TC นี้ใน Run 1)',
 'repro':'1) เปิด https://vibecode-office-food.vercel.app/#history&error=access_denied  2) หรือ /#order/065b0006-ba7a-4f86-a44f-77243d8a7675&error=access_denied&access_token=x  3) รอ 3 วินาที ดูหน้าและ address bar',
 'expected':'แสดงข้อความทั่วไป "เข้าสู่ระบบด้วย Google ไม่สำเร็จ กรุณาลองใหม่"; error params และ token 7 ชื่อถูกล้าง; route (#history / #order/…) คงไว้ถ้าทำได้',
 'actual':'ไม่แสดงข้อความ; URL คง /#history&error=access_denied และ /#order/…&error=access_denied&access_token=x (ไม่ล็อกอิน, token ไม่เข้า storage)',
 'cause':'js/auth.js hashLooksLikeQuery() คืน false ทันทีเมื่อ hash ขึ้นต้นด้วย history / order/ / summary / menu จึงข้ามทั้งการตรวจ error และการล้าง',
 'impact':'ต่ำ: แอปส่ง redirect_to = origin เท่านั้น (BR-30) จึง OAuth จริงไม่สร้างรูปแบบนี้ — เกิดจากลิงก์ที่ประดิษฐ์/แชร์เท่านั้น; ไม่มี XSS/ไม่ล็อกอินด้วย token ปลอม',
 'owner':'202','next':'201 เลือก: (ก) แก้ — แยก route ส่วนหน้า `&` ออกแล้วตรวจ/ล้างส่วนที่เหลือ หรือ (ข) รวมเข้า backlog BL-UC02-HASH (ล้างทั้ง hash เหลือ route) แล้ว 203 ปรับ TC เป็น Info · ถ้าแก้ → deploy แล้ว 203 retest BR-19/19b/19c/19d + BR-15–BR-21'}
meta={'title':'ผล Retest BUG-UC02-01 / BUG-UC02-02 — Run 2 บน v1.3.2 (รายงาน v1.0)','story':'BUG-UC02-01 (Medium) + BUG-UC02-02 (Low) · คำตัดสิน 201 18:53, 19:24 และการถอน 19:25 ICT','run':2,'report_version':'1.0',
 'web':'https://vibecode-office-food.vercel.app v1.3.2 commit dca3b00 deploy dpl_ALkascyhNJan42WMbamD4M6w48oJ — ยืนยัน 19:25 ICT: APP_VERSION 1.3.2, footer "Office Food Ordering v1.3.2 (UC02 bugfix)", ไฟล์ที่ serve ตรง repo, CSP/headers ไม่เปลี่ยน',
 'web_version':'v1.3.2','commit':'dca3b00','deployment':'dpl_ALkascyhNJan42WMbamD4M6w48oJ','url':'https://vibecode-office-food.vercel.app',
 'test_cases':'BUG-UC02-01_retest_cases_v1.2.md (42 TC: BR-01–BR-39 + BR-19b/19c/19d) — คาดหวังของ 203 เอง','mock_data':'ไม่มีการเขียน DB; ใช้ A เท่านั้น; ไม่สร้างบัญชี signup',
 'tested_at':'2026-11-30 19:25–19:36 (Asia/Bangkok)','tester':'203 Independent Tester','evidence_dir':'evidence/bug-uc02-01-run-2/',
 'notes':['BUG-UC02-02 แก้แล้ว: BR-19 ผ่านทุก variant (2 URL ของ 202 + ครบ 7 ชื่อใน query, ใน hash และทั้งสองพร้อมกัน → URL = /)',
  'BR-01–BR-21 ผ่านทั้งหมด (ไม่มี regression จาก v1.3.1); BR-22–BR-35 รันซ้ำผ่านทั้งหมด',
  'BR-19b: Info ผูก backlog BL-UC02-HASH — param ที่ไม่อยู่ในรายการเหลือใน hash: #foo=bar, #custom=1, #id_token=fakeID&sb_token=fakeSB (ตามการถอนคำตัดสิน 201 19:25 ICT ไม่ใช่ Fail)',
  'BR-19d: query เก็บ foo=1 / utm_source=line ไว้และล้าง error+token ถูกต้อง',
  'BR-19c Fail (Low) → BUG-UC02-03: route+error ใน hash ไม่ถูกตรวจ — เสนอให้ 201 ตัดสินว่าจะแก้หรือรวมเข้า BL-UC02-HASH',
  'User A ว่างตั้งแต่ 19:33:37 ICT · B ไม่ถูกใช้ · Signup ยังปิด (19:36:35 ICT disable_signup=true, mailer_autoconfirm=false)',
  'Baseline ตรวจด้วย SQL 19:36:32 ICT ตรงทุกค่า; รอบนี้ไม่มีการเขียน'],
 'bugs':[bug],
 'observations':[{'id':'INFO-BL-UC02-HASH','severity':'Info (backlog)','tc':'BR-19b','text':'hash มี param ที่ไม่อยู่ในรายการ + error → param นั้นเหลือหลังล้าง: #foo=bar, #custom=1, #id_token=fakeID&sb_token=fakeSB','owner':'backlog BL-UC02-HASH','next':'แก้เมื่อทำ hardening ล้างทั้ง hash'},
  {'id':'OBS-BR-01','severity':'Info','tc':'BR-35','text':'#auth-msg ไม่มี role=alert/aria-live (เดิม)','owner':'202 ถ้า 201 ต้องการ','next':'—'},
  {'id':'OBS-BR-02','severity':'Info','tc':'BR-28','text':'เปลี่ยน hash ในหน้าเป็น #error=… ไม่ถูกตรวจ (เดิม)','owner':'—','next':'—'}],
 'images':['BR-19_1280.png','BR-19b_1280.png','BR-03_1280.png','BR-34_BR-03_360.png','BR-22_loggedin_1280.png'],
 'scripts':'scripts/bug0201_r2_main.mjs, bug0201_r2_us101.mjs, bug0201_r2_regr.mjs, build_bug0201_r2.py (+ uc04_common.mjs, gen_report.py เดิม) — รหัสผ่านอ่านจาก tester/.env.test นอก git'}
print(build(meta,rows,TC+'BUG-UC02-01_retest_results_run2_v1.0.html',TC+'BUG-UC02-01_retest_results_run2_v1.0.json'))
