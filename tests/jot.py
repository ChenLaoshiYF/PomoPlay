from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(4350)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:200]) if m.type=='error' else None)
 js=p.evaluate
 def shot(name):
    p.wait_for_timeout(285);p.screenshot(path=VOID/('jot-'+name+'.png'))
 def hit(k):
    p.locator('[data-do="'+k+'"]:visible').first.tap()
 def save():
    p.tap('.psheet .foot [type=submit]');p.wait_for_selector('.psheet',state='hidden')
 def fill(name,value):p.fill('.psheet [name="'+name+'"]',value)
 def expire():js('lab.timer.s.until=Date.now()-10;lab.timer.tick()')
 def jot(to,idea):
    fill('thought',idea+'\n补充一点');p.select_option('.psheet [name=where]',to);save()
 try:
    p.tap('#timeKey');hit('quick:30:练琴')
    assert js("lab.timer.running&&lab.timer.length===1800000")
    until=js("lab.timer.s.until")
    assert '练琴' in p.inner_text('#taskBadge')
    shot('quick')
    p.tap('#jot');jot('inbox','周五去图书馆')
    assert js("lab.book.db.rows[0].undated")
    p.keyboard.press('j');jot('journal','今天练了琶音')
    assert js("lab.book.db.rows[1].kind==='note'&&lab.book.db.rows[1].body.includes('练琴')")
    p.tap('#jot');jot('today','给朋友回信')
    assert js("!lab.book.db.rows[2].undated")
    p.reload()
    p.wait_for_selector('#jot')
    assert js("lab.timer.s.topic==='练琴'&&lab.timer.s.until") == until
    expire()
    assert js("lab.book.db.focus[0].title==='练琴'&&!lab.timer.s.topic")
    p.tap('#dismiss')
    p.tap('#stats')
    assert js('lab.planner.state.page===4&&lab.planner.state.sub[4]===0')
    hit('record:0')
    assert p.input_value('.psheet [name=freeTitle]')=='练琴'
    fill('min','0');fill('seconds','0')
    p.tap('.psheet [type=submit]');p.wait_for_selector('.formError:visible')
    fill('seconds','41')
    p.select_option('.psheet [name=kind]','forward')
    shot('seconds')
    save()
    assert js("lab.book.db.focus[0].seconds===41&&lab.timer.s.rounds===0")
    assert '41 秒' in p.inner_text('.summaryRows')
    p.tap('#planTab')
    hit('edit:3');hit('queue:3')
    p.tap('#clockTab');p.tap('#play');expire()
    assert js("lab.timer.s.mode===0")
    p.set_viewport_size(dict(width=320,height=625))
    shot('queue')
    assert p.eval_on_selector('#finish','e=>e.scrollWidth<=e.clientWidth+2')
    p.tap('#finishNext')
    assert js('lab.timer.running&&lab.timer.s.task===3')
    assert not errors,errors
    print('Named presets, active timer, inbox, diary, today, seconds, period and queue OK')
 except BaseException:
    shot('failure')
    print(js('[lab.timer.s,lab.planner.state]'),errors)
    raise
 finally:b.close()
