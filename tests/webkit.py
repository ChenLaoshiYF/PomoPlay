from view import *
with sync_playwright() as s:
 b=s.webkit.launch()
 p=attach(b,1194,768)
 errors=[]
 p.on('pageerror',lambda err:errors.append(str(err)[:350]))
 p.set_default_timeout(10000)
 print('Engine',p.evaluate('[navigator.userAgent,!!lab.stage.renderer]'))
 assert p.locator('#time').inner_text()=='25:00'
 p.wait_for_timeout(500)
 p.screenshot(path=VOID/'webkit-clock.png')
 p.locator('#play').click()
 p.click('#toyTab');p.locator('[data-toy=cat]').click()
 p.wait_for_timeout(480)
 assert p.evaluate('lab.timer.running')
 a=p.locator('#viewport').bounding_box()
 x=a['x']+a['width']*.5;y=a['y']+a['height']*.5
 p.mouse.move(x,y)
 p.mouse.down()
 p.mouse.move(x+48,y+62,steps=4)
 p.wait_for_timeout(290)
 assert p.evaluate('lab.stage.toy.lattice.energy >.05')
 p.screenshot(path=VOID/'webkit-pressed.png')
 p.mouse.up()
 p.locator('#home').click()
 p.click('#toyTab');p.locator('[data-toy=pop]').click()
 assert p.evaluate('lab.timer.running')
 p.locator('#miniPlay').click()
 assert not p.evaluate('lab.timer.running')
 p.wait_for_timeout(500)
 n=p.evaluate('lab.toys.length')
 print('Catalog',n,p.evaluate('document.getElementById("toClock").textContent'))
 p.evaluate('lab.stage.paused=true')
 for id in p.evaluate('lab.toys.map(t=>t.id)'):
  assert p.evaluate("""id=>{
  const e=lab.stage;lab.prefs.quality=1;lab.open(lab.toys.find(t=>t.id===id));e.paused=true;e.size(180,180);e.render(.016)
  const test=document.createElement("canvas");test.width=test.height=48
  const g=test.getContext('2d');g.drawImage(e.canvas,0,0,48,48)
  return g.getImageData(0,0,48,48).data.some(x=>x)
  }""",id),id
 print('Studio',p.evaluate("""()=>{const e=lab.stage;lab.bench.open('duck');e.paused=true;e.size(310,310);e.render(.016);return e.toy.batch.n}"""))
 print('WebKit visible toy surfaces',n,'errors',errors)
 assert not errors
 b.close()
