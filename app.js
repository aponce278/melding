'use strict';
const $=q=>document.querySelector(q),btn=(text,fn)=>{let b=document.createElement('button');b.textContent=text;b.onclick=fn;return b};
function load(key){try{return JSON.parse(localStorage.getItem(key))}catch{return null}}
function save(key,v){try{localStorage.setItem(key,JSON.stringify(v))}catch{}}
const cfg=load('settings')||{minutes:15,tone:'Mixed',seconds:120,collections:[],fade:true};
const normalize=s=>s.toLowerCase().replace(/[^a-z0-9 ]/g,'').replace(/ +/g,' ').trim();
const bank=records.map((r,i)=>{
 const key=normalize(r.question),terms=key+' '+r.theme.toLowerCase(),tags=[groups[r.category]];
 if(/\b(rivers?|creeks?|streams?|sea|seas|ocean\w*|coast\w*|beach\w*|water\w*|lake\w*|swim\w*|boat\w*|shore\w*|tide\w*|waves?|ferry|marine|sailing|rain)\b/.test(terms))tags.push('Rivers, seas and oceans');
 const family=[/movies?|films?|netflix|series|tv |shows?|cinema|actors?/,/songs?|music|albums?|concerts?/,/book|reading|novel/,/meal|cook|food|breakfast|snack/,/travel|vacation|holiday|trip/,/beach|river|ocean|water|lake|coast/,/school|childhood|growing up/,/work|office|boss|career/,/game|gaming|sport/].findIndex(p=>p.test(terms));
 const style=[/would you rather| or /,/favorite|best|prefer/,/^if |imagine|would you/,/memory|remember|story|last time/,/^who/,/^how/].findIndex(p=>p.test(key));
 return {...r,i,key,tags,family:family<0?tags[0]:family,style:style<0?key.split(' ').slice(0,3).join(' '):style,words:new Set(key.split(' ').filter(w=>w.length>3&&!/^(what|your|that|would|have|when|about|could|with|from|which|most|something|favorite)$/.test(w))),play:/funny|ridiculous|silly|absurd|superpower|would you rather|weirdest|fictional|laugh|joke/.test(key)||['Humor and fun','Creativity and imagination'].includes(tags[0])};
});
const pools={open:bank.filter(r=>r.isOpening&&!r.isClosing),regular:bank.filter(r=>!r.isOpening&&!r.isClosing),close:bank.filter(r=>r.isClosing)};
const collections=[...new Set(pools.regular.flatMap(r=>r.tags))].filter(Boolean).sort();
cfg.collections=cfg.collections.filter(x=>collections.includes(x));
function eligible(){
 let options=pools.regular.filter(r=>!cfg.collections.length||r.tags.some(t=>cfg.collections.includes(t)));
 let subset=options.filter(r=>cfg.tone==='Mixed'||(cfg.tone==='Playful'?r.play:cfg.tone==='Reflective'?['Reflective','Thoughtful'].includes(r.tone):['Casual','Curious'].includes(r.tone)));
 return subset.length?subset:options
}
let state=load('session'),pool=eligible(),wake=null,last=performance.now(),persist=0;
function choose(phase){
 let a=phase==='regular'?pool:pools[phase],used=new Set(state.used[phase]),recent=state.trail.slice(-6).reverse().map(i=>bank[i]);
 let options=a.filter(r=>!used.has(r.key)&&!used.has('#'+r.id));
 if(!options.length){state.used[phase]=[];options=a}
 let best,high=-Infinity;
 for(const r of options){
 let val=Math.random()*5-(r.question.length>110?2:0)-(/who would you do in|^what has .* or .* taught|\b(episode|season) \d/.test(r.key)?9:0);
 if(cfg.tone==='Mixed'&&phase==='regular'&&cfg.minutes>=10&&['Reflective','Thoughtful'].includes(r.tone))val+=state.total>cfg.minutes*30000?-3:1;
 recent.forEach((p,j)=>{
 const weight=1/(j+1),overlap=[...r.words].filter(x=>p.words.has(x)).length/Math.max(1,Math.min(r.words.size,p.words.size));
 val-=weight*((r.theme===p.theme?60:0)+(r.family===p.family?15:0)+(r.category===p.category?7:0)+(r.style===p.style?9:0)+(overlap>.5?30:0)+(r.key===p.key?1000:0))
 });
 if(val>high){high=val;best=r}
 }
 state.used[phase].push(best.key,'#'+best.id);return best.i
}
const dialog=$('dialog'),choices=$('#choices');
function modal(title,items,cancel='Cancel',done=null){
 $('#heading').textContent=title;choices.replaceChildren(...items);$('#dismiss').textContent=cancel;dialog.oncancel=e=>{e.preventDefault();dismiss()};function dismiss(){dialog.close();done?.()}$('#dismiss').onclick=dismiss;
 if(!dialog.open)dialog.showModal()
}
function pick(title,values,current,fn){
 modal(title,values.map(([v,l])=>{let b=btn(l,()=>{dialog.close();fn(v)});if(v===current)b.className='chosen';return b}))
}
function set(k,v){cfg[k]=v;settings()}
function duration(){
 pick('Activity duration',[5,10,15,20,30,45,60,'custom',0].map(v=>[v,!v?'Infinite':v==='custom'?'Custom duration':v+' min']),cfg.minutes,v=>{
 if(v!=='custom')return set('minutes',v);
 let f=document.createElement('input');Object.assign(f,{type:'number',min:1,max:1440,required:true,value:cfg.minutes||15});f.setAttribute('aria-label','Minutes');
 modal('Minutes (1–1440)',[f,btn('Apply',()=>{if(f.reportValidity()){dialog.close();set('minutes',+f.value)}})])
 })
}
function topics(){
 let chosen=new Set(cfg.collections),labels=[];
 function refresh(){labels.forEach((l,i)=>l.firstChild.checked=i===0?!chosen.size:chosen.has(collections[i-1]))}
 for(const name of ['All topics',...collections]){
 let l=document.createElement('label'),c=document.createElement('input');c.type='checkbox';l.append(c,name);
 c.onchange=()=>{if(name==='All topics')chosen.clear();else if(c.checked)chosen.add(name);else chosen.delete(name);refresh()};labels.push(l)}
 refresh();modal('Collection',labels,'Done',()=>set('collections',[...chosen]))
}
function settings(){
 save('settings',cfg);const box=$('#settings');box.replaceChildren();
 function row(k,v,fn){let b=btn(k,fn),tag=document.createElement('b');tag.textContent=v;b.append(tag);box.append(b)}
 row('Activity duration',cfg.minutes?cfg.minutes+' min':'Infinite',duration);
 row('Tone',cfg.tone,()=>pick('Tone',['Mixed','Playful','Casual','Reflective'].map(x=>[x,x]),cfg.tone,x=>set('tone',x)));
 const unit=t=>t===30?'30 sec':t/60+' min';
 if(cfg.minutes)row('Time per question',unit(cfg.seconds),()=>pick('Time per question',[30,60,120,180,300].map(x=>[x,unit(x)]),cfg.seconds,x=>set('seconds',x)));
 row('Collection',cfg.collections.length>1?cfg.collections.length+' selected':cfg.collections[0]||'All topics',topics);
 if(cfg.minutes){let b=btn('5-second transition',()=>set('fade',!cfg.fade));b.setAttribute('role','switch');b.setAttribute('aria-checked',cfg.fade);let i=document.createElement('i');i.className=cfg.fade?'on':'';b.append(i);box.append(b)}
}
const paths={Previous:'M21 12H3M11 4l-8 8 8 8',Pause:'M8 3v18M16 3v18',Resume:'M6 3l14 9-14 9Z','Change question':'M21 10A9 9 0 0 0 5 6L2 9M2 3v6h6M3 14a9 9 0 0 0 16 4l3-3m0 6v-6h-6',End:'M4 4l16 16M20 4L4 20',Finish:'M3 12l6 6L21 5'};
function ctrl(label,fn,off=false){
 let b=btn('',fn);b.disabled=off;b.innerHTML='<svg aria-hidden="true" viewBox="0 0 24 24"><path d="'+paths[label]+'"/></svg>'+label;return b
}
async function lock(){
 if(!state||state.paused){wake?.release();wake=null;return}
 try{if(!wake||wake.released)wake=await navigator.wakeLock.request('screen')}catch{}
}
const gap=()=>cfg.minutes&&cfg.fade?5000:0;
function begin(){
 pool=eligible();let total=cfg.minutes*60000;
 state={edition,total,reserve:Math.min(cfg.seconds*1000,120000,(total-gap())/2),used:{open:[],regular:[],close:[]},hist:[],trail:[],index:-1,paused:false};
 enter('open')
}
function enter(phase,previous=false){
 let s=state;
 if(previous){s.index--;phase=s.hist[s.index].phase}
 else{s.hist.length=s.index+1;s.hist.push({phase,i:choose(phase)});s.index++}
 s.phase=phase;s.trail.push(s.hist[s.index].i);s.trail=s.trail.slice(-6);
 let available=s.total-s.reserve-gap();
 if(!cfg.minutes)s.left=0;
 else if(phase==='close'){s.total=s.left=Math.min(s.total,s.reserve)}
 else if(available<=0){s.left=cfg.seconds*1000;s.total=s.left+s.reserve+gap()}
 else {s.left=Math.min(cfg.seconds*1000,available);if(available-s.left<gap()+15000)s.left=available}
 s.transition=null;render()
}
function next(skip=false){
 let s=state;if(!s)return;
 if(s.phase==='close'&&!skip)return finish();
 let phase=s.phase==='close'?'close':'regular';
 if(cfg.minutes&&phase==='regular'&&s.total<=s.reserve+gap()+500)phase='close';
 if(skip&&s.phase==='open'&&cfg.minutes)phase='open';
 if(!skip&&gap()){s.transition={elapsed:0,phase};$('#veil').hidden=false;$('#play').inert=true;fade();save('session',s)}
 else enter(phase)
}
function fade(){
 let e=state.transition.elapsed,veil=$('#veil');veil.hidden=false;
 veil.style.opacity=matchMedia('(prefers-reduced-motion: reduce)').matches?1:Math.min(1,e/500,(5000-e)/500);
}
function finish(){state=null;render()}
function pause(){state.paused=!state.paused;render()}
function end(){
 let was=state.paused;state.paused=true;
 modal('End activity?',[btn('Closing question',()=>{dialog.close();state.paused=false;enter('close')}),btn('Finish now',()=>{dialog.close();finish()})],'Cancel',()=>{state.paused=was;render()})
}
function fit(){
 if(!state)return;
 const h=$('#prompt');let size=Math.min(58,innerWidth*.105)*parseFloat(getComputedStyle(document.documentElement).fontSize)/16;
 do{h.style.setProperty('--sz',size+'px');size--}while(size>21&&(h.scrollHeight>innerHeight*.47||h.scrollWidth>h.clientWidth+1))
}
function clock(){
 let seconds=Math.max(0,Math.ceil(state.left/1000));
 $('#timer').textContent=[Math.floor(seconds/60),seconds%60].map(v=>String(v).padStart(2,'0')).join(':')
}
function render(){
 last=performance.now();save('session',state);lock();
 $('#home').hidden=!!state;$('#play').hidden=!state;document.body.classList.toggle('live',!!state);
 $('meta[name=theme-color]').content=state?'#244398':'#ffffff';
 $('#veil').hidden=!state?.transition;$('#play').inert=!!state?.transition;
 if(!state)return;
 let s=state,closing=s.phase==='close';
 $('#stage').textContent=closing?'Closing question':'';
 $('#prompt').textContent=bank[s.hist[s.index].i].question;
 $('#clock').hidden=!cfg.minutes;clock();fit();
 let buttons=[ctrl('Previous',()=>enter(s.phase,true),s.index===0)];
 if(cfg.minutes)buttons.push(ctrl(s.paused?'Resume':'Pause',pause));
 buttons.push(ctrl('Change question',()=>next(true)),ctrl(closing?'Finish':'End',closing?finish:end));
 $('footer').replaceChildren(...buttons)
}
function tick(){
 let now=performance.now(),dt=now-last;last=now;let s=state;
 if(!s||!cfg.minutes||s.paused||document.hidden)return;
 if(dt>3000){suspend();return}
 if(s.transition){
  let t=s.transition;t.elapsed+=dt;s.total-=dt;
  if(t.elapsed>=4500&&!t.shown){
   t.shown=true;s.total-=Math.max(0,5000-t.elapsed);enter(t.phase);s.transition=t;$('#play').inert=true
  }else if(t.shown)s.total+=dt;
  if(t.elapsed>=5000){s.transition=null;render()}else fade()
 }else{
 s.total-=Math.min(s.left,dt);s.left-=dt;clock();if(s.left<=0)next()
 }
 if(now-persist>1000){save('session',state);persist=now}
}
$('#start').onclick=begin;$('#extend').onclick=()=>{state.left+=30000;state.total+=30000;clock();save('session',state)};
function suspend(){if(!state)return;if(state.transition){let t=state.transition;if(!t.shown){state.total-=5000-t.elapsed;enter(t.phase)}state.transition=null}if(cfg.minutes)state.paused=true;render()}
document.addEventListener('visibilitychange',()=>document.hidden?suspend():lock());window.addEventListener('pagehide',suspend);
window.addEventListener('resize',fit);document.fonts.ready.then(fit);
settings();if(state){if(state.edition!==edition||state.hist.some(h=>!bank[h.i]))state=null;else suspend()}render();setInterval(tick,33);
if('serviceWorker'in navigator&&location.protocol.startsWith('http')&&document.querySelector('link[rel=manifest]'))navigator.serviceWorker.register('./sw.js')
