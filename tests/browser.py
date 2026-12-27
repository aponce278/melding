from playwright.sync_api import sync_playwright
import http.server,threading,functools,time,json
from pathlib import Path
class Handler(http.server.SimpleHTTPRequestHandler):
 def log_message(self,*a):pass
server=http.server.ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Handler,directory='dist'))
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as pw:
 b=pw.chromium.launch(executable_path=__import__('os').environ.get('CHROME'),args=['--no-sandbox'])
 page=b.new_page();page.set_default_timeout(7000);ev=page.evaluate;click=page.click
 errors=[];page.on('pageerror',lambda x: errors.append(str(x)))
 page.goto('http://127.0.0.1:%d/'%server.server_port)
 ev('navigator.serviceWorker.ready.then(()=>true)')
 page.context.set_offline(True);page.reload();ev('document.fonts.ready.then(()=>true)')
 assert ev('records.length')==len(json.load(open('dist/questions.json')))
 def snap(name):
  page.wait_for_timeout(100)
  assert ev('document.body.scrollWidth<=innerWidth && document.body.scrollHeight<=innerHeight+1'),name
  page.screenshot(path='screenshots/%s-%s.png'%(width,name))
 for width,h in [(360,740),(390,844),(412,915)]:
  page.set_viewport_size({'width':width,'height':h})
  snap('home');click('#start');assert ev("bank[state.hist[0].i].isOpening")
  snap('question')
  click('text=Pause');left=ev('state.left');click('#extend');assert ev('state.left')==left+30000;click('text=Resume')
  ev('state.left=50');t=time.monotonic();page.wait_for_selector('#veil');page.wait_for_timeout(600);snap('change');page.wait_for_selector('#veil',state='hidden');elapsed=time.monotonic()-t;print(width,elapsed,flush=True);assert 4.9<elapsed<5.6
  assert ev('state.phase')=='regular'
  click('text=Change question');click('text=Previous');assert ev('state.index')==1
  page.get_by_role('button',name='End',exact=True).click();click('#choices button:first-child');snap('closing');assert ev("bank[state.hist[state.index].i].isClosing")
  click('text=Finish')
 click('#settings button:first-child');click('text=Infinite');click('#start');click('text=Change question');assert ev("state.phase==='regular'&&document.querySelector('#clock').hidden")
 page.get_by_role('button',name='End',exact=True).click();click('text=Finish now')
 ev("set('minutes',1);set('fade',false);set('collections',['Nature']);set('tone','Casual');begin()")
 page.reload();assert ev('state.paused&&cfg.minutes===1')
 click('text=Resume');ev('state.total=state.reserve+100;state.left=100');page.wait_for_timeout(240);assert ev("state.phase==='close'")
 ev('finish();set("minutes",0);begin();for(let i=0;i<50;i++)next(true)')
 assert ev('state.hist.slice(1).every(h=>bank[h.i].tags.includes("Nature")&&["Casual","Curious"].includes(bank[h.i].tone)) && new Set(state.hist.map(h=>h.i)).size===51')
 assert not errors,errors
 page.goto(Path("melding.html").resolve().as_uri());click("#start");assert ev("records.length") == len(json.load(open("dist/questions.json")))
 ev("pool=pools.regular.slice(0,3);for(let i=0;i<12;i++)enter('regular')")
 assert ev("state.hist.every((h,i,a)=>!i||h.i!==a[i-1].i)")
 ev("state.total=state.reserve+100;state.left=50;cfg.fade=false");page.wait_for_timeout(300);assert ev("state.phase==='close'");click("text=Change question");assert ev("state.phase==='close'");ev("state.left=50");page.wait_for_timeout(200);assert ev("state===null")
 assert not errors,errors
 b.close()
