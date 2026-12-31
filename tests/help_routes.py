"""Every help destination is exercised with an actual running session."""
from view import attach,launch,sync_playwright,VOID,P
import json
topics=json.loads((P/'src/help/topics.json').read_text('utf8'))
assert len(topics)==18 and len({t['command'] for t in topics})==len(topics)
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(7600)
 js=p.evaluate
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def shot(name):
    p.wait_for_timeout(300)
    p.screenshot(path=VOID/('help-'+name+'.png'))
 def status():
    return js("""()=>({view:document.getElementById('app').dataset.view,
     clock:lab.timer.s.until,moving:lab.timer.running,query:location.search,cam:!!lab.desk.camera,
     panel:document.querySelector('.psheet:not([hidden]) h2')?.innerText,
     desc:document.querySelector('#mask:not([hidden]) #panelTitle')?.innerText})""")
 try:
    for w,h,skin in [(1360,850,0),(320,625,9),(915,430,6),(390,844,14)]:
      p.set_viewport_size(dict(width=w,height=h))
      js("n=>{lab.prefs.volume=0;lab.book.edit(db=>{db.skin=n},['skin']);lab.open(null)}",skin)
      p.tap('#settings')
      p.wait_for_timeout(170)
      rect=js("""()=>['figureSettings','helpSettings'].map(k=>{
        const x=document.getElementById(k), r=x.getBoundingClientRect()
        return [r.left,r.top,r.width,r.height,x.scrollWidth-x.clientWidth]
      })""")
      a,c=rect
      assert abs(a[1]-c[1])<.2 and abs(a[3]-c[3])<.2 and abs(a[2]-c[2])<1.1,(w,rect)
      assert a[3]>=44 and a[0]+a[2]+6<c[0] and max(a[-1],c[-1])<2,(w,rect)
      shot('settings-'+str(w))
      p.tap('#helpSettings')
      assert p.locator('.helpTopic').count()==18
      if w==390:shot('list')
      assert js("document.getElementById('panel').scrollWidth<=document.getElementById('panel').clientWidth+1")
      p.fill('#helpQuery','换鞋')
      assert p.is_visible('#helpTopic3')
      p.press('#helpQuery','Enter')
      assert p.is_visible('#helpGo')
      p.keyboard.press('Escape')
      assert p.input_value('#helpQuery')=='换鞋'
      p.press('#helpQuery','Escape')
      assert p.input_value('#helpQuery')==''
      p.fill('#helpQuery','没有这个用法999')
      p.tap('#clearHelp')
      p.tap('#helpBack')
      assert p.is_visible('#skinSettings')
      p.tap('#close')
    p.keyboard.press('Shift+Slash')
    p.wait_for_selector('#helpQuery')
    p.keyboard.press('Escape')
    assert not p.is_visible('#mask')
    p.tap('#play')
    p.wait_for_function('()=>lab.timer.running')
    deadline=js("lab.timer.s.until")
    for i,t in enumerate(topics):
      command=t['command']
      if i:
        p.reload(wait_until='domcontentloaded')
        p.wait_for_function("()=>!!window.lab && lab.timer.running")
      p.tap('#settings')
      p.tap('#helpSettings')
      p.tap('#helpTopic'+str(i))
      assert p.inner_text('.helpBody h3')==t['title']
      assert p.locator('.helpBody li').count()==3
      assert p.locator('#helpOnline').get_attribute('href')=='https://chenlaoshiyf.github.io/PomoPlay/guide/#'+str(i+1)
      if i==6:shot('detail')
      p.tap('#helpGo')
      p.wait_for_timeout(180)
      state=status()
      assert state['moving'] and state['clock']==deadline and not state['cam'] and not state['query'],state
      assert not p.is_visible('#helpGo')
      target={
        'time':'#dur1','skins':'[data-skin="2"]','pet':'[name=shoes]',
        'coat':'#glazeInfo','audio':'[data-layer="rain"]','ritual':'[name=launch]',
        'today':'#captureText','jot':'[name=thought]','desk':'#foldDesk','eye':'#eyeStart',
        'device':'#autoFold','settings':'[name=file]','cache':'#skinSettings','cat':'#turnSoft'
      }.get(command)
      if target:p.wait_for_selector(target)
      if command in ['home','return']:assert state['view']=='home'
      if command=='stats':assert js('lab.planner.state.page===4 && lab.planner.state.sub[4]===1')
      if command=='figures':assert '计时摆件' in p.inner_text('.psheet h2')
      if command=='coat':
        shot('studio-dark')
        assert js("getComputedStyle(document.querySelector('.sliceList strong')).color==='rgb(66, 48, 37)'")
      if command=='eye':assert not js('lab.desk.camera')
      print('Opened',i+1,command,flush=True)
    assert not errors,errors
    print('All 18 help destinations, four sizes, alignment, keyboard, camera opt-in and uninterrupted timer passed')
 except Exception:
    print(errors[:5],status(),flush=True)
    shot('problem');raise
 finally:b.close()
