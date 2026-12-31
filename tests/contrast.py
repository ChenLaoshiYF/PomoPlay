"""Check colour pairs for text in small opaque and translucent surfaces.
Test opaque gradient stops and midpoints. Photographs, transparent gradients,
filters, canvas, borders and artwork still need visual QA.
"""
from view import VOID,sync_playwright,launch,attach
import json
audit=r"""()=>{
const lum=c=>[.2126,.7152,.0722].reduce((s,k,i)=>s+k*((c[i]/255<=.04045)?c[i]/3294.6:((c[i]/255+.055)/1.055)**2.4),0)
const decode=x=>x.startsWith('rgb')?x.match(/\d+(?:\.\d+)?/g).map(Number):null
const over=(fore,back,a)=>fore.slice(0,3).map((v,i)=>v*a+back[i]*(1-a))
const data=[],seen=new Set()
for(const el of document.querySelectorAll('#play,#timerActions *,#finish *,#bar *,#planner *,#peek *,#mask *,#sheetHost *,#catalog *,#foldDesk *,#environment *,#workOverlay *,#workPanel *,[data-tab],#quickOps *')){
 if(!el.offsetWidth||!el.offsetHeight||el.closest('[inert],[hidden],:disabled,svg,option')||
    ![...el.childNodes].some(n=>n.nodeType===3&&n.textContent.trim()))continue
 const fc=getComputedStyle(el)
 if(fc.visibility!=='visible')continue
 const fg=decode(fc.color)
 if(!fg)continue
 const stack=[]
 let skip=false,gradient=null
 for(let n=el;n;n=n.parentElement){
    const cs=getComputedStyle(n)
    if(cs.opacity==0){skip=true;break}
    if(cs.backgroundImage!=='none'){
       const stops=cs.backgroundImage.match(/rgba?\([^)]+\)/g)?.map(decode) || []
       if(!/^(linear|radial)-gradient\(/.test(cs.backgroundImage)||stops.length<2||stops.some(s=>!s||(s[3]??1)!==1)){skip=true;break}
       gradient=stops.concat(stops.slice(1).map((s,i)=>over(stops[i],s,.5)))
       break
    }
    const bg=decode(cs.backgroundColor)
    if(!bg){skip=true;break}
    stack.push(bg)
    if((bg[3]??1)===1)break
 }
 if(skip||(!gradient&&(!stack.length||(stack.at(-1)[3]??1)!==1)))continue
 stack.reverse()
 const candidates=(gradient||[stack.shift()]).map(start=>{
   const bg=stack.reduce((acc,v)=>over(v,acc,v[3]??1),start)
   const foreground=over(fg,bg,(fg[3]??1)*+fc.opacity)
   const l=lum(foreground),m=lum(bg)
   return {bg,score:(Math.max(l,m)+.05)/(Math.min(l,m)+.05)}
 })
 const {bg,score}=candidates.sort((a,b)=>a.score-b.score)[0]
 const size=parseFloat(fc.fontSize)
 const threshold=(size>=24||size>=18.66&&Number(fc.fontWeight)>=700)?3:4.5
 const pair=fg.join()+' | '+bg.map(Math.round).join()
 if(score>=threshold||seen.has(pair))continue
 seen.add(pair)
 const kind=e=>e.id||e.className||e.tagName
 data.push([kind(el.parentElement)+'/'+kind(el),score.toFixed(2),pair,el.innerText.slice(0,17)])
}
return data
}"""
with sync_playwright() as s:
 b=launch(s);p=attach(b,390,844,True);p.set_default_timeout(5000)
 js=p.evaluate
 findings=[]
 def check(k):
    p.wait_for_timeout(140)
    for entry in js(audit):findings.append([skin,k,*entry])
 def act(k):js('s=>{lab.planner.action(...s.split(":"))}',k)
 try:
    js("""()=>{lab.prefs.volume=0;lab.book.edit(db=>{
      for(let q=0;q<4;q++)lab.book.add({title:'写一封信',q,time:'12:00',tag:'生活'})
      lab.book.add({kind:'note',mood:'开心',title:'晴天',body:'在山上看日出。'})
    });lab.open(null)}""")
    for skin in range(18):
       js('n=>{lab.book.edit(db=>{db.skin=n},["skin"]);lab.open(null)}',skin)
       check('home')
       p.tap('#settings');check('settings')
       p.tap('#helpSettings');check('help-list')
       p.tap('#helpTopic3');check('help-detail')
       p.tap('#helpBack');p.tap('#helpBack')
       p.tap('#skinSettings');check('skins');p.tap('[data-skins=limited]');check('limited');act('cancel')
       if skin not in [0,3,6,7,9,14,16]:continue
       for n,m in [(0,0),(0,1),(1,0),(2,0),(3,1),(4,1),(5,0),(6,0)]:
         js("k=>lab.planner.navigate(...k)",[n,m]);check(str(n)+'-'+str(m))
       for k in ['settings','pet','petPlay','ritual','ical','templates','jot','add']:
         act(k);check(k);act('cancel')
       p.tap('#toyTab');check('toys');p.tap('#clockTab')
       if skin not in [0,6,7,14]:continue
       for i in range(4):
          js('i=>lab.world.show(i)',i)
          if i==3:p.tap('#shareSettings summary')
          check('sound-'+str(i))
          js('lab.world.close()')
       p.tap('#toyTab')
       p.tap('[data-toy=cat]')
       if not p.is_visible('#openDesk'):p.tap('#mobileShelf' if p.is_visible('#mobileShelf') else '#library')
       p.tap('#openDesk')
       p.wait_for_selector('#quickOps.lens')
       if p.is_visible('#panelMobile'):p.tap('#panelMobile')
       for i in range(5):
          p.tap('[data-tab="'+str(i)+'"]')
          check('studio-'+str(i))
       if p.is_visible('#foldPanel'):p.tap('#foldPanel')
       p.tap('#toClock')
       p.tap('#deskEntry');check('desk')
       p.tap('#foldAngle');check('desk-settings')
       p.tap('#foldGallery summary');check('desk-gallery')
       p.tap('#fineStart');check('desk-align')
       p.tap('#fineDone');p.tap('#foldShape');check('desk-turn')
       p.tap('#foldBack')
 finally:
    b.close()
    (VOID/'contrast.json').write_text(json.dumps(findings,ensure_ascii=False),'utf8')
 seen=set()
 for k,screen,tag,score,pair,label in findings:
   if tag in seen:continue
   print(k,screen,tag,score,pair,label)
   seen.add(tag)
 print(len(findings),'failing text pairs on flat fills or opaque gradient samples')
 assert not findings
