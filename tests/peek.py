"""Cover mobile focus, the upcoming swipe rail, the break shelf and the dock together."""
from view import VOID, attach, launch, sync_playwright
with sync_playwright() as s:
    b=launch(s)
    p=attach(b,360,708,True)
    p.set_default_timeout(11000)
    js=p.evaluate
    errors=[]
    p.on("pageerror",lambda e:errors.append(str(e)))
    def position(n):
        p.wait_for_function("n=>document.getElementById('peekNumber').textContent.startsWith(n+' / ')",arg=n)
        p.wait_for_timeout(270)
    try:
        js("""()=>{lab.prefs.volume=0;lab.book.edit(()=>{
             for(let j=0;j<13;j++)lab.book.add({title:'把书架上那本有关星星的随笔读完第 '+(j+1)+' 章，然后记录读书手记和要点',steps:['整理笔记','回顾'],tag:'读书',time:'15:00',end:'15:50',target:4})
        });lab.open(null)}""")
        position(1)
        p.tap('[data-do="slide:-1"]')
        position(12)
        p.tap('[data-do="slide:1"]');p.tap('[data-do="slide:1"]')
        position(2)
        js("document.querySelector('.peekRoll').scrollBy({left:document.querySelector('.peekRoll').clientWidth,behavior:'instant'})")
        position(3)
        p.tap('#peek [data-do="play:3"]')
        p.wait_for_function("lab.timer.running && lab.timer.s.task===3")
        position(3)
        for w,h in [(320,568),(320,625),(360,708),(360,720),(375,761),(390,800),(393,852),(412,895),(430,932),(480,960),(600,800),(768,1024)]:
            p.set_viewport_size(dict(width=w,height=h))
            p.wait_for_timeout(320)
            result=js("""()=>{const box=x=>document.querySelector(x).getBoundingClientRect(),
                hit=x=>{const a=box(x),e=document.elementFromPoint(a.x+a.width/2,a.y+a.height/2);return !!e?.closest(x)},
                roll=document.querySelector('.peekRoll');
                return [box('#mainNav').y>=box('#peek .breakStrip').bottom,box('#badgeStrip').bottom<=box('#time').top+1,
                    box('#time').bottom<=box('#timerActions').y+1,
                    box('#peek .peekBody').right>=box('#peek .peekBody>button:last-child').right-.5,
                    hit('#peek .toyPick'),hit('#peek .breakChoice'),hit('#jot'),hit('#play'),hit('#peek [data-do="play:3"]'),
                    Math.round(roll.scrollLeft/roll.clientWidth)===2]}""")
            if w in [320,390] or not all(result):p.screenshot(path=VOID/('rail%d.png'%h))
            assert all(result),(w,h,result)
        p.tap('.peekTitle')
        p.wait_for_selector('#captureText')
        assert js("lab.planner.state.page===0&&lab.timer.running&&lab.timer.s.task===3")
        assert not errors, errors
        print('12 portrait viewports, rapid taps, wrapping, scrolling, opening a task and day, toy shelf and timer hit targets OK')
    except Exception:
        p.screenshot(path=VOID/'peek-error.png')
        print(js("[lab.timer.s.task,document.querySelector('#peek')?.innerText.slice(0,220)]"),errors)
        raise
    finally:
        b.close()
