from view import sync_playwright,launch,attach,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(8000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def wait(expr):
    for _ in range(80):
        if p.evaluate(expr):return
        p.wait_for_timeout(120)
    raise AssertionError(expr)
 def shot(name):
    p.wait_for_timeout(540)
    p.screenshot(path=VOID/(name+'6.png'))
 shot('home')
 p.click('#settings')
 assert '小陈同学和小余同学' in p.inner_text('#content')
 assert p.get_attribute('#content a','href')=='https://chenlaoshiyf.github.io/PomoPlay/'
 shot('about')
 p.click('#close')
 angles=p.evaluate("""()=>{
 let t=lab.stage.toy, result=[]
 for(let d of [-1,1]){
 const q={id:1,x:0,y:0,ox:0,oy:0,vx:0}
 t.down(q);q.x=d*.6;t.move(q)
 for(let i=0;i<20;i++)t.tick(.016)
 result.push(t.tilt)
 t.up(q)
 for(let i=0;i<240;i++)t.tick(.016)
 result.push(t.tilt)
 }
 return result
 }""")
 print('tilt',angles,flush=True)
 assert angles[0]>.1 and angles[2]<-.1 and max(abs(angles[i]) for i in [1,3])<.001
 p.click('#deskEntry')
 shot('manual')
 p.click('#foldAngle')
 assert p.is_visible('#foldSlider')
 p.locator('#splitSlider').fill('54')
 p.click('#foldDone')
 rect=p.locator('#viewport').bounding_box()
 assert abs(rect['y']+rect['height']/2-844*.54)<1
 p.mouse.move(195,450);p.mouse.down();p.mouse.move(255,480,steps=4);p.mouse.up()
 assert p.evaluate('lab.stage.fold.x===1 && lab.stage.fold.y===-.5')
 assert p.inner_text('#foldTime')=='25:00'
 p.click('#foldAngle')
 p.click('#foldCenter')
 p.click('#foldDone')
 p.mouse.click(195,420)
 assert not p.is_visible('#foldToggle')
 p.mouse.click(195,420)
 assert p.is_visible('#foldToggle')
 p.click('#foldToggle')
 assert p.evaluate('lab.timer.running')
 p.click('#foldBack')
 p.evaluate('PomoHinge(91)')
 p.wait_for_selector('#foldDesk:visible')
 p.set_viewport_size({'width':360,'height':880})
 shot('sensor')
 assert not p.is_visible('#foldManual')
 p.evaluate('PomoHinge(175)')
 p.wait_for_selector('#foldDesk',state='hidden')
 assert p.evaluate('lab.timer.running')
 p.click('#todayLane')
 p.click('.pnav [data-do="nav:5"]')
 assert p.is_visible('.liveDial #viewport')
 shot('focus')
 p.click('.suggest button')
 assert p.is_visible('#scene #viewport')
 p.set_viewport_size({'width':1024,'height':710})
 for id in ['cat','paw','pudding','toast','slime']:
    p.evaluate("id=>lab.open(lab.toys.find(t=>t.id===id))",id)
    p.click('#turnSoft')
    wait('lab.stage.toy.turns===1')
    if id=='cat':shot('side')
    r=p.locator('#viewport').bounding_box()
    p.mouse.move(r['x']+r['width']/2,r['y']+r['height']/2)
    p.mouse.down()
    p.wait_for_timeout(240)
    assert p.evaluate("Array.from(lab.stage.hands.values())[0].touch?.f>0 && lab.stage.toy.lattice.d.every(Number.isFinite)"),id
    p.mouse.up()
    p.click('#turnSoft',modifiers=['Shift'])
    wait('lab.stage.toy.turns===0')
 p.click('#workTab')
 p.wait_for_selector('#wQuarter:visible')
 start=p.evaluate('lab.stage.toy.spin.rotation.z')
 p.click('#wQuarter')
 wait(f'Math.abs(lab.stage.toy.spin.rotation.z-({start})-Math.PI/2)<0.001')
 assert not errors,errors
 b.close()
 print('desk OK')
