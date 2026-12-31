"""Drive an actual 0.6 standalone bundle and upgrade the same isolated origin.

Argument 1 can be the old PomoPlay.html from release v0.6.0.
"""
from view import launch,sync_playwright,VOID,P
from pathlib import Path
import sys,json
old=Path(sys.argv[1]) if len(sys.argv)>1 else P.parents[1]/'outputs/PomoPlay-0.6.0/PomoPlay.html'
new=P/'dist/index.html'
if not old.is_file():
    raise SystemExit('Pass PomoPlay.html from v0.6.0 as the first argument to tests/upgrade.py')
url='https://pomoplay.invalid/index.html#lab'
with sync_playwright() as s:
 b=launch(s);ctx=b.new_context(viewport={'width':1330,'height':856},has_touch=True)
 ctx.set_default_timeout(11000)
 build=old
 errors=[]
 def route(r):
    if r.request.url.split('#')[0].endswith('index.html'):r.fulfill(path=str(build),content_type='text/html;charset=utf-8')
    else:r.abort()
 ctx.route('**/*',route)
 def connect(p):
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url);p.wait_for_selector('#planTab')
    p.evaluate('lab.ready')
 def wait(check):
    for _ in range(110):
        if check():return
        p.wait_for_timeout(80)
    raise AssertionError('did not receive storage change')
 def action(p,a):
    p.locator('[data-do="'+a+'"]:visible').first.click()
 def save(p):p.locator('form .foot button.selected').click()
 p=ctx.new_page()
 try:
    connect(p)
    p.click('#planTab')
    for i,title in enumerate(['继承任务 A','保留专注进度','已删除计划']):
       action(p,'add:'+str(i))
       p.locator('form [name=title]').fill(title)
       if not i:
          p.locator('[name=steps]').fill('检查材料\n更新日志')
          p.locator('[name=time]').fill('15:30')
          p.select_option('[name=repeat]',label='每天')
       save(p)
    action(p,'step:1:0')
    action(p,'play:1')
    p.evaluate("lab.timer.s.until=Date.now()-1;lab.timer.tick()")
    p.click('#planTab');action(p,'done:1')
    action(p,'edit:3');action(p,'trash:3')
    p.evaluate("lab.timer.reset(0);lab.timer.set(23,0);lab.timer.s.task=2;lab.timer.s.dur=[23,7,19];lab.timer.s.left=828000;lab.timer.s.pending=null;lab.timer.save()")
    fields="['pomoplay.plans1','pomoplay.timer1'].map(k=>localStorage.getItem(k))"
    baseline=p.evaluate(fields)
    assert json.loads(baseline[1])['mode']==0
    assert p.evaluate('!lab.timer.running && lab.timer.remaining===828000')
    print('Old bundle rows, focus',len(json.loads(baseline[0])['rows']),len(json.loads(baseline[0])['focus']))
    build=new;p.reload();p.wait_for_selector('#planTab')
    info=p.evaluate("()=>[lab.book.migrated,lab.book.problem,lab.timer.s.dur,lab.timer.remaining,lab.timer.s.task,lab.book.db.rows.length,lab.book.db.focus.length]")
    assert info==[True,'',[23,7,19],828000,2,4,1],info
    assert p.evaluate('lab.book.db.rows[0].checks[0]===0 && lab.book.db.rows[2].trash')
    p.click('#play');p.click('#play')
    assert p.evaluate('lab.timer.remaining<828000 && lab.timer.remaining>800000')
    assert p.evaluate(fields)==baseline
    p.screenshot(path=VOID/'upgrade-home.png')
    p.click('#planTab')
    action(p,'edit:2');p.fill('.psheet [name=title]','先保存这一行')
    q=ctx.new_page();connect(q)
    assert not q.evaluate('lab.book.blocked')
    q.click('#play')
    wait(lambda:p.evaluate('lab.timer.running'))
    assert not p.evaluate('!!document.querySelector("form[data-stale]")')
    save(p)
    wait(lambda:q.evaluate('lab.book.db.rows[1].title==="先保存这一行"'))
    print('Timer change from the other window preserves a local editor')
    action(p,'edit:2');p.fill('.psheet [name=title]','保留草稿，不覆盖')
    q.click('#planTab');action(q,'edit:2')
    q.fill('.psheet [name=title]','另一窗口的新内容');save(q)
    p.wait_for_selector('form[data-stale]')
    p.click('form[data-stale] .foot button.subtle')
    assert '保留草稿，不覆盖' in p.input_value('.formError textarea')
    p.screenshot(path=VOID/'upgrade-stale.png')
    assert p.is_disabled('form[data-stale] [type=submit]')
    action(p,'cancel');p.click('.discard button:last-child')
    p.reload();p.wait_for_selector('#planTab')
    assert p.evaluate('lab.book.db.rows[1].title==="另一窗口的新内容" && lab.timer.running')
    assert p.evaluate(fields)==baseline
    print('Real 0.6 upgrade incl. paused active task, repeating tasks, recycle bin, previous focus, two-tab conflicts and recovery OK')
    q.close()
    for mode,remaining in [(1,313000),(2,1007000)]:
       build=old
       p.reload();p.wait_for_selector('#planTab')
       p.evaluate('''([mode,r])=>{
         localStorage.removeItem("pomoplay.workspace2")
         lab.timer.reset(mode);lab.timer.s.left=r;lab.timer.save()
       }''',[mode,remaining])
       assert p.evaluate('lab.timer.remaining')==remaining
       keys=p.evaluate(fields)
       build=new
       p.reload();p.wait_for_selector('#planTab')
       assert p.evaluate('()=>[lab.timer.s.mode,lab.timer.remaining,lab.timer.running]')==[mode,remaining,False]
       assert p.evaluate(fields)==keys
       print('Old paused mode',mode,'preserved',remaining,'ms')
    assert not errors,errors
 finally:
    b.close()
