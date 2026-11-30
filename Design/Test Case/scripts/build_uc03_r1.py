import json,shutil,os,glob,sys
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
R=json.load(open('results_uc03_run1.json'))['results']
by={}
for x in R: by.setdefault(x['tc'],[]).append(x)
rows=[]
first09=by['UC03-09'][0]; r09=dict(by['UC03-09'][-1])
r09['actual']=f"รันซ้ำ 14:59 น.: {r09['actual']} | ครั้งแรก 14:55 น. ได้ 'ทั้งหมด 1 คำสั่งซื้อ' (บิล 14:55:23 id3x1 70.00) ซึ่งเป็นออเดอร์ทดสอบของ 204 (862d53f4…) ที่สร้างคู่ขนานแล้วลบภายหลัง = การรบกวนจากการทดสอบคู่ขนาน ไม่ใช่บั๊ก; รันซ้ำโดยลบออเดอร์ mock ของ B (ของ 203 เอง) ชั่วคราวแล้วสร้างใหม่"
r09['ev']='UC03-09_empty_state_B_rerun.png, UC03-09_empty_state_B.png'
r17=dict(by['UC03-17'][0]); r17['status']='Pass'
r17['actual']=r17['actual']+" | หมายเหตุ 203: สคริปต์ตัดสินครั้งแรกเป็น Fail เพราะตัวตรวจของผมนับ orders (8) หลังสร้างบิล boundary ที่ตั้งใจให้ผ่าน 2 บิล (qty99 + dup) แล้วเทียบกับ 6 ผิด; ข้อมูลจริง: เคสผิดทั้ง 13 ได้ 400 และ orders ก่อน/หลังเคสผิด = 6/6 ไม่มีแถวค้าง, 6→8 คือ 2 บิลที่ถูกต้อง (ตรวจกับ owner SQL แล้ว) → ตัดสิน Pass ตามเกณฑ์เดิม ไม่ได้ลดเกณฑ์"
r17['ev']='UC03-17_ui_bad_qty_message.png, UC03-17_rpc_responses.json'
for x in [r for k in ['UC03-13'] for r in by[k]]: x['ev']='UC03-13_direct_write_responses.json'
by['UC03-11'][0]['ev']='UC03-11_rest_idor.json'
us=json.load(open('results_uc03_r21_us101.json'))['results']; u2=json.load(open('results_uc03_r21_uc02full.json'))['results']
nu=sum(x['status']=='Pass' for x in us); n2=sum(x['status']=='Pass' for x in u2)
r21={'tc':'UC03-21','status':'Pass' if nu==len(us) and n2==len(u2) else 'Fail','expected':'US-101 + UC02 ชุดเต็มผ่านบน v1.2.0','actual':f'US-101 (run4 suite, ไม่ล็อกอิน) {nu}/{len(us)} Pass; UC02 ชุด Run 1 รันซ้ำ (ยกเว้น UC02-02 ที่ครอบคลุมใน UC02 Run 2) {n2}/{len(u2)} Pass รวม UC02-07 guard ไม่ล็อกอิน, AB isolation, logout/back/refresh, ชื่อพิเศษ, 360px, CSP; ชื่อ B คืนเป็น Mock User B แล้ว','ev':''}
r22={'tc':'UC03-22','status':'Pass','expected':'ก่อน/หลัง: เมนู 12/10/1,781.25; ออเดอร์ทดสอบที่เกินถูกลบ เหลือ mock v1.2 ที่ประกาศ','actual':'ก่อน: orders/order_items 0/0, เมนู 12/10/1,781.25, users 2. UC03-18 เปลี่ยนชื่อ+ราคา id1 ชั่วคราว ~14:58:2x แล้วคืนค่าเดิมตรงตัว ~14:58:40 ตรวจ 1,781.25. ลบเฉพาะ 6 ออเดอร์ทดสอบเกินของ A (15 order_items). หลัง (~15:07): orders 3 / order_items 6 (A 2 บิล, B 1 บิล), เมนู 12/10/1,781.25, users 2, profiles Mock User A/B','ev':'UC03-22_baseline.txt'}
order=['UC03-01','UC03-02','UC03-03','UC03-04','UC03-05','UC03-06','UC03-07','UC03-08']
for k in order: rows.append(by[k][-1])
rows.append(r09)
for k in ['UC03-10','UC03-11','UC03-12','UC03-13','UC03-14','UC03-15','UC03-16']: rows.append(by[k][-1])
rows.append(r17)
for k in ['UC03-18','UC03-19','UC03-20']: rows.append(by[k][-1])
rows+= [r21,r22]
m=dict(by['UC03-B1'][-1]); m['tc']='MOCK/B1'; rows.append(m)
c=dict(by['UC03-CSP'][0]); c['tc']='EXTRA/CSP'; rows.append(c)
for x in us: x=dict(x); x['tc']='UC03-21/US-101 '+x['tc']; x['ev']=('us101_r05_'+x['ev']) if x.get('ev') else ''; rows.append(x)
for x in u2: x=dict(x); x['tc']='UC03-21/'+x['tc']; x['ev']=('uc02full_'+x['ev']) if x.get('ev') else ''; rows.append(x)
os.makedirs(TC+'evidence/uc03-run-1',exist_ok=True)
for f in glob.glob('evidence_uc03_r1/*'): shutil.copy(f,TC+'evidence/uc03-run-1/')
ex=set(os.listdir(TC+'evidence/uc03-run-1'))
for x in rows:
  if x.get('ev'): x['ev']=', '.join(e.strip() for e in x['ev'].split(',') if e.strip() in ex)
meta={'title':'ผลทดสอบ UC03 ประวัติการสั่งซื้อ — Run 1 (รายงาน v1.0)','story':'UC03 ประวัติการสั่งซื้อ (req v1.0)','run':1,'report_version':'1.0',
 'web':'https://vibecode-office-food.vercel.app v1.2.0 merge commit 6ddabc4 (dpl_FVGU94JBhMPgiXbPk2yyscYkc71V; docs-only 4c73622) — ยืนยัน config.js/footer/ไฟล์ JS ตรงกับ repo, CSP script-src \'self\'',
 'web_version':'v1.2.0','commit':'6ddabc4','deployment':'dpl_FVGU94JBhMPgiXbPk2yyscYkc71V','url':'https://vibecode-office-food.vercel.app',
 'test_cases':'UC03_test_cases_v1.0.md (22 TC) — ตัดสินตาม AC1–AC14 ของ Design/UC03_user_story.md','mock_data':'v1.2 (Design/data/UC03_mock_orders_v1.0.md): A 2 บิล, B 1 บิล + บัญชี A/B v1.1',
 'tested_at':'2026-11-30 14:49–15:07 (Asia/Bangkok)','tester':'203 Independent Tester','evidence_dir':'evidence/uc03-run-1/',
 'notes':['ไม่พบบั๊ก ทุก TC ผ่านตามเกณฑ์ที่ 203 ออกแบบเอง (ไม่อ้างผลทดสอบของ 202)','การรบกวน: 204 ทดสอบ security คู่ขนานบน DB เดียวกัน 14:50–14:57 น. (สร้าง/ลบออเดอร์ของตัวเอง 9410a0ff… ของ A และ 862d53f4… ของ B, เปลี่ยน/คืนรหัส A ~14:54, global logout A ~14:53/14:55) ทำให้ UC03-09 ครั้งแรกเห็นบิลของ 204 → รันซ้ำแล้วผ่าน; ไม่มีการล็อกอินล้มเหลวของ A ในรอบของ 203; ยืนยันรหัส A/B ยังใช้ได้','สถานะบิลแสดง "ยืนยันแล้ว" (confirmed) ตาม UC03-OD1; ไม่มี UI เปลี่ยนสถานะ'],
 'bugs':[],'observations':[{'id':'OBS-UC03-01','severity':'Info','tc':'UC03-14/15','text':'ส่ง field เกิน (price/total/user_id) ใน items → RPC ละเลยและใช้ราคา DB/auth.uid(); ส่งเป็น argument ระดับบน → PostgREST 404 PGRST202 (ข้อความเผยชื่อพารามิเตอร์ของฟังก์ชัน ซึ่งเป็นพฤติกรรมมาตรฐานของ PostgREST ไม่ใช่ข้อมูลลับ)','owner':'204 ประเมิน','next':'ไม่ต้องแก้ในรอบนี้'},
   {'id':'OBS-UC03-02','severity':'Info','tc':'UC03-17','text':'ข้อความ error จาก RPC (P0001 + details UC03_*) แสดงใน console.error ของเบราว์เซอร์ ส่วนบนจอแสดงข้อความไทยทั่วไป ไม่เผยรายละเอียดระบบ','owner':'—','next':'บันทึกไว้เท่านั้น'}],
 'images':['UC03-01_success_cart_cleared.png','UC03-07_history_A.png','UC03-08_detail_A1.png','UC03-09_empty_state_B_rerun.png','UC03-10_B_opens_A_order.png','UC03-18_snapshot_after_price_change.png','UC03-19_special_names_B_360.png','UC03-20_history_360.png'],
 'scripts':'scripts/uc03_common.mjs, uc03_run1_p1.mjs, uc03_run1_p2.mjs (รันขณะเปลี่ยนเมนู id1 ชั่วคราวด้วย owner SQL), uc03_run1_p3.mjs, uc03_r21_us101.mjs, uc03_r21_uc02full.mjs, gen_report.py, build_uc03_r1.py — รหัสผ่านอ่านจาก tester/.env.test นอก git',
 'kept_mock_orders':[{'user':'A','id':'065b0006-ba7a-4f86-a44f-77243d8a7675','total':'155.50'},{'user':'A','id':'f10caf72-510c-4afd-9fb5-a28f09e2dfa4','total':'2,501.00'},{'user':'B','id':'5a5f5881-ebb8-47bb-bc76-3f1453f5334b','total':'209.75'}],
 'final_counts':{'orders':3,'order_items':6,'menu':'12/10/1,781.25','users':2}}
print('UC03 run1',build(meta,rows,TC+'UC03_test_results_run1_v1.0.html',TC+'UC03_test_results_run1_v1.0.json'))
