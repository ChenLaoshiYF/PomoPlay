from view import *
import time,traceback
def check(s):
 b=launch(s);p=attach(b,1130,778,True)
 errors=[]
 p.on('pageerror',lambda e:errors.append(e.message))
 p.on('console',lambda m:errors.append(m.text[:450]) if m.type=='error' else None)
 p.set_default_timeout(8000)
 print('runtime',p.evaluate("()=>[navigator.userAgent, lab.stage.renderer?.capabilities.isWebGL2]"))
 expected=p.evaluate('lab.toys.length')
 assert expected>=60 and p.locator('.card').count()==expected
 assert p.evaluate('lab.toys.every(t=>t.variants.length===3&&window.thumbnails[t.id])')
 assert p.evaluate('new Set(lab.toys.map(t=>t.id)).size===lab.toys.length')
 assert p.locator('#time').inner_text()=='25:00'
 p.locator('#play').click()
 p.click('#toyTab');p.locator('[data-toy=cat]').click()
 assert p.evaluate('lab.timer.running')
 p.locator('#like').click()
 p.locator('#filter button').nth(1).click()
 assert p.locator('.card').count()==1
 p.locator('#filter button').first.click()
 p.locator('#search').click()
 p.locator('#query input').fill('液压')
 assert p.locator('.card').count()==1
 p.locator('#endSearch').click()
 p.locator('#miniPlay').click()
 assert not p.evaluate('lab.timer.running')
 p.locator('#miniPlay').click()
 assert p.evaluate('lab.timer.running')
 p.reload();assert p.evaluate("!!window.lab");p.evaluate("lab.ready")
 assert p.evaluate("lab.timer.running && lab.prefs.faves.includes('cat')")
 p.click('#toyTab');p.locator('[data-toy=cat]').click();p.wait_for_timeout(260)
 ctr=p.locator('#viewport').bounding_box()
 x,y=ctr['x']+ctr['width']/2,ctr['y']+ctr['height']/2
 p.mouse.move(x,y)
 p.mouse.down();p.wait_for_timeout(250);p.mouse.move(x+68,y+32,steps=4)
 p.wait_for_timeout(250)
 energy=p.evaluate('lab.stage.toy.lattice.energy')
 print('pressed',energy)
 assert energy>.1
 p.screenshot(path=VOID/'pressed.png')
 p.mouse.up()
 p.locator('#reset').click()
 assert p.evaluate('lab.stage.toy.lattice.energy<.01')
 cdp=p.context.new_cdp_session(p)
 def touch(t,points):
  cdp.send('Input.dispatchTouchEvent',{'type':t,'touchPoints':[{'x':xx,'y':yy,'id':j+1} for j,(xx,yy) in enumerate(points)]})
 touch('touchStart',[(x-52,y),(x+52,y)]);touch('touchMove',[(x-120,y),(x+120,y)])
 p.wait_for_timeout(240)
 print('multi',p.evaluate('[lab.stage.hands.size,lab.stage.toy.lattice.energy]'))
 assert p.evaluate('lab.stage.hands.size===2')
 p.screenshot(path=VOID/'multitouch.png')
 touch('touchEnd',[])
 p.locator('#immersive').click()
 assert p.locator('#restore').is_visible()
 p.keyboard.press('Escape')
 assert not p.locator('#restore').is_visible()
 p.locator('#home').click()
 p.locator('#settings').click()
 p.locator('#vibrate').click()
 p.locator('#done').click()
 assert p.evaluate('!lab.prefs.vibrate')
 p.locator('#restart').click();p.locator('#accept').click()
 p.locator('#edit').click();p.locator('#dur0').fill('1');p.locator('#applyTime').click()
 assert p.locator('#time').inner_text()=='01:00'
 p.locator('#play').click()
 p.evaluate("lab.timer.s.until=Date.now()+450;lab.open(lab.toys[2])")
 p.wait_for_timeout(900)
 assert p.locator('#finish').is_visible() and p.evaluate('lab.timer.s.rounds===1 && lab.timer.s.mode===1')
 p.locator('#proceed').click();assert p.evaluate('lab.timer.running && lab.timer.s.mode===1')
 p.evaluate('lab.prefs.volume=0;lab.prefs.quality=1;lab.stage.paused=true')
 items=p.evaluate('lab.toys.map(o=>o.id)')
 result={}
 for id in items:
    r=p.evaluate('''id=>{
     const l=lab,e=l.stage,t=lab.toys.find(o=>o.id===id)
     const results=[]
     for(let i=0;i<t.variants.length;i++){
      l.prefs.types[id]=i;l.open(t);e.paused=true;e.size(274,274)
      const p={id:99,x:-.35,y:.17,px:-.35,py:.17,ox:-.35,oy:.17,vx:0,vy:0,start:performance.now(),time:performance.now(),pen:false,pressure:.5}
      e.hands.set(p.id,p);e.toy.down?.(p)
      for(let j=0;j<14;j++){
       p.px=p.x;p.py=p.y;p.x+=.069;p.y-=.048;p.vx=2.1;p.vy=-1.5
       e.toy.move?.(p)
       if(j%6===0)e.render(.029)
       else e.toy.tick?.(.029)
      }
      e.hands.clear();e.toy.up?.(p,false)
      for(let j=0;j<6;j++)e.toy.tick?.(.025)
      e.render(.025)
      const invalid=[]
      e.scene.traverse(o=>{if(o.geometry&&(!o.geometry.attributes.position.array.every(Number.isFinite)||!o.matrixWorld.elements.every(Number.isFinite)))invalid.push(o.name||o.id)})
      const a=document.createElement('canvas');a.width=a.height=48
      const c=a.getContext('2d');c.drawImage(e.canvas,0,0,48,48)
      const px=c.getImageData(0,0,48,48).data;let fill=0
      for(let j=3;j<px.length;j+=4)if(px[j])fill++
      results.push({v:i,invalid,fill,clock:l.timer.running,gpu:e.renderer?.info.memory.geometries})
     }
     return results
    }''',id)
    result[id]=r
    if any(x['invalid'] or x['fill']==0 or not x['clock'] for x in r):print('FAIL',id,r,flush=True)
    if len(result)%6==0:print('checked',len(result),id,len(errors),flush=True)
    (VOID/'regression.json').write_text(json.dumps({'items':result,'errors':errors},ensure_ascii=False,indent=2),encoding='utf8')
 assert len(result)==expected
 p.evaluate("lab.stage.paused=false;lab.open(null)")
 p.wait_for_timeout(200)
 print('FINAL',p.evaluate('()=>[lab.stage.renderer.info.memory,lab.timer.s.mode,lab.timer.running,lab.stage.hands.size]'),errors[:4],flush=True)
 b.close()
 assert not errors
 assert all(x['fill'] and not x['invalid'] and x['clock'] for r in result.values() for x in r)
if __name__=='__main__':
 with sync_playwright() as s:check(s)
