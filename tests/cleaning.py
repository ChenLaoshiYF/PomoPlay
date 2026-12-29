"""Exercise cancellation, multi-contact and uninterrupted diagonal strokes."""
from view import attach, launch, sync_playwright
with sync_playwright() as session:
    browser = launch(session)
    p = attach(browser, 880, 710, True)
    errors = []
    p.on('pageerror', lambda er: errors.append(str(er)))
    p.on('console', lambda msg: errors.append(msg.text[:210]) if msg.type == 'error' else None)
    for toy in ['roller', 'fog', 'carpet']:
        result = p.evaluate("""id=>{
          const e=lab.stage, results=[]
          lab.prefs.volume=0
          for(let v=0;v<3;v++){
            lab.prefs.types[id]=v
            lab.open(lab.toys.find(t=>t.id===id))
            e.paused=true
            const t=e.toy
            const start=(x,y)=>{
              const p={x,y,px:x,py:y,pressure:.4}
              t.down(p)
              return p
            }
            function move(p,x,y){p.px=p.x;p.py=p.y;p.x=x;p.y=y;t.move(p)}
            const a=start(-.94,-.8), b=start(.8,.94)
            move(a,.89,.87);move(b,-.8,-.9)
            if(t.state().contacts!==2)throw Error('second contact missing')
            const before=t.state().count
            t.up(a,true)
            if(t.state().contacts!==1)throw Error('cancel')
            t.up(b,false)
            for(let f=0;f<11;f++)e.render(1/60)
            if(t.state().contacts!==0)throw Error('tool stranded')
            const h=start(-1.03,-1.03)
            for(let n=0;n<14;n++){
              const y=-1.03+n*.158
              move(h,n%2?1.03:-1.03,y);move(h,n%2?-1.03:1.03,y)
            }
            t.up(h,false)
            e.render(.02)
            if(!t.state().done||before<470)throw Error(id+' insufficient coverage '+JSON.stringify(t.state()))
            results.push([v,before,t.state().count])
          }
          return results
        }""", toy)
        print(toy, result)
    assert not errors, errors
    browser.close()
