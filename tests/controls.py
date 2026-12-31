"""Inspect actionable, labelled targets and their actual centres in isolated profiles."""
from view import attach,launch,sync_playwright,VOID
import collections,json,os
audit="""()=> {
 let bad=[], all=[], missing=[], blocked=[], tiny=[], paint=[], duplicates=[], ids=new Set()
 for(const e of document.querySelectorAll('[id]')){if(e.id&&ids.has(e.id))duplicates.push(e.id);ids.add(e.id)}
 const lum=(v)=>[.2126,.7152,.0722].reduce((s,k,i)=>s+k*((v[i]/255<=.04045)?v[i]/3294.6:((v[i]/255+.055)/1.055)**2.4),0)
 const decode=x=>x?.startsWith('rgb')?x.match(/\\d+(?:\\.\\d+)?/g).map(Number):null
 let pan=document.querySelector('.psheet:not([hidden]),#mask:not([hidden]) #panel')||document.querySelector('#environment:not([hidden])')
 if(document.querySelector('#panelShade:not([hidden])')?.offsetWidth)pan=document.querySelector('#workPanel')
 if(!pan||!pan.offsetWidth)pan=document
 const seen=new Set()
 for(const el of pan.querySelectorAll('button')){
   if(el.closest('[inert],[hidden],details:not([open])')||el.disabled||!el.offsetWidth||!el.offsetHeight)continue
   let st=getComputedStyle(el)
   if(st.visibility==='hidden'||st.pointerEvents==='none')continue
   const d=el.dataset,k=el.id||d.do||d.cmd||d.toy||el.getAttribute('aria-label')||el.innerText?.trim().slice(0,16)||el.className
   const name=(el.getAttribute('aria-label')||el.innerText||el.title||el.querySelector('img[alt]')?.alt||'').trim()
   const key=k||el.outerHTML.split('>')[0].slice(0,68)
   const kind=lab.controlType(el)
   const route=d.cmd?.split(':')
   if(['unbound','unknown'].includes(kind)||kind==='command'&&route[0]==='book'&&!lab.planner.accepts(route[1]))bad.push(key)
   if(!name&&!el.getAttribute('aria-labelledby'))missing.push(key)
   all.push(key)
   let r=el.getBoundingClientRect(),x=r.x+r.width/2,y=r.y+r.height/2
   if(x<0||x>innerWidth||y<0||y>innerHeight)continue
   let out=false
   for(let n=el.parentElement;n;n=n.parentElement){
    const cs=getComputedStyle(n),q=n.getBoundingClientRect()
    if(cs.display==='contents')continue
    if(cs.overflowX!=='visible'&&(x<q.left||x>q.right)||cs.overflowY!=='visible'&&(y<q.top||y>q.bottom)||cs.opacity==0){out=true;break}
   }
   const board=el.closest('.hourBoard')
   if(board){
    const header=board.querySelector('.dateRail').getBoundingClientRect(),axis=board.querySelector('.timeLabels').getBoundingClientRect()
    if(x<axis.right||(!el.closest('.dateRail')&&y<header.bottom))out=true
   }
   if(out)continue
   let top=document.elementFromPoint(x,y)
   if(top&&!el.contains(top)){
     const over=top.closest('button')||top
     blocked.push(key+' <- '+(over.id||over.dataset.do||over.className||over.tagName))
   }
   if(Math.min(r.height,r.width)<24)tiny.push([key,Math.round(r.width),Math.round(r.height)])
   if(!el.innerText?.trim()||el.querySelector('img,canvas'))continue
   let base
   for(let n=el;n;n=n.parentElement){
     let cs=getComputedStyle(n)
     if(cs.backgroundImage!=='none')break
     const color=decode(cs.backgroundColor)
     if(!color)break
     if(color[3]===0)continue
     if((color[3]??1)>.85)base=color
     break
   }
   if(base){
    const fg=decode(st.color)
    if(!fg)continue
    let v=lum(fg),bg=lum(base),ratio=(Math.max(v,bg)+.05)/(Math.min(v,bg)+.05)
    const swatch=fg.slice(0,3).join(',')+' on '+base.slice(0,3).join(',')
    if(ratio<3.3&&!seen.has(swatch))paint.push([key,swatch,ratio.toFixed(2)])
    seen.add(swatch)
   }
 }
 return {bad,all,missing,blocked,tiny,paint,duplicates}
}"""
def run(browser,w,h,theme):
 p=attach(browser,w,h,True)
 p.set_default_timeout(14500)
 errors=[];logs={};visited=set()
 p.on('pageerror',lambda m:errors.append(str(m)))
 js=p.evaluate
 def inspect(name,delay=80):
    p.wait_for_timeout(delay)
    if os.getenv('POMO_AUDIT_PICS') and name in ['cat','p1-1','settings','world-0','world-1','world-3','studio-0','studio-2','studio-4','p4-2','p5-0','toys','new-0-0','home','fold']:
        p.screenshot(path=VOID/('audit-'+str(w)+'-'+name+'.png'))
    data=js(audit);visited.update(data.pop('all'))
    logs[name]={k:v[:14] for k,v in data.items() if v}
 def do(text):
    return js("a=>lab.planner.action(...a.split(':'))",text)
 def act(text):
    js("a=>{lab.planner.action(...a.split(':'))}",text)
 try:
    js("""n=>{lab.prefs.volume=0;lab.book.edit(db=>{db.skin=n},['skin']);lab.world.scene(n?'camp':'dawn')}""",theme)
    inspect('home',400)
    p.click('#settings');inspect('settings',220)
    p.click('#helpSettings');inspect('help-list')
    p.click('#helpTopic0');inspect('help-detail')
    p.click('#helpBack');p.fill('#helpQuery','abc999');inspect('help-empty')
    p.click('#clearHelp');p.click('#helpBack');p.click('#close')
    act('nav:0')
    for line in ['09:30-10:10 设计传感电路 #科研 !1','09:40-10:30 内部评审 !1','10:45 读书 !2','明天 11:00-12:00 新建计划 !3','待定 晒衣服 !4']:
       p.fill('#captureText',line);p.press('#captureText','Enter')
    p.mouse.move(0,0)
    for page,count in enumerate([3,5,3,2,4,2,1]):
      act('nav:'+str(page))
      for mode in range(count):
        if page!=6:act('mode:'+str(mode))
        inspect('p%d-%d'%(page,mode))
        if page==1 and mode in [1,2,4]:
           act('scheduleView:list');inspect('schedule-'+str(mode));act('scheduleView:time')
        if page in [0,2,3] and (page!=0 or mode==0):
           act('add:0');inspect('new-%d-%d'%(page,mode));act('cancel')
    act('nav:0')
    for action in ['jot','active','edit:1','bulk','templates','search','more','filters','reviewDay','settings','ritual','ical','skins','figures','pet','petPlay','addRecord','duration','arrange']:
       act(action);inspect(action,120)
       if js('lab.planner.modal'):act('cancel')
       if p.is_visible('#mask #close'):p.click('#close')
    act('nav:4');act('mode:1');act('weekBasis:trailing');inspect('week-trailing');act('weekBasis:calendar');inspect('week-calendar');act('mode:0');act('makePoster');inspect('poster',260);act('cancel')
    act('clock')
    for i in range(4):
      js('i=>lab.world.show(i)',i)
      if i==3:p.click('#shareSettings summary')
      inspect('world-'+str(i),240)
      js('lab.world.close()')
    p.click('#toyTab')
    inspect('toys',350)
    p.click('[data-toy=cat]');inspect('cat',420)
    if not p.is_visible('#openDesk'):p.click('#mobileShelf' if p.is_visible('#mobileShelf') else '#library')
    p.click('#openDesk');p.wait_for_selector('#quickOps.lens')
    if p.is_visible('#panelMobile'):p.click('#panelMobile')
    for i in range(5):
       p.click('[data-tab="'+str(i)+'"]')
       inspect('studio-'+str(i),230)
    if p.is_visible('#foldPanel'):p.click('#foldPanel')
    p.click('#toClock');p.click('#deskEntry');inspect('fold',490)
    p.click('#foldAngle');inspect('fold-settings',220)
    p.click('#foldGallery summary');inspect('fold-gallery',200)
    p.click('#fineStart');inspect('fold-fine',290)
    p.click('#fineDone');p.click('#foldShape');inspect('fold-rotate',270)
    p.click('#foldTurn')
    p.wait_for_function('()=>lab.desk.stage.toy.turns===1')
    p.click('#foldBack')
    act('clock')
    if not js('lab.timer.running'):js('lab.timer.toggle()')
    inspect('active-timer',410)
    print(w,theme,len(logs),'surfaces',len(visited),'distinct keys',len(errors),'errors',flush=True)
 except Exception:
    p.screenshot(path=VOID/('audit-failure-'+str(w)+'.png'))
    raise
 finally:
    (VOID/('audit-%d-%d.json'%(w,theme))).write_text(json.dumps(dict(pages=logs,errors=errors,controls=sorted(visited)),ensure_ascii=False,indent=1),'utf8')
    p.close()
 assert not errors,errors
 assert not any(set(a)&{'bad','missing','duplicates','blocked','tiny','paint'} for a in logs.values()),[(p,list(m.keys())) for p,m in logs.items() if m]
if __name__=='__main__':
 with sync_playwright() as s:
   b=launch(s)
   failed=[]
   for size in [(1360,850,0),(390,844,14),(320,625,0),(915,430,9)]:
     try:run(b,*size)
     except Exception as e:failed.append([size,str(e)[:700]])
   b.close()
   assert not failed,failed
