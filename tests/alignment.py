from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True);p.set_default_timeout(5300)
 js=p.evaluate
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:150]) if m.type=='error' else None)
 def shot(k):
    p.wait_for_timeout(260);p.screenshot(path=VOID/('align-'+k+'.png'))
 def fit():
    p.wait_for_timeout(250)
    issues=js("""()=>{
      const board=document.getElementById('fineTune'),size=board.getBoundingClientRect(),seam=lab.desk.layout
      const bad=[...board.querySelectorAll('select,button,input')].filter(b=>{
        const r=b.getBoundingClientRect()
        return r.width<24||r.height<24||!b.contains(document.elementFromPoint(r.x+r.width/2,r.y+r.height/2))
      }).map(x=>x.id)
      if(size.top<0||size.right>innerWidth+1||size.bottom>innerHeight+1||board.scrollWidth>board.clientWidth+2) bad.push('overflow')
      const c=[innerWidth/2,innerHeight/2]
      c[seam.axis==='x'?0:1]=seam.mid
      if(board.contains(document.elementFromPoint(...c)))bad.push('covered')
      return bad
    }""")
    assert not issues,issues
 try:
    p.tap('#deskEntry');p.tap('#foldAngle')
    assert js("document.getElementById('foldPad').inert && document.getElementById('foldFace').inert")
    p.press('#foldGallery summary','Space')
    assert not js("lab.timer.running")
    p.press('#foldGallery summary','Space')
    p.tap('#foldBack')
    assert p.is_visible('#foldDesk') and not p.is_visible('#calibrate')
    assert not js("document.getElementById('foldPad').inert")
    p.tap('#foldAngle');p.tap('#fineStart');fit()
    p.select_option('#fineMode','splitSlider')
    p.tap('#fineMore')
    assert abs(js('lab.desk.layout.mid')-844*.5025)<1
    assert p.input_value('#splitSlider')=='50.25'
    p.select_option('#fineMode','foldSlider')
    p.tap('#fineLess')
    assert js('lab.desk.layout.angle')==89
    for name in ['eyeX','eyeY','modelLift','modelSize']:
       p.select_option('#fineMode',name)
       before=float(p.input_value('#'+name))
       p.tap('#fineMore')
       assert float(p.input_value('#'+name))==before+1
    shot('before')
    p.tap('#fineMark');assert not p.is_visible('#alignMarks')
    p.tap('#fineDone')
    assert not p.is_visible('#fineTune') and p.is_visible('#foldToggle')
    p.tap('#foldAngle');p.tap('#foldGallery summary')
    assert p.locator('#foldGallery button').count()==10
    p.locator('#foldGallery button').last.tap()
    assert '流金沙漏' in p.inner_text('#foldShape')
    p.tap('#foldAngle');p.tap('#fineStart');p.tap('#fineMark')
    for w,h in [(320,625),(390,844),(915,430),(736,360),(820,720),(1440,900)]:
        p.set_viewport_size(dict(width=w,height=h));fit()
        shot(str(w))
    p.keyboard.press('Escape')
    assert not p.is_visible('#fineTune') and p.is_visible('#foldDesk')
    p.tap('#foldBack')
    p.set_viewport_size(dict(width=860,height=610))
    js("PomoHinge(112);PomoLayout({axis:'x',state:'half',ratio:.47,gap:.012})")
    p.wait_for_selector('#foldDesk:visible')
    p.tap('#foldAngle');p.tap('#fineStart')
    fit();shot('sensor')
    assert p.locator('#fineMode option').count()==4
    js("PomoHinge(180)")
    p.wait_for_selector('#foldDesk',state='hidden')
    p.reload();p.wait_for_selector('#deskEntry')
    assert p.input_value('#foldSlider')=='89'
    assert p.input_value('#splitSlider')=='50.25'
    assert not errors,errors
    print('Fold calibration, live preview, gallery, persistence, sensor priority, escape and six viewports OK')
 except BaseException:
    shot('failure')
    print(js("lab.desk.layout"),errors)
    raise
 finally:b.close()
