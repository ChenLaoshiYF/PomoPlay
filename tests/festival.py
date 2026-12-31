from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,1276,810,True)
 p.set_default_timeout(6500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 js=p.evaluate
 def data():return js("()=>[lab.stage.skin,lab.world.land.current.id,lab.world.land.options.id,lab.world.land.motif,lab.world.mix.playing,lab.timer.running]")
 def choose(n):p.click('[data-skin="'+str(n)+'"]')
 def save():p.click('.psheet .foot [type=submit]')
 def start():p.click('#settings');p.click('#skinSettings')
 try:
    p.click('#play')
    before=data()
    start()
    for id in range(8,18):
        choose(id)
        p.wait_for_timeout(90)
        assert data()[3] and data()[2:3]==before[2:3] and data()[-2:]==before[-2:],data()
    choose(14)
    assert data()[1]=='camp' and data()[3]=='moon'
    p.click('[name=withScene]')
    assert data()[1]==before[1]
    p.click('[name=withScene]')
    p.click('[name=ornaments]')
    assert data()[3]==''
    p.click('[name=ornaments]')
    r=p.locator('#peekSkin').bounding_box()
    p.mouse.move(r['x']+15,r['y']+11);p.mouse.down()
    p.wait_for_timeout(565)
    assert js("document.documentElement.classList.contains('skinPeeking')")
    p.screenshot(path=VOID/'festival-moon.png')
    p.mouse.up()
    assert not js("document.documentElement.classList.contains('skinPeeking')")
    p.click('#peekSkin');assert js("document.documentElement.classList.contains('skinPeeking')")
    p.wait_for_selector("html:not(.skinPeeking)")
    p.keyboard.press('Escape')
    assert data()==before,(data(),before)
    for n in [8,9,10,11,12,13,14,15,16,17]:
        start();choose(n);save()
        p.wait_for_timeout(595)
        assert data()[0]==n and data()[1]==data()[2] and data()[3]
        assert js("!document.getElementById('weather').hidden && lab.timer.running")
        if n in [8,9,13,15,17]:p.screenshot(path=VOID/('festival-'+str(n)+'.png'))
    p.emulate_media(reduced_motion='reduce');p.wait_for_timeout(230)
    assert js("document.getElementById('weather').hidden")
    p.emulate_media(reduced_motion='no-preference');p.wait_for_timeout(230)
    assert not js("document.getElementById('weather').hidden")
    start();p.uncheck('[name=ornaments]');save()
    p.reload();p.wait_for_selector('#play')
    assert data()[3]=='' and not js('lab.book.db.ornaments')
    assert not errors,errors
    print('Ten animated seasonal styles, real scene preview, cancel, background timer, reduced motion and opt-out OK')
 finally:b.close()
