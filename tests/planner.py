from view import attach, launch, sync_playwright, VOID
with sync_playwright() as s:
    b=launch(s)
    p=attach(b,1360,850,True)
    p.set_default_timeout(4500)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def click(a):
        try:p.locator('[data-do="'+a+'"]:visible').first.click()
        except Exception:
            p.screenshot(path=VOID/'planner-fail.png')
            print('hit',a,p.evaluate('''a=>Array.from(document.querySelectorAll('#planner [data-do]')).filter(b=>b.dataset.do===a).map(b=>{const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.x+r.width/2,r.y+r.height/2);return [r.toJSON(),t?.outerHTML.slice(0,100),document.querySelector('.pbody').scrollTop,document.querySelector('#app').inert]})''',a))
            raise
    def fill(name,value):
        p.locator('form [name="'+name+'"]').fill(value)
    def submit():
        p.locator('form .foot button.selected').click()
    def snap(n):
        p.screenshot(path=VOID/('plans'+n+'.png'))
    p.click('#planTab')
    for i,title in enumerate(['修改实验报告','读书半小时','取快递','去公园散步']):
        click('add:'+str(i))
        fill('title',title)
        if not i:
            fill('steps','检查数据\n补齐插图')
            fill('time','15:30')
            p.locator('summary').filter(has_text='重复与提醒').click()
            p.select_option('[name=repeat]',label='每天')
        submit()
    click('step:1:0')
    snap('pc')
    for w in [320,360,390,768,1024]:
        p.set_viewport_size({'width':w,'height':800})
        assert p.evaluate("document.querySelector('.pbody').scrollWidth<=document.querySelector('.pbody').clientWidth+1")
        if w==390:snap('phone')
        p.click('#clockTab')
        print(w,p.evaluate("document.querySelector('#bar').scrollWidth-document.querySelector('#bar').clientWidth"))
        p.click('#planTab')
    p.set_viewport_size({'width':1360,'height':850})
    click('play:1')
    assert p.evaluate("lab.timer.running && lab.timer.s.task===1")
    p.evaluate("lab.timer.s.until=Date.now()-1;lab.timer.tick()")
    p.click('#planTab')
    click('done:1')
    click('done:1')
    click('done:1')
    def db():return p.evaluate("JSON.parse(localStorage.getItem('pomoplay.workspace2')).db")
    assert len(db()['rows'])==5 and db()['focus'][0]['id']==1
    click('edit:2')
    click('trash:2')
    click('filters');click('filter:5')
    click('restore:2')
    for i,n in enumerate([3,4,3,2,4]):
        if i==0:p.click('#planTab')
        elif i==1:p.click('#calTab')
        else:
            p.click('#meTab')
            click('nav:'+str(i))
        for j in range(n):
            click('mode:'+str(j))
            if i in [2,3]:
                click('add')
                fill('title','测试 <html> & '+str(j))
                submit()
    click('mode:0')
    click('record:0')
    fill('min','32')
    submit()
    assert db()['focus'][0]['minutes']==32
    p.click('#meTab');click('settings')
    p.check('[name=restore]')
    submit()
    assert len(db()['rows'])==10
    p.reload()
    p.click('#planTab')
    assert p.locator('.quad [data-row]').count()==4
    assert not errors,errors
    b.close()
    print('planner ok')
