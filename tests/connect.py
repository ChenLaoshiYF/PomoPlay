"""Walk the mobile application via its touch surface and file chooser."""
from view import attach,launch,sync_playwright,VOID
from datetime import date,timedelta

with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(4500)
 errors=[]
 p.on("pageerror",lambda e:errors.append(str(e)))
 p.on("console",lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
 def click(a):
    p.locator('[data-do="'+a+'"]:visible').first.tap()
 def fill(name,v):
    p.locator('.psheet [name="'+name+'"]').fill(v)
 def save():
    p.tap('.psheet .foot [type=submit]')
    p.wait_for_selector('.psheet',state='hidden',timeout=2000)
 def shot(k):
    p.wait_for_timeout(250)
    p.screenshot(path=VOID/('connect-'+k+'.png'))
 def wait(expr):
    for _ in range(90):
       if p.evaluate(expr):return
       p.wait_for_timeout(70)
    raise AssertionError(expr)
 def count():
    return p.evaluate('lab.book.db.rows.length')
 def last():
    return p.evaluate('lab.book.db.rows.at(-1)')
 def summary():
    return p.inner_text('.psheet .schedulePreview')
 try:
    p.tap('#taskBadge')
    fill('title','流体力学 · 复习例题')
    fill('time','23:10')
    p.check('[name=midnight]')
    p.locator('.psheet summary').filter(has_text='专注与小憩').tap()
    fill('minutes','13')
    save()
    assert last()['end']=='24:00' and p.evaluate('lab.timer.length===780000&&lab.timer.s.task===1')
    assert '流体力学' in p.inner_text('#taskBadge')
    p.tap('#play')
    wait('lab.timer.running')
    end=p.evaluate('lab.timer.s.until')
    shot('bound')
    p.tap('#calTab')
    click('ical')
    with p.expect_download() as grab:click('exportICS')
    data=grab.value.path().read_bytes()
    tomorrow=date.fromisoformat(last()['day'])+timedelta(days=1)
    assert ('DTEND:'+tomorrow.strftime('%Y%m%d')+'T000000').encode() in data
    lines=['BEGIN:VCALENDAR','VERSION:2.0','BEGIN:VEVENT','UID:t1','DTSTART:'+tomorrow.strftime('%Y%m%d')+'T100000',
           'DURATION:PT50M','RRULE:FREQ=DAILY;COUNT=4','SUMMARY:课程讨论','BEGIN:VALARM',
           'TRIGGER:-PT12M','ACTION:DISPLAY','DESCRIPTION:准备','END:VALARM','END:VEVENT',
           'BEGIN:VEVENT','SUMMARY:日记 <strong>文字</strong>','DTSTART;VALUE=DATE:'+tomorrow.strftime('%Y%m%d'),
           'END:VEVENT','END:VCALENDAR']
    source='\r\n'.join(lines)+'\r\n'
    fill('ics','123')
    assert '完整' in summary()
    fill('ics',source)
    assert '将添加 5 项' in summary() and '<strong>' in summary()
    assert p.locator('.schedulePreview strong').count()==0
    p.uncheck('[name=expand]')
    assert '将添加 1 项' in summary()
    p.check('[name=expand]')
    fill('through',(tomorrow+timedelta(days=1)).isoformat())
    assert '将添加 3 项' in summary()
    p.locator('.schedulePreview').scroll_into_view_if_needed()
    shot('import')
    save()
    assert count()==4 and p.evaluate("lab.book.db.rows[1].lead===12 && lab.book.db.rows[1].end==='10:50'")
    click('ical')
    p.locator('input[name=calendar]').set_input_files(dict(name='tomorrow.ics',mimeType='text/calendar',buffer=source.encode()))
    wait("document.querySelector('.schedulePreview').textContent.includes('将添加 2 项')")
    assert '重复 3' in summary(),summary()
    save()
    assert count()==6
    click('ical')
    p.locator('input[name=calendar]').set_input_files(dict(name='same.ics',mimeType='text/calendar',buffer=data))
    wait("document.querySelector('.schedulePreview').textContent.includes('将添加 0 项')")
    assert count()==6
    click('cancel')
    if p.is_visible('.discard'):p.locator('.discard button').last.tap()
    p.tap('#meTab');click('nav:4');click('mode:2')
    graph=p.locator('.focusPlot input')
    graph.press('End')
    assert graph.input_value()==graph.get_attribute('max')
    assert p.get_by_label('下一个数据点').is_disabled()
    p.get_by_label('上一个数据点').tap()
    assert int(graph.input_value())==int(graph.get_attribute('max'))-1
    p.get_by_label('下一个数据点').tap()
    wanted=p.locator('.inspectPeriod').get_attribute('data-do').split(':')[1]
    p.tap('.inspectPeriod')
    assert p.evaluate('lab.planner.state.sub[4]')==0 and p.evaluate('lab.planner.state.day')==wanted
    shot('details')
    p.tap('#clockTab')
    assert p.evaluate('lab.timer.s.until')==end and p.evaluate('lab.timer.running&&lab.timer.s.task===1')
    p.tap('#play')
    wait('!lab.timer.running')
    left=p.evaluate('lab.timer.s.left')
    p.reload()
    wait('!!window.lab && lab.book.db.rows.length===6')
    assert p.evaluate('lab.timer.s.left')==left
    assert p.evaluate('lab.timer.s.task===1 && !lab.timer.running')
    assert not errors,errors
    print('New task, timer, midnight, real ICS export/preview/import, dedup, chart and persistence passed')
 except BaseException:
    shot('error')
    print('Rows',count(),'errors',errors,p.evaluate("document.querySelector('.formError')?.innerText"))
    raise
 finally:b.close()
