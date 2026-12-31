from view import *
def test(b):
 p=attach(b,1370,889,True)
 errors=[]
 p.on('pageerror',lambda ex:errors.append(str(ex)[:410]))
 p.on('console',lambda msg:errors.append(msg.text[:310]) if msg.type=='error' else None)
 p.set_default_timeout(14000)
 click=p.click
 js=p.evaluate
 def wait(text):
  for n in range(200):
   if js(text):return
   p.wait_for_timeout(70)
  raise RuntimeError(text,errors[:4])
 def tab(i):click(f'[data-sky="{i}"]')
 def range_(s,v):
  p.locator(s).evaluate("(x,v)=>{x.value=v;x.dispatchEvent(new Event('input',{bubbles:true}));x.dispatchEvent(new Event('change',{bubbles:true}))}",v)
 assert js('!lab.world.mix.playing && !lab.sound.ctx')
 click('#skyOpen')
 assert p.locator('.landGrid button').count()==6
 assert p.locator('.landColors button').count()==6
 for v in ['dawn','bamboo','glow','camp','hearth','field','jade','paper','harbor','dawn']:
  click(f'[data-view="{v}"]')
  assert js('lab.world.land.current.id')==v
  if v in ['dawn','bamboo','glow','camp','hearth','field']:
   wait('lab.world.land.photo.firstChild.firstChild.naturalWidth>0')
 assert js('!lab.world.mix.playing')
 range_('#skyDim',21);range_('#skyBlur',33)
 click('#skyWeather')
 assert js('lab.world.land.canvas.hidden')
 click('#skyWeather');click('#skyLink')
 click('[data-view="camp"]')
 assert js('!!lab.world.mix.levels.birds')
 click('#skyLink')
 assert js('!!lab.world.mix.levels.fire')
 p.locator('#photoFile').set_input_files(P/'assets/icon.png')
 wait("lab.world.land.current.id==='local'")
 p.reload()
 wait("!!window.lab && lab.world.land.current.id==='local'")
 click('#skyOpen');click('#erasePhoto')
 wait("!lab.world.land.local")
 click('[data-view="hearth"]')
 tab(1)
 assert p.locator('[data-layer]').count()==16
 click('#emptyBed')
 if not js("!!(window.AudioContext||window.webkitAudioContext)"):
  click('[data-layer="white"] button')
  assert not js('lab.world.mix.playing')
  assert not errors,errors
  print('Photo re-open OK; audio tests unavailable in this browser build (Web Audio disabled)')
  p.close()
  return
 click('[data-layer="white"] button')
 wait('lab.world.mix.active.size===1')
 assert js("lab.world.mix.active.get('white').node.loop")
 range_('[data-layer="white"] input',32)
 assert js('lab.world.mix.levels.white')==.32
 ids=js("Array.from(document.querySelectorAll('[data-layer]')).map(x=>x.dataset.layer)")
 # Switch during decodes, then request all 16 in one batch.
 js("""keys=>{
 const mix=lab.world.mix
 mix.select({train:.42,stream:.8,rain:.54},true)
 mix.select({desk:.6},true)
 mix.select(Object.fromEntries(keys.map(k=>[k,.27])),true)
 }""",ids)
 wait('!lab.world.mix.loading.size')
 assert js('lab.world.mix.active.size')==16,js('Array.from(lab.world.mix.failed)')
 loops=js("""()=>Array.from(lab.world.mix.active,([id,q])=>{
 const a=q.node.buffer
 let energy=0,jump=0,hi=0
 for(let ch=0;ch<a.numberOfChannels;ch++){
  const d=a.getChannelData(ch)
  let power=0
  for(let j=1;j<d.length;j++){
   power+=d[j]*d[j]
   hi=Math.max(hi,Math.abs(d[j]-d[j-1]))
  }
  energy=Math.max(energy,Math.sqrt(power/d.length))
  jump=Math.max(jump,Math.abs(d[0]-d[d.length-1]))
 }
 return [id,a.duration,energy,jump,hi]
 })""")
 print('Loops',len(loops),'minimum length',round(min(x[1] for x in loops),2),'max seam / peak adjacent delta',round(max(x[3]/x[4] for x in loops),3))
 for name,seconds,power,delta,hi in loops:
  assert seconds>=10 and .011<power<.101 and delta<=hi,(name,seconds,power,delta,hi)
 click('#emptyBed');assert js('!lab.world.mix.playing&&lab.world.mix.active.size===0&&lab.world.mix.cache.size<=3')
 for name in ['pink','stream','birds']:click(f'[data-layer="{name}"] button')
 wait('lab.world.mix.active.size===3')
 tab(2);range_('#fxLevel',74);range_('#fx_putty',135)
 assert abs(js('lab.prefs.mix.putty')-1.35)<.001
 for el in p.locator('[data-try]').all():el.click()
 click('#volume');assert js('lab.prefs.volume===0')
 click('#volume')
 tab(3);assert p.locator('.mixPresets button').count()==8
 p.fill('#newCombo input','<b>雨林测试</b>')
 click('#newComboBtn')
 assert p.locator('.recall b').inner_text()=='<b>雨林测试</b>'
 click('[data-preset="1"]');assert js("lab.world.land.current.id==='glow'")
 click('#shareSettings summary')
 click('#copyCombo')
 stored=p.input_value('#comboText')
 assert stored.startswith('PP3-') and len(stored)==46
 click('.recall')
 wait("lab.world.land.current.id==='hearth'&&lab.world.mix.active.size===3")
 click('#importCombo');assert js("lab.world.land.current.id==='glow'")
 click('.recall')
 click('#skyDone')
 p.reload();wait('!!window.lab')
 assert js("!lab.world.mix.playing&&lab.prefs.combos.length===1&&lab.prefs.effects===.74")
 click('#skyOpen');tab(3);click('.recall');click('#delCombo0');click('#delCombo0')
 assert js('!lab.prefs.combos.length')
 tab(1)
 click('#skyFollow');click('#skyPlay')
 click('#play');wait('lab.world.mix.playing && lab.timer.running')
 click('#skyDone');click('#toyTab');click('[data-toy=slime]')
 wait('lab.world.mix.active.size===3')
 box=p.locator('#viewport').bounding_box()
 p.mouse.move(box['x']+box['width']/2,box['y']+box['height']/2)
 p.mouse.down()
 p.wait_for_timeout(450)
 assert js('lab.world.mix.ducked && lab.world.mix.attenuate.gain.value<.7')
 p.mouse.up();p.wait_for_timeout(660)
 assert js('!lab.world.mix.ducked && lab.world.mix.attenuate.gain.value>.9')
 click('#miniPlay')
 assert js('!lab.world.mix.playing&&!lab.timer.running')
 click('#miniPlay');click('#openDesk')
 assert js('lab.world.mix.playing&&lab.timer.running')
 click('#skyOpen');tab(1);p.select_option('#sleepBed','1')
 assert js("lab.world.mix.until>Date.now()+54000")
 js("lab.world.mix.until=Date.now()+1050;lab.world.mix.setFade()")
 wait('!lab.world.mix.playing')
 assert js('lab.timer.running')
 click('#skyPlay')
 js("lab.timer.s.until=Date.now()+850;lab.world.mix.setFade()")
 wait('!!lab.timer.s.pending')
 assert js('!lab.world.mix.playing')
 click('#dismiss');click('#skyDone');click('#home')
 click('#landOnly');click('#vistaPlay')
 assert js('lab.world.mix.playing && lab.stage.paused')
 click('#vistaTune');p.keyboard.press('Escape');click('#leaveVista')
 assert js('!lab.stage.paused')
 click('#toyTab');click('[data-toy=steam]')
 before=js('lab.stage.toy.clearSample()')
 p.locator('#viewport').click()
 assert js('lab.stage.toy.clearSample()')<.2*before
 click('[data-toy=globe]');p.locator('#viewport').click()
 assert js("lab.stage.toy.flakes.some(q=>q.dy>.3)")
 click('#home')
 p.set_viewport_size({'width':372,'height':740})
 p.tap('#skyOpen');p.tap('[data-view=glow]');p.tap('[data-sky="1"]');p.tap('[data-layer=white] button')
 assert js('!!lab.world.mix.levels.white')
 js('window.PomoBack()')
 assert js('!lab.world.opened&&!lab.stage.paused')
 print('Photo slot, saved mixes, master, sleep, clock, interaction and touch OK')
 assert not errors,errors[:4]
 p.close()
if __name__=='__main__':
 with sync_playwright() as s:
  b=launch(s)
  test(b)
  b.close()
