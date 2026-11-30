# 203 report generator: results JSON -> HTML (links report.css) + JSON
import json,html,sys
def esc(s): return html.escape(str(s))
def build(meta,rows,out_html,out_json):
    cnt={'Pass':0,'Fail':0,'Blocked':0}
    for r in rows:
        if '/' in r['tc']: continue
        k='Blocked' if r['status'].startswith('Blocked') else r['status']; cnt[k]=cnt.get(k,0)+1
    meta=dict(meta); meta['summary']=cnt; meta['results']=rows
    json.dump(meta,open(out_json,'w'),ensure_ascii=False,indent=1)
    evdir=meta['evidence_dir']
    def evl(ev):
        if not ev: return ''
        return ', '.join(f'<a href="{esc(evdir+e.strip())}">{esc(e.strip())}</a>' for e in ev.split(','))
    h=[f'<!doctype html><html lang="th"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>{esc(meta["title"])}</title><link rel="stylesheet" href="report.css"></head><body><main>',f'<h1>{esc(meta["title"])}</h1>','<table class="env">']
    for k,lab in [('web','เว็บ'),('test_cases','Test cases'),('mock_data','Mock data'),('tested_at','วันที่'),('tester','ผู้ทดสอบ')]: h.append(f'<tr><th>{lab}</th><td>{esc(meta[k])}</td></tr>')
    h.append('</table>')
    h.append(f'<h2>สรุป</h2><p><b>Pass {cnt["Pass"]}</b> · Fail {cnt["Fail"]} · Blocked {cnt["Blocked"]} (นับเฉพาะ TC หลัก; ข้อย่อย regression แสดงแยกเป็น TC/ข้อย่อย) · Bug ใหม่: {len(meta.get("bugs",[]))} · ข้อสังเกต: {len(meta.get("observations",[]))}</p>')
    for p in meta.get('notes',[]): h.append(f'<p>{esc(p)}</p>')
    if meta.get('bugs'):
        h.append('<h2>Bug</h2><table><tr><th>ID</th><th>Severity</th><th>รายละเอียด</th></tr>')
        for b in meta['bugs']: h.append(f'<tr><td>{esc(b["id"])}</td><td>{esc(b["severity"])}</td><td>{esc(json.dumps(b,ensure_ascii=False))}</td></tr>')
        h.append('</table>')
    if meta.get('observations'):
        h.append('<h2>ข้อสังเกต / การรบกวนจากการทดสอบคู่ขนาน</h2><table><tr><th>ID</th><th>ระดับ</th><th>TC</th><th>รายละเอียด</th><th>ผู้รับผิดชอบ / ขั้นต่อไป</th></tr>')
        for o in meta['observations']: h.append(f'<tr><td>{esc(o["id"])}</td><td>{esc(o["severity"])}</td><td>{esc(o["tc"])}</td><td>{esc(o["text"])}</td><td>{esc(o["owner"])} — {esc(o["next"])}</td></tr>')
        h.append('</table>')
    h.append('<h2>ผลรายข้อ</h2><table><tr><th>TC</th><th>ผล</th><th>ที่คาดหวัง</th><th>ที่ได้จริง</th><th>หลักฐาน</th></tr>')
    for r in rows:
        c='Blocked' if r['status'].startswith('Blocked') else r['status']
        h.append(f'<tr><td>{esc(r["tc"])}</td><td class="{c}">{esc(r["status"])}</td><td>{esc(r["expected"])}</td><td>{esc(r["actual"])}</td><td>{evl(r.get("ev",""))}</td></tr>')
    h.append('</table>')
    if meta.get('images'):
        h.append('<h2>ภาพหลักฐาน</h2><p>'+''.join(f'<a href="{esc(evdir+i)}"><img src="{esc(evdir+i)}" alt="{esc(i)}"></a>' for i in meta['images'])+'</p>')
    h.append(f'<h2>สคริปต์</h2><p>{esc(meta["scripts"])}</p></main></body></html>')
    open(out_html,'w').write('\n'.join(h)); return cnt
