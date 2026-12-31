"""The greenhouse is a single, local, interruptible scene."""
from view import attach,launch,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(3600)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.on("console",lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
 def click(a):
    p.locator('.villa [data-do="'+a+'"]:visible').first.tap()
 def tap(a):
    p.tap('[data-room="'+a+'"]')
 def room():
    p.tap('#meTab')
    p.tap('.gardenArt')
    p.wait_for_selector('.roomButtons')
 def shot(name,delay=725):
    p.wait_for_timeout(delay)
    p.screenshot(path=VOID/('room-'+name+'.png'))
 def pet():
    return p.evaluate('lab.book.db.pet')
 def fit():
    miss=p.evaluate("""()=>[...document.querySelectorAll('.villa button')].filter(b=>{
       const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
       if(r.width<24||r.height<24)return true
       const frame=b.closest('.fields')?.getBoundingClientRect()
       return (!frame||y>frame.top&&y<frame.bottom)&&!b.contains(document.elementFromPoint(x,y))
    }).map(b=>[b.dataset.room||b.dataset.do,b.innerText])""")
    assert not miss,miss
    assert p.eval_on_selector('.villa .fields','n=>n.scrollWidth<=n.clientWidth+2')
 try:
    p.tap('#play')
    until=p.evaluate("lab.timer.s.until")
    room();tap("day");shot('first');fit()
    tap('plant');tap('treat');tap('friend')
    shot('pet',265)
    assert list(pet()['care'].values())==[7]
    revision=p.evaluate('lab.book.revision')
    for i in ['water','eat','pat']:tap(i)
    assert p.evaluate('lab.book.revision')==revision
    tap('lamp');shot('night')
    assert pet()['light']=='night'
    click('pet')
    p.fill('.psheet [name=name]','茄茄')
    p.select_option('[name=shoes]','6');p.select_option('[name=hat]','2')
    p.tap('.psheet .foot button[type=submit]')
    assert pet()['shoes']==6 and list(pet()['care'].values())==[7]
    p.reload();p.wait_for_selector('#meTab');room()
    assert p.is_visible('.terrarium.night') and p.locator('.roomButtons .done').count()==3
    assert p.inner_text('#sheetTitle')=='茄茄的小院'
    for w,h in [(320,625),(915,430),(1440,900)]:
       p.set_viewport_size(dict(width=w,height=h))
       shot(str(w),450)
       fit()
    tap('auto')
    click('nav:3')
    assert p.evaluate('lab.planner.state.page')==3
    room();p.tap('.cabinet svg');p.wait_for_selector('#skyDone');p.click('#skyDone')
    room();p.tap('.chair svg');p.wait_for_selector('#name:has-text("呼吸花园")')
    if not p.is_visible('#meTab'):p.tap('#toClock')
    room();p.tap('.roomClock button')
    assert p.evaluate('lab.timer.s.until')==until and p.evaluate('lab.timer.running')
    assert p.evaluate('lab.book.score')==0 and p.evaluate('lab.book.growth')==1
    assert not errors,errors
    print('Touch hit testing, responsive fit, day/night, repeat care, outfits, links, preservation OK')
 except BaseException:
    shot('failure')
    print(errors)
    raise
 finally:b.close()
