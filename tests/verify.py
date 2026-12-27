import csv,json,zipfile
from pathlib import Path
from PIL import Image
d=Path('dist')
records=json.loads((d/'questions.json').read_text())
rows=list(csv.reader(open('data/original-questions.csv',encoding='utf-8-sig')))[1:]
rows=[r for r in rows if any(r)]
assert len(rows)==len(records)==len(set(r['id'] for r in records))
for row,r in zip(rows,records):
 assert list(r.values())==row[:5]+[v.strip().lower()=='yes' for v in row[5:7]]
assert all(r[k].strip() for r in records for k in ['id','question','category','theme','tone'])
assert (d/'questions.json').read_text() in (d/'data.js').read_text()
assert (d/'data.js').read_text() in Path('melding.html').read_text()
manifest=json.loads((d/'manifest.webmanifest').read_text())
assert manifest['display']=='standalone' and manifest['start_url']=='./'
for icon in manifest['icons']:
 assert Image.open(d/icon['src']).size==tuple(map(int,icon['sizes'].split('x')))
if Path('melding.apk').exists():
 with zipfile.ZipFile('melding.apk') as apk:
  assert apk.read('assets/melding.html')==Path('melding.html').read_bytes()
print(len(rows),'rows verified')
