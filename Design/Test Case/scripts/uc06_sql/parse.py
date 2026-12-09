import sys,json,re
src,dst=sys.argv[1],sys.argv[2]
t=open(src).read()
i=t.find('{"result"')
obj,_=json.JSONDecoder().raw_decode(t[i:])
r=obj['result']
m=re.search(r'(\[\{.*\}\])\s*</untrusted',r,re.S)
arr=json.loads(m.group(1))
out=arr[0]
if len(out)==1: out=list(out.values())[0]
if isinstance(out,str):
    try: out=json.loads(out)
    except: pass
json.dump(out,open(dst,'w'),ensure_ascii=False,indent=1)
print(json.dumps(out,ensure_ascii=False)[:int(sys.argv[3]) if len(sys.argv)>3 else 12000])
