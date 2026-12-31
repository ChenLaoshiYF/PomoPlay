from view import attach,launch,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(4500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:180]) if m.type=='error' else None)
 def act(k):
    p.locator('[data-do="'+k+'"]:visible').first.click()
 def field(name):return p.locator('.psheet [name="'+name+'"]')
 def submit():p.click('.psheet button[type=submit]')
 def db():return p.evaluate('lab.book.db')
 def shot(name):
    p.wait_for_timeout(230);p.screenshot(path=VOID/('plans-'+name+'.png'))
 try:
    p.click('#planTab');shot('initial')
    act('inbox');act('add')
    assert field('undated').is_checked()
    assert field('day').is_hidden() and field('time').is_hidden()
    field('title').fill('去看看落日');submit()
    assert db()['rows'][0]['undated']
    p.fill('#captureText','给旧书换封面 #生活')
    p.press('#captureText','Enter');shot('inbox')
    assert all(t['undated'] for t in db()['rows']) and len(db()['rows'])==2
    act('assign:1:1');assert not db()['rows'][0]['undated']
    p.click('#planAlert');assert db()['rows'][0]['undated']
    act('assign:1')
    act('inbox')
    assert p.locator('[data-row="1"]').count()==1
    act('templates');shot('all')
    assert p.locator('.routineList .routineLine').count()==12
    act('routineDay')
    field('label').fill('练习和回忆')
    field('steps').fill('09:00 转动番茄 #学习 25分钟\n+1 09:00 做计划 !2')
    submit();act('routineUse:p0');shot('apply');submit()
    assert len(db()['rows'])==4
    act('templates');act('routineUse:p0');submit()
    assert p.locator('.formError').is_visible()
    act('cancel');act('templates');act('routineEdit:p0')
    field('label').fill('复习模板');submit()
    assert db()['routines'][0]['title']=='复习模板'
    act('routineDelete:p0');submit()
    assert len(db()['routines'])==0 and len(db()['rows'])==4
    act('cancel');act('undo')
    assert db()['routines'][0]['title']=='复习模板'
    p.reload();p.wait_for_selector('#clockTab')
    assert len(db()['rows'])==4 and db()['routines'][0]['title']=='复习模板'
    p.click('#planTab');act('templates');act('routineUse:s1')
    field('day').fill('2028-02-25');submit()
    assert db()['rows'][-1]['day']=='2028-03-02'
    assert not errors,errors
    print('Inbox, mark today and tomorrow, save/apply/update/remove/undo templates, duplicate check and leap year OK')
 except BaseException:
    shot('fail');print(errors);raise
 finally:b.close()
