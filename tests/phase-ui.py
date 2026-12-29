from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s);p=attach(b,390,844,True);p.set_default_timeout(6500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def eq(mode,text):
    assert p.inner_text('#time')==text,p.inner_text('#time')
    assert p.evaluate('lab.timer.s.mode')==mode
    assert p.inner_text('#modes button.on')==['专注','短休','长休'][mode]
 def choose(mode):
    p.locator('#modes button').nth(mode).click()
 def click(a):
    p.locator('[data-do="'+a+'"]:visible').first.click()
 p.click('#edit')
 for i,v in enumerate(['23','7','19']):p.fill('#dur'+str(i),v)
 p.click('#applyTime')
 for i,v in [(1,'07:00'),(2,'19:00')]:
    choose(i);eq(i,v);p.wait_for_timeout(680)
    p.screenshot(path=VOID/f'break{i}.png')
    p.click('#planTab')
    click('nav:5')
    click('duration')
    assert p.input_value('[name=minutes]')==str(int(v[:2]))
    p.click('.foot .selected')
    eq(i,v)
    assert p.inner_text('#dial')==v
    p.locator('.suggest button').click()
 choose(0)
 for mode in [1,1,1,2]:
    eq(0,'23:00');p.click('#play')
    p.evaluate('lab.timer.s.until=Date.now()-1;lab.timer.tick()')
    eq(mode,'07:00' if mode==1 else '19:00')
    p.click('#proceed')
    p.evaluate('lab.timer.s.until=Date.now()-1;lab.timer.tick()')
    eq(0,'23:00')
    p.click('#dismiss')
 box=p.locator('#modes').bounding_box()
 p.mouse.move(box['x']+box['width']/6,box['y']+20);p.mouse.down()
 p.mouse.move(box['x']+box['width']*5/6,box['y']+20,steps=9);p.mouse.up()
 p.wait_for_timeout(550)
 eq(2,'19:00')
 p.click('#deskEntry');p.wait_for_timeout(440);p.screenshot(path=VOID/'foldNew.png')
 p.click('#foldBack')
 assert not errors,errors
 b.close();print('23 / 7 / 19, four cycles, planner and swipe passed')
