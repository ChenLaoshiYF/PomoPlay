"""Press, fold, spin, reverse and unfold without losing the selected material."""
from view import attach, launch, sync_playwright, VOID

with sync_playwright() as s:
    b = launch(s)
    p = attach(b, 390, 844, True)
    p.set_default_timeout(9000)
    errors = []
    p.on('pageerror', lambda error: errors.append(str(error)))
    js = p.evaluate

    def wait(condition):
        p.wait_for_function('()=>(' + condition + ')')

    def shot(key):
        p.screenshot(path=VOID / ('turn-' + key + '.png'))

    def targets():
        return js("""()=> {
            const buttons = [...document.querySelectorAll('#foldHUD button')].filter(b=>b.offsetWidth)
            const rects = buttons.map(b=>b.getBoundingClientRect())
            return rects.every(({x,y,width,height},i)=>{
                const hit=document.elementFromPoint(x+width/2,y+height/2)
                return buttons[i].contains(hit)&&x>=0&&x+width<=innerWidth&&(!i||x>=rects[i-1].right)
            })
        }""")

    try:
        js("""()=>{
          lab.prefs.volume=0
          lab.prefs.types.cat=2
          lab.open(lab.toys.find(t=>t.id==='cat'))
          lab.timer.toggle()
        }""")
        p.tap('#turnSoft')
        wait('lab.stage.toy.turns===1')
        assert js("""()=>{
          const t=lab.stage.toy
          const gesture=[{x:0,y:.13,z:.6,f:1,dx:.13,dy:.02}]
          for(let i=0;i<15;i++)t.lattice.update(1/120,gesture)
          const snapshot=new Float32Array(t.lattice.d)
          lab.desk.enter()
          const f=lab.desk.stage.toy
          return f.turns===1 && lab.desk.stage.variant===2 && f.lattice.energy>0 &&
             f.lattice!==t.lattice && f.lattice.d.every((v,i)=>v===snapshot[i]) &&
             f.lattice.dents.length===1 && !f.lattice.dents[0].hand
        }""")
        wait("document.querySelector('#foldTurn').offsetWidth>0")
        assert targets()
        shot('side')
        p.tap('#foldTurn')
        wait('lab.desk.stage.toy.turns===2')
        p.click('#foldTurn', modifiers=['Shift'])
        wait('lab.desk.stage.toy.turns===1')
        js("""()=>{ for(let i=0;i<3;i++) document.getElementById('foldTurn').click() }""")
        wait('lab.desk.stage.toy.turns===0 && !lab.desk.stage.toy.rotationState.left')
        shot('front')
        js("""()=>{
            document.getElementById('foldTurn').click()
            lab.desk.exit()
        }""")
        wait('lab.stage.toy.turns===1 && !lab.stage.toy.rotationState.left')
        assert js('lab.stage.variant===2 && lab.stage.toy.lattice.d.every(Number.isFinite)')
        js("lab.desk.enter()")
        for _ in range(4):
            p.tap('#foldShape')
            assert p.is_visible('#foldTurn')
            p.tap('#foldTurn')
            wait('lab.desk.stage.toy.turns===1')
        p.tap('#foldShape')
        assert not p.is_visible('#foldTurn')
        js('lab.desk.exit()')
        assert js('lab.stage.toy.turns===1 && lab.timer.running && lab.stage.variant===2')
        js('lab.prefs.gentle=true')
        p.tap('#turnSoft')
        wait('lab.stage.toy.turns===2')
        print('Fold and unfold mid-turn, soft state, colour, rapid clicks, reverse, reduced motion and 5 tactile toys OK')
        assert not errors, errors
    except Exception:
        shot('failure')
        raise
    finally:
        b.close()
