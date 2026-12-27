import csv,json,collections,re,shutil,base64,hashlib
from pathlib import Path
from PIL import Image,ImageDraw,ImageFont
from fontTools.ttLib import TTFont
W=Path('web');D=Path('dist');A=Path('data')
raw=list(csv.reader(open(A/'original-questions.csv',encoding='utf-8-sig')))
assert raw[0]==['Question_ID','Question','Category','Theme','Tone','Opening Questions','Closing questions']
rows=[];issues=collections.defaultdict(list);ids=set();seen={}
for i,line in enumerate(raw[1:],2):
 if not any(line):continue
 id,q,c,t,m,o,f=(line+['']*7)[:7];yes=lambda x:x.strip().lower()=='yes'
 if id in ids:issues['duplicate ID'].append(i)
 ids.add(id)
 if yes(o) and yes(f):issues['conflicting flags'].append(i)
 if not all(x.strip() for x in [id,q,c,t,m]):issues['empty field'].append(i)
 key=re.sub(r'[^a-z0-9]','',q.lower())
 if key in seen:issues['duplicate text'].append([seen[key],i])
 seen[key]=i
 rows.append(dict(id=id,question=q,category=c,theme=t,tone=m,isOpening=yes(o),isClosing=yes(f)))
def save(p,x):p.write_text(json.dumps(x,ensure_ascii=False,indent=2))
counts=collections.Counter('closing' if r['isClosing'] else 'opening' if r['isOpening'] else 'regular' for r in rows)
print(counts,{k:len(v) for k,v in issues.items()})
save(A/'import-report.json',dict(total=len(rows),counts=counts,issues=issues,source='https://docs.google.com/spreadsheets/d/1oEGVwnM8zzsD1gibXxsj7HMLhtN9M4Js7J2oTmndl8I/edit#gid=796923645'))
mapping={}
for r in rows:
 c=r['category']
 mapping[c]=next((n for n,p in [('Pop culture','Art and Culture'),('Nature','Nature'),('Childhood and memories','Childhood|Memories'),('Values and perspectives','Values|Reflection|Gratitude|Appreciation'),('Team building','Team'),('Work and collaboration','Work'),('Relationships and connection','Community|Common Ground|Getting to Know|Introduction'),('Learning and skills','Curiosity|Talents'),('Goals and growth','Goals|Dreams|Challenges'),('Humor and fun','Humor'),('Creativity and imagination','Creativity')] if re.search(p,c)),c)
save(A/'collection-mapping.json',mapping)
(W/'questions.json').write_text(json.dumps(rows,ensure_ascii=False,separators=(',',':')))
(W/'data.js').write_text('const edition='+json.dumps(hashlib.sha256((W/'questions.json').read_bytes()).hexdigest()[:16])+';const records='+ (W/'questions.json').read_text()+';const groups='+json.dumps(mapping)+';')
import io
font=TTFont(W/'display.woff2');font.flavor=None;b=io.BytesIO();font.save(b);b.seek(0)
im=Image.new('RGB',(1024,1024),'#244398');ImageDraw.Draw(im).text((512,475),'m',font=ImageFont.truetype(b,660),anchor='mm',fill='white')
im=im.transform(im.size,Image.Transform.AFFINE,(1,.22,-113,0,1,0),Image.Resampling.BICUBIC,fillcolor='#244398')
for size in [192,512]:im.resize((size,size),Image.Resampling.LANCZOS).save(W/f'icon-{size}.png')
shutil.copytree(W,D,dirs_exist_ok=True)
files=['./']+sorted(p.name for p in W.iterdir() if p.is_file())
version=hashlib.sha256(b''.join(p.read_bytes() for p in sorted(W.iterdir()))).hexdigest()[:12]
(D/'sw.js').write_text('const version="melding-'+version+'",files='+json.dumps(files)+';'+Path('worker.js').read_text())
html=(W/'index.html').read_text();style=(W/'style.css').read_text()
for n in ['body','display']:style=style.replace(n+'.woff2','data:font/woff2;base64,'+base64.b64encode((W/(n+'.woff2')).read_bytes()).decode())
html=html.replace('<link rel="stylesheet" href="style.css">','<style>'+style+'</style>').replace('<link rel="manifest" href="manifest.webmanifest">','')
for n in ['data','app']:html=html.replace(f'<script src="{n}.js"></script>','<script>'+(W/(n+'.js')).read_text().replace('</script','<\\/script')+'</script>')
Path('melding.html').write_text(html)
