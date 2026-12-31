"""Cross-surface journeys. No user profiles or network are touched."""
from view import attach,launch,sync_playwright,VOID
from pathlib import Path
import json
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,1440,900,True)
 p.set_default_timeout(5500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
 def click(a):
    p.locator('[data-do="'+a+'"]:visible').first.click()
 def value(name,v):
    p.locator('.psheet [name="'+name+'"]').fill(v)
 def save():
    p.click('.psheet .foot [type=submit]')
    p.wait_for_selector('.psheet',state='hidden',timeout=2200)
 def shot(k):
    p.wait_for_timeout(290)
    p.screenshot(path=VOID/('journey-'+k+'.png'))
 def db():
    return p.evaluate('lab.book.db')
 def check(expr):
    for _ in range(60):
        if p.evaluate(expr):return
        p.wait_for_timeout(120)
    raise AssertionError(expr)
 def home():
    p.click('#clockTab')
 try:
    p.click('#planTab')
    click('bulk')
    value('lines','09:00-10:20 线性代数 #学习 !1\n10:30-11:30 读书笔记 #阅读 !2\n11:00-12:00 外文听力 #学习 !1\n归还图书 25分钟 !3\n留一点发呆时间 !4')
    save()
    assert len(db()['rows'])==5
    for i in [5,4,2]:
        click('edit:'+str(i));click('queue:'+str(i))
    click('filters');click('filter:6');click('first:2');click('down:2')
    assert db()['queue']==[5,2,4]
    shot('queue')
    p.click('#calTab');click('mode:2')
    assert p.locator('.dayTrack .shared').count()==2
    shot('days')
    grip=p.locator('[data-block="1"] .handle').first
    box=grip.bounding_box()
    x=box['x']+box['width']/2;y=box['y']+box['height']/2
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x,y-39,steps=9);p.mouse.up()
    assert db()['rows'][0]['time']=='08:30',db()['rows'][0]
    click('scheduleView:list')
    click('scheduleView:time')
    click('mode:4')
    click('arrange')
    save()
    assert db()['rows'][3]['time'] and db()['rows'][4]['time']
    p.click('#meTab');click('ritual')
    p.check('[name=launch]');p.check('[name=back]');p.check('[name=finishTarget]')
    p.select_option('[name=breakToy]','paw');save()
    home()
    click('edit:1')
    value('title','晚自习 · 数据与图表')
    click('cancel')
    assert p.is_visible('.discard')
    p.locator('.discard button').first.click()
    details=p.locator('summary').filter(has_text='专注与小憩')
    if not details.evaluate('s=>s.parentNode.open'):details.click()
    value('minutes','17')
    p.select_option('[name=toy]','slime')
    p.select_option('[name=scene]',index=1)
    save()
    click('play:1')
    assert p.evaluate("lab.timer.running && lab.timer.s.task===1 && lab.timer.length===1020000 && lab.timer.s.dur[0]===25")
    p.click('#toyTab');p.click('[data-toy="cat"]')
    assert '晚自习' in p.inner_text('#toyBadge')
    shot('toy')
    p.evaluate("lab.timer.s.until=Date.now()-1;lab.timer.tick()")
    check("lab.timer.s.mode===1 && !!lab.book.db.rows[0].done")
    p.click('#proceed')
    check("lab.timer.running && document.querySelector('#name').textContent.includes('软泥')")
    shot('slime')
    p.evaluate("lab.timer.s.until=Date.now()-1;lab.timer.tick()")
    check("lab.timer.s.mode===0 && !lab.timer.s.task && document.querySelector('#app').dataset.view==='home'")
    p.click('#dismiss')
    assert len(db()['focus'])==len(db()['breaks'])==1
    assert db()['breaks'][0]['minutes']==5 and db()['breaks'][0]['toy']=='slime'
    p.click('#timeKey');click('type:forward')
    click('begin')
    check('lab.timer.running && lab.timer.forward')
    p.evaluate("lab.timer.s.since=Date.now()-23600")
    click('finishForward')
    assert db()['focus'][-1]['seconds'] in [23,24,25]
    p.click('#meTab');click('nav:4');shot('stats')
    with p.expect_download() as grab:click('exportStats')
    assert '晚自习' in grab.value.path().read_text('utf8')
    p.click('#meTab');click('settings')
    with p.expect_download() as backup:click('download')
    assert len(json.loads(backup.value.path().read_text('utf8'))['db']['rows'])==5
    click('cancel')
    p.reload()
    check('!!window.lab && lab.book.db.rows.length===5 && !lab.book.blocked')
    assert db()['queue']==[5,2,4]
    assert not errors,errors
    print('queue, overlap lanes, drag, schedule, task, pause, break toy, history, export and reload OK')
 except BaseException:
    shot('failure')
    print(p.evaluate("()=>[document.querySelector('#app').dataset.view,lab.planner.state,lab.timer.s,document.querySelector('.formError')?.innerText]"))
    raise
 finally:b.close()
