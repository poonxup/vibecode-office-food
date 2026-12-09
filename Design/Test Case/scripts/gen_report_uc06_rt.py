# 203 report generator (UC06): like gen_report.py + Info/N/A/Limitation counts, per-AC table, window log, baseline before/after
import json,html
def esc(s): return html.escape(str(s))
ORDER=['Pass','Fail','Blocked','Info','N/A','Limitation']
def norm(s): return 'Blocked' if s.startswith('Blocked') else s
def build(meta,rows,out_html,out_json):
    cnt={k:0 for k in ORDER}; per={}
    for r in rows:
        if '/' in r['tc']: continue
        k=norm(r['status']); cnt[k]=cnt.get(k,0)+1; a=r.get('ac','?'); per.setdefault(a,{x:0 for x in ORDER}); per[a][k]=per[a].get(k,0)+1
    meta=dict(meta); meta['summary']=cnt; meta['summary_per_ac']=per; meta['results']=rows
    json.dump(meta,open(out_json,'w'),ensure_ascii=False,indent=1)
    evdir=meta['evidence_dir']
    def evl(ev):
        if not ev: return ''
        return ', '.join(f'<a href="{esc(evdir+e.strip())}">{esc(e.strip())}</a>' for e in ev.split(',') if e.strip())
    h=[f'<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(meta["title"])}</title><link rel="stylesheet" href="report.css"></head><body><main>',f'<h1>{esc(meta["title"])}</h1>','<table class="env">']
    for k,lab in [('web','เว็บ'),('db','ฐานข้อมูล'),('test_cases','Test cases'),('mock_data','Mock data'),('tested_at','วันที่'),('tester','ผู้ทดสอบ')]: h.append(f'<tr><th>{lab}</th><td>{esc(meta[k])}</td></tr>')
    h.append('</table>')
    if meta.get('versions'):
        h.append('<h2>ยืนยันเวอร์ชัน (V-1…V-7)</h2><table><tr><th>#</th><th>ตรวจ</th><th>ผล</th><th>หลักฐาน</th></tr>')
        for v in meta['versions']: h.append(f'<tr><td>{esc(v[0])}</td><td>{esc(v[1])}</td><td>{esc(v[2])}</td><td>{esc(v[3])}</td></tr>')
        h.append('</table>')
    total=sum(cnt.values())
    h.append(f'<h2>สรุป</h2><p><b>Pass {cnt["Pass"]}</b> · Fail {cnt["Fail"]} · Blocked {cnt["Blocked"]} · Info {cnt["Info"]} · N/A {cnt["N/A"]} · Limitation {cnt["Limitation"]} — รวม {total} TC ที่รันในรอบ retest นี้ (นับเฉพาะ TC หลัก; ข้อย่อยแสดงเป็น TC/ข้อย่อย) · Bug ใหม่: 0 · Bug ที่ติดตามสถานะ: {len(meta.get("bugs",[]))} · ข้อสังเกต: {len(meta.get("observations",[]))}</p>')
    h.append('<table><tr><th>กลุ่ม</th>'+''.join(f'<th>{k}</th>' for k in ORDER)+'</tr>')
    for a in sorted(per,key=lambda x:str(x)): h.append(f'<tr><td>{esc(a)}</td>'+''.join(f'<td>{per[a].get(k,0)}</td>' for k in ORDER)+'</tr>')
    h.append('</table>')
    if meta.get('regression_sets'):
        h.append('<h2>ชุด Regression</h2><table><tr><th>ชุด</th><th>ผล</th><th>TC</th></tr>')
        for g in meta['regression_sets']: h.append(f'<tr><td>{esc(g["id"])} {esc(g["scope"])}</td><td>{esc(g["result"])}</td><td>{esc(g["tc"])}</td></tr>')
        h.append('</table>')
    for p in meta.get('notes',[]): h.append(f'<p>{esc(p)}</p>')
    if meta.get('window'):
        w=meta['window'];h.append('<h2>หน้าต่างปิดตัวเลือก (ICT)</h2><table><tr><th>ขั้น</th><th>เวลา ICT / หลัง T0</th><th>รายละเอียด</th></tr>')
        for s in w['steps']: h.append(f'<tr><td>{esc(s["step"])}</td><td>{esc(s.get("at_ict",""))}{esc(" +%ss"%s["done_after_s"] if "done_after_s" in s else "")}</td><td>{esc(s.get("sql",""))} {esc("affected="+str(s["affected"]) if "affected" in s else "")} {esc(s.get("note",""))}</td></tr>')
        h.append(f'</table><p>ระยะเวลา: {esc(json.dumps(w["durations"],ensure_ascii=False))} · aborted={esc(w["aborted"])} · Blocked จากหน้าต่าง={esc(w["blocked_tcs"])}</p>')
    if meta.get('baseline'):
        h.append('<h2>Baseline ก่อน / หลัง</h2><table><tr><th>รายการ</th><th>ก่อนรอบ</th><th>หลัง cleanup</th></tr>')
        for k,b,a in meta['baseline']: h.append(f'<tr><td>{esc(k)}</td><td>{esc(b)}</td><td>{esc(a)}</td></tr>')
        h.append('</table>')
    if meta.get('bugs'):
        h.append('<h2>Bug</h2><table><tr><th>ID</th><th>Severity</th><th>รายละเอียด</th></tr>')
        for b in meta['bugs']:
            body='<br>'.join(f'<b>{esc(k)}</b>: {esc(v)}' for k,v in b.items() if k not in ('id','severity'))
            h.append(f'<tr><td>{esc(b["id"])}</td><td>{esc(b["severity"])}</td><td>{body}</td></tr>')
        h.append('</table>')
    if meta.get('observations'):
        h.append('<h2>ข้อสังเกต</h2><table><tr><th>ID</th><th>ระดับ</th><th>TC</th><th>รายละเอียด</th><th>ผู้รับผิดชอบ / ขั้นต่อไป</th></tr>')
        for o in meta['observations']: h.append(f'<tr><td>{esc(o["id"])}</td><td>{esc(o["severity"])}</td><td>{esc(o["tc"])}</td><td>{esc(o["text"])}</td><td>{esc(o["owner"])} — {esc(o["next"])}</td></tr>')
        h.append('</table>')
    h.append('<h2>ผลรายข้อ</h2><table><tr><th>TC</th><th>กลุ่ม</th><th>ผล</th><th>ที่คาดหวัง</th><th>ที่ได้จริง</th><th>หลักฐาน</th><th>เวลา ICT</th></tr>')
    for r in rows:
        c=norm(r['status']).replace('/','')
        h.append(f'<tr><td>{esc(r["tc"])}</td><td>{esc(r.get("ac",""))}</td><td class="{c}">{esc(r["status"])}</td><td>{esc(r["expected"])}</td><td>{esc(r["actual"])}</td><td>{evl(r.get("ev",""))}</td><td>{esc(r.get("at",""))}</td></tr>')
    h.append('</table>')
    if meta.get('images'):
        h.append('<h2>ภาพหลักฐาน</h2><p>'+''.join(f'<a href="{esc(evdir+i)}"><img src="{esc(evdir+i)}" alt="{esc(i)}"></a>' for i in meta['images'])+'</p>')
    h.append(f'<h2>สคริปต์</h2><p>{esc(meta["scripts"])}</p></main></body></html>')
    open(out_html,'w').write('\n'.join(h)); return cnt,per
