from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,1440,900,True)
 p.set_default_timeout(5200)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:180]) if e.type=='error' else None)
 def shot(name):
    p.wait_for_timeout(430)
    p.screenshot(path=VOID/('skin-'+name+'.png'))
 def view(n):
    p.locator('[data-skin="'+str(n)+'"]').click()
    p.wait_for_timeout(120)
    assert p.evaluate('document.documentElement.dataset.pomoSkin')==str(n)
    assert p.evaluate('lab.stage.skin')==n
 def test(i):
    p.click('#settings');p.click('#skinSettings');view(i);p.click('.psheet .foot button[type=submit]')
    assert p.evaluate('lab.book.db.skin')==i
 def action(a):
    p.locator('[data-do="'+a+'"]:visible').first.click()
 try:
    p.click('#play')
    p.click('#settings');shot('settings')
    p.click('#skinSettings');shot('all')
    assert p.locator('.skinTile:visible').count()==18
    p.click('[data-skins=limited]');shot('limited')
    assert p.locator('.skinTile:visible').count()==10
    p.click('[data-skins=classic]')
    assert p.locator('.skinTile:visible').count()==8
    p.click('[data-skins=all]')
    for i in range(18):view(i)
    p.click('.psheet .foot button:first-child')
    assert p.evaluate("lab.book.db.skin===0 && lab.stage.skin===0 && lab.timer.running")
    for i in [1,9,12,14]:
        test(i);shot(str(i))
    p.reload()
    p.wait_for_selector('#play')
    assert p.evaluate("lab.book.db.skin===14 && lab.stage.skin===14 && lab.timer.running")
    p.click('#planTab');action('add');shot('editdark')
    action('cancel');p.click('#toyTab');shot('toydark')
    p.click('#meTab');action('pet')
    for i in range(10):p.select_option('[name=shoes]',str(i))
    p.select_option('[name=hat]','5')
    p.select_option('[name=shoes]','6')
    shot('shoes')
    p.click('.psheet .foot button[type=submit]')
    assert p.evaluate('lab.book.db.pet.shoes===6 && lab.book.db.pet.hat===5')
    p.set_viewport_size({'width':390,'height':844});shot('mine')
    action('skins')
    p.click('[data-skins=limited]');shot('limitedmobile')
    view(11)
    p.click('.psheet .foot button[type=submit]')
    p.click('#clockTab')
    shot('mobile')
    p.set_viewport_size({'width':320,'height':568});p.click('#settings')
    p.click('#skinSettings')
    p.check('[name=night]')
    p.click('.psheet .foot button[type=submit]')
    p.emulate_media(color_scheme='dark');p.wait_for_timeout(330)
    assert p.evaluate('lab.stage.skin')==6
    p.emulate_media(color_scheme='light');p.wait_for_timeout(330)
    assert p.evaluate('lab.stage.skin')==11
    p.click('#settings');p.click('#skinSettings')
    shot('small')
    p.click('#defaultSkin');p.click('.psheet .foot button[type=submit]')
    assert p.evaluate("lab.book.db.skin===0 && !lab.book.db.night && lab.timer.running")
    assert not errors,errors
    print('18 variants, cancel, commit, retain timer, reload, 10 shoes, forced night and reset OK')
 except BaseException:
    shot('failed');print(errors);raise
 finally:b.close()
