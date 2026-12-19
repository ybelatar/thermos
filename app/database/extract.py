"""Generate ordered Supabase SQL batches for the original Brévane snapshot."""
import csv, json, hashlib, sys
from pathlib import Path
root = Path(__file__).resolve().parents[2] / 'data'
out = Path(sys.argv[1])
out.mkdir(exist_ok=True)
def literal(s):
    return "'" + s.replace("'", "''") + "'"
def pack(x):
    return literal(json.dumps(x,ensure_ascii=False,separators=(',',':')))
manifest=[]
n=0
for p in sorted(root.rglob('*')):
    if p.suffix not in ('.csv','.jsonl','.md','.json'): continue
    path=p.relative_to(root).as_posix()
    name=p.stem if p.suffix in ('.csv','.jsonl') else path
    with p.open(encoding='utf-8-sig',newline='') as f:
        if p.suffix=='.csv':
            reader=csv.reader(f,delimiter=';' if '_lyon' in name else ',')
            fields=next(reader)
            rows=list(reader)
        elif p.suffix=='.jsonl':
            objects=list(map(json.loads,f))
            fields=list(objects[0])
            assert all(set(r)==set(fields) for r in objects)
            rows=[[r[k] for k in fields] for r in objects]
        else:
            fields=['body']
            rows=[[f.read()]]
    assert all(len(r)==len(fields) for r in rows)
    print(name,len(rows),flush=True)
    sha=hashlib.sha256(p.read_bytes()).hexdigest()
    manifest.append(f"({literal(name)},{literal(path)},'{sha}',array(select jsonb_array_elements_text({pack(fields)})),{len(rows)})")
    start=0
    while start<len(rows):
        end=start
        size=0
        while end<len(rows) and size<830000:
            size+=len(pack(rows[end]).encode())+1
            end+=1
        sql=f"""insert into thermos.records(source,row_no,cells)
select {literal(name)}, {start}+i, v from jsonb_array_elements({pack(rows[start:end])}::jsonb) with ordinality t(v,i)
on conflict(source,row_no) do nothing;"""
        n+=1
        (out/f'{n:03}.sql').write_text(sql)
        start=end
(out/'000.sql').write_text('insert into thermos.sources(source,path,sha256,fields,expected_rows) values '+',\n'.join(manifest)+';')
