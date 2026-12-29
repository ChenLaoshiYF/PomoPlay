"""Hold the tongue by its tip, reverse, and cancel midway."""
from view import attach, launch, sync_playwright
with sync_playwright() as session:
    b = launch(session)
    p = attach(b, 390, 844, True)
    errors = []
    p.on('pageerror',lambda er: errors.append(str(er)))
    p.on('console', lambda msg: errors.append(msg.text[:240]) if msg.type=='error' else None)
    p.evaluate('lab.prefs.volume=0')
    stats = p.evaluate("""()=>{
      const e=lab.stage, output=[]
      for(let i=0;i<3;i++){
        lab.prefs.types.zip=i
        lab.open(lab.toys.find(t=>t.id==='zip'))
        e.paused=true
        const z=e.toy, initial=z.state().y
        const p={x:0,y:initial-.31,vx:0}
        z.down(p)
        z.tick(.016)
        if(z.state().y!==initial)throw Error('tongue jumped')
        const stops=[]
        for(let j=0;j<7;j++){
          p.x=.19*Math.sin(j)
          p.y=j%2?1.2:-1.5
          z.move(p)
          for(let n=0;n<20;n++)z.tick(1/45)
          const state=z.state()
          if(Math.abs(state.target-state.y)>.001) throw Error('lag')
          stops.push(state.y)
        }
        p.y=1.2
        z.move(p)
        z.tick(.011)
        z.up(p,true)
        const stop=z.state().y
        for(let k=0;k<130;k++)z.tick(.018)
        const result=z.state()
        if(!Number.isFinite(result.tilt)||Math.abs(stop-result.y)>.001||result.held||Math.abs(result.tilt)>.002)throw Error('cancel')
        e.render(.016)
        output.push({mode:i,closed:Math.max(...stops),open:Math.min(...stops),tilt:result.tilt})
      }
      return output
    }""")
    print(stats, errors)
    assert not errors
    b.close()
