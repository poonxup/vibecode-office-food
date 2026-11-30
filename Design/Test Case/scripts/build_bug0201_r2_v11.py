# BUG-UC02-01 Run 2 report v1.1 — RECLASSIFICATION ONLY (no retest, no DB access): BR-19c Fail → Info per 201 ruling 19:38 ICT / TC v1.3
import json,re,sys
sys.path.insert(0,'.');from gen_report import build
TC='/workspace/vibecode/Design/Test Case/'
src=json.load(open(TC+'BUG-UC02-01_retest_results_run2_v1.0.json'))
md=open(TC+'BUG-UC02-01_retest_cases_v1.3.md').read()
e19c=[l for l in md.split('\n') if l.startswith('| BR-19c |')][0];cols=[c.strip() for c in e19c.strip('|').split('|')]
rows=[]
for r in src['results']:
    r=dict(r)
    if r['tc']=='BR-19c':
        r['status']='Pass'
        r['expected']=f'[{cols[1]}] {cols[2]} → {cols[-1]}'
        r['actual']=('[จัดประเภทใหม่ v1.1: Fail → Info ผูก BL-UC02-HASH ตามคำตัดสิน 201 19:38 ICT / TC v1.3; ผลการทดสอบเดิมไม่เปลี่ยน] '
                     +r['actual'].replace(' = Fail ตามคาดหวัง TC v1.2 (Low; ดู BUG-UC02-03)',' (Info)')
                     +' · เงื่อนไข Fail ด้านความปลอดภัยที่ยังคงไว้ใน TC v1.3 ไม่เกิด: ไม่ล็อกอินด้วย token ปลอม, token ไม่เข้า storage, ไม่มีข้อความดิบ/XSS, (c) เปิด #history ได้ปกติ')
    rows.append(r)
meta={k:v for k,v in src.items() if k not in ('summary','results')}
meta['title']='ผล Retest BUG-UC02-01 / BUG-UC02-02 — Run 2 บน v1.3.2 (รายงาน v1.1 — จัดประเภทใหม่)'
meta['report_version']='1.1'
meta['story']+=' · คำตัดสิน 201 19:38 ICT (ทาง (ข))'
meta['test_cases']='BUG-UC02-01_retest_cases_v1.3.md (42 TC; BR-19c = Info ผูก BL-UC02-HASH) — ผลทดสอบมาจาก Run 2 ภายใต้ TC v1.2 โดยไม่ทดสอบซ้ำ'
meta['notes']=['**รายงาน v1.1 นี้เป็นการจัดประเภทใหม่เท่านั้น** — ไม่ทดสอบซ้ำ ไม่เข้าถึง DB หลักฐานชุดเดิม (evidence/bug-uc02-01-run-2/) · รายงาน v1.0 คงไว้ไม่แก้',
 'เหตุที่ผลรวมเปลี่ยน: v1.0 = 40 Pass / 1 Fail (BR-19c) / 1 Blocked ตามคาดหวัง TC v1.2 → 201 ตัดสิน 19:38 ICT เลือกทาง (ข): BR-19c เป็น Info ใน backlog BL-UC02-HASH เพราะ OAuth จริง redirect กลับ origin เสมอ และไม่มีการล็อกอิน/เก็บ storage → TC v1.3 เปลี่ยนคาดหวัง BR-19c → ผลเดิมผ่านตามคาดหวังใหม่ (นับ Pass พร้อมรายการ Info) → **41 Pass / 0 Fail / 1 Blocked (BR-38)**',
 '**BUG-UC02-02: Verified / Closed** — BR-19 ผ่านทุก variant บน v1.3.2 (2 URL ของ 202 + ครบ 7 ชื่อ token ใน query, hash และทั้งสอง → URL = /)',
 '**BUG-UC02-01: Verified** — BR-01–BR-35 ผ่านบน v1.3.2 (BR-38 Google จริงยังเป็นข้อจำกัดรอเจ้าของ)',
 'ร่าง BUG-UC02-03 **ไม่เปิด** ตามคำตัดสิน 201 19:38 ICT — พฤติกรรมย้ายไปเป็น Info ของ BL-UC02-HASH']+[n for n in src['notes'] if not n.startswith('BR-19c Fail')]
meta['bugs']=[]
meta['closed_bugs']=[{'id':'BUG-UC02-02','status':'Verified/Closed','by':'BR-19 Run 2 v1.3.2 dca3b00'},{'id':'BUG-UC02-01','status':'Verified','by':'BR-01–BR-35 Run 2 (BR-38 limitation)'}]
meta['not_raised']=[{'id':'BUG-UC02-03 (draft)','reason':'201 ruling 19:38 ICT option (b) → Info in BL-UC02-HASH'}]
meta['observations']=[{'id':'INFO-BL-UC02-HASH-1','severity':'Info (backlog)','tc':'BR-19b','text':'hash มี param ที่ไม่อยู่ในรายการ + error → เหลือหลังล้าง: #foo=bar, #custom=1, #id_token=fakeID&sb_token=fakeSB','owner':'backlog BL-UC02-HASH','next':'hardening ล้างทั้ง hash เหลือ route'},
 {'id':'INFO-BL-UC02-HASH-2','severity':'Info (backlog)','tc':'BR-19c','text':'hash ขึ้นต้นด้วย route + error (#history&error=…, #order/…&error=…&access_token=x) ไม่ถูกตรวจ: ไม่แสดงข้อความ, error/token ค้างใน URL (ไม่ล็อกอิน, ไม่เข้า storage) — สาเหตุ hashLooksLikeQuery() ข้าม hash ที่ขึ้นต้นด้วย route','owner':'backlog BL-UC02-HASH','next':'แก้พร้อม hardening ล้างทั้ง hash'}]+[o for o in src['observations'] if o['id'].startswith('OBS-')]
meta['images']=[i for i in src.get('images',[])]
meta['scripts']=src['scripts']+' · v1.1 สร้างด้วย build_bug0201_r2_v11.py (อ่าน JSON v1.0 + TC v1.3 เท่านั้น)'
print(build(meta,rows,TC+'BUG-UC02-01_retest_results_run2_v1.1.html',TC+'BUG-UC02-01_retest_results_run2_v1.1.json'))
