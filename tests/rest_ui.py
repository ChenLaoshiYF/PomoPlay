from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda x:errors.append(str(x)))
 p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
 js=p.evaluate
 def check(expr):
    for _ in range(55):
       if js(expr):return
       p.wait_for_timeout(80)
    raise AssertionError(expr)
 def switch(i):p.locator('#modes button').nth(i).tap()
 def hit(q):p.locator('[data-do="'+q+'"]:visible').first.tap()
 def expire():
    js('lab.timer.s.until=Date.now()-2;lab.timer.tick()')
 def saved():return js('lab.book.db.breaks')
 def verify():
    check("lab.world.land.options.id==='bamboo'&&lab.world.mix.levels.rain===.5")
    assert not js('localStorage.getItem("pomoplay.previous-scene1")')
 try:
    js("""()=>{
       lab.world.scene('bamboo')
       lab.world.mix.select({rain:.5});lab.world.apply()
    }""")
    p.tap('#meTab');hit('ritual')
    p.check('[name=launch]');p.check('[name=back]')
    p.select_option('[name=breakToy]','cat');p.select_option('[name=breakScene]','camp')
    p.select_option('[name=breakSound]','雪夜读书')
    p.tap('.psheet .foot button[type=submit]')
    p.tap('#clockTab')
    switch(1);p.tap('#play')
    check("lab.timer.s.breakToy==='cat'&&lab.world.land.options.id==='camp'&&!!lab.world.mix.levels.fire")
    p.tap('#toyTab');p.tap('[data-toy=paw]')
    check("lab.timer.s.breakToy==='paw'")
    p.reload();p.wait_for_selector('#play')
    assert js("lab.timer.running&&lab.timer.s.breakToy==='paw'")
    expire()
    verify()
    assert len(saved())==1 and saved()[0]['toy']=='paw'
    p.tap('#dismiss')
    switch(2);p.tap('#play')
    check("lab.timer.s.breakToy==='cat'")
    p.tap('#toClock');p.tap('#skip');p.tap('#accept')
    assert len(saved())==1 and js("!lab.timer.s.breakToy&&!lab.timer.s.mode")
    verify()
    p.tap('#meTab');hit('ritual');p.uncheck('[name=launch]');p.tap('.psheet .foot button[type=submit]')
    p.tap('#clockTab')
    p.tap('#edit');p.check('#autoBreak');p.fill('#roundCount','1');p.tap('#applyTime')
    p.tap('#play');js("lab.world.mix.select({rain:.5},true);lab.world.mix.sleep(.03)")
    expire()
    check("lab.timer.running&&lab.timer.s.mode===2&&lab.world.land.options.id==='camp'")
    p.wait_for_timeout(2150)
    expire();verify()
    assert not js('lab.world.mix.playing')
    assert len(saved())==2 and saved()[-1]['toy']=='' and saved()[-1]['mode']==2
    assert not errors,errors
    print('Rest audio, mixed deadlines, reload, skip, automatic long break, clear toy and original scene OK')
 except BaseException:
    p.screenshot(path=VOID/'rest-failure.png')
    print(js("[lab.timer.s,lab.world.mix.levels,lab.world.land.options.id,document.querySelector('#app').dataset.view]"),errors)
    raise
 finally:b.close()
