"""Regression for the mixer creating a second, unintended desktop grid row."""
from view import launch, attach, sync_playwright, VOID

with sync_playwright() as playwright:
    browser = launch(playwright)
    p = attach(browser, 1440, 900, True)
    p.set_default_timeout(6500)
    errors = []
    p.on('pageerror', lambda exc: errors.append(str(exc)))
    js = p.evaluate
    p.click('#play')
    js("""()=>{
        lab.book.edit(()=>{for(let i=0;i<22;i++)lab.book.add({title:'桌面排程 '+i,q:0})})
        lab.open(null)
    }""")
    p.fill('#captureText', '明晚带伞 #生活')
    saved = js("""()=>{
        let box=[...document.querySelectorAll('#planner *')].find(el=>
            getComputedStyle(el).overflowY==='auto'&&el.scrollHeight>el.clientHeight+50)
        if(!box)throw Error('Missing scroll area')
        window.box=box
        box.scrollTop=84
        return box.scrollTop
    }""")
    try:
        def check(label, mobile=False):
            p.wait_for_timeout(200)
            state=js("""()=>{
             const q=id=>document.getElementById(id), box=id=>q(id).getBoundingClientRect()
             const e=box('environment'), s=box('scene'), m=document.querySelector('main').getBoundingClientRect()
             return {
               role:q('environment').getAttribute('role'), plan:q('planner').offsetWidth,
               mask:q('skyMask').hidden,
               outside:['scene','planner','peek','bar','catalog'].map(id=>q(id).inert),
               near:e.left>=s.right-1&&Math.abs(e.top-s.top)<2,
               height:e.height, scene:s.height, full:m.height,
               fits:e.top>=-1&&e.bottom<=innerHeight+1&&e.right<=innerWidth+1&&e.left>=-1,
               body:q('skyBody').clientHeight
             }
            }""")
            assert state['fits'] and state['body']>20, (label, state)
            if mobile:
                assert state['role']=='dialog' and all(state['outside']) and not state['mask'],(label,state)
            else:
                assert state['role']=='complementary' and not any(state['outside']) and state['mask'],(label,state)
                assert state['near'] and not state['plan'],(label,state)
                assert min(state['height'],state['scene'])>=state['full']-2,(label,state)
            print(label, round(state['height']),round(state['full']),state['role'],flush=True)

        p.click('#skyOpen')
        check('home')
        for i in range(4):
            p.click('[data-sky="'+str(i)+'"]')
            check('mix '+str(i))
            if i==1:
                assert p.locator('[data-layer]').count()==16
                p.screenshot(path=VOID/'mix-wide7.png')
                p.click('[data-layer=white] button')
        p.click('#skyDone')
        assert p.input_value('#captureText')=='明晚带伞 #生活'
        assert js("box.isConnected&&box.scrollTop")==saved
        for tab in ['planTab','calTab','meTab','clockTab','toyTab']:
            p.click('#'+tab)
            p.click('#skyOpen')
            check(tab)
            p.click('#skyDone')
        p.click('#clockTab')
        js("lab.bench.open('duck')")
        p.click('#skyOpen')
        check('studio')
        p.click('#skyDone')
        assert p.is_visible('#workPanel')
        p.click('#toClock')
        p.click('#skyOpen')
        for w,h in [(1024,755),(860,546),(859,690),(390,844),(915,430),(1440,900)]:
            p.set_viewport_size({'width':w,'height':h})
            check(str(w),w<860 or h<=545)
        p.click('#calTab')
        assert p.is_hidden('#environment') and p.is_visible('#planner')
        p.set_viewport_size({'width':390,'height':844})
        p.click('#skyOpen')
        check('calendar phone',True)
        p.click('#skyDone')
        assert js("lab.stage.paused && lab.timer.running && !document.getElementById('planner').inert")
        assert not errors,errors
        print('Planner scroll, draft, count, playback controls and inert state OK')
    except Exception:
        p.screenshot(path=VOID/'mix-error7.png')
        raise
    finally:
        browser.close()
