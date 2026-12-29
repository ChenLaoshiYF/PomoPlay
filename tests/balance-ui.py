from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s);p=attach(b,1440,900,True)
 p.set_default_timeout(5000)
 def sizes(pairs):
  return p.evaluate("""pairs=>pairs.map(pair=>{
   let [a,b]=pair.split('|').map(q=>document.querySelector(q)?.getBoundingClientRect())
   return a?.width&&b?.width?Math.round((a.x+a.width/2-b.x-b.width/2)*10)/10:null
 })""",pairs)
 for w,h in [(1440,900),(1024,720),(860,600),(768,1024),(420,900),(390,844),(360,880),(320,650),(915,412)]:
  p.set_viewport_size({'width':w,'height':h})
  p.wait_for_timeout(240)
  home=sizes(['#mainNav|#bar','#modes|#scene','#play|#scene','#edit|#scene','#short|#modes','#play svg|#play'])
  if w in [1440,860,390,320,915]:p.screenshot(path=VOID/f'homeui{w}.png')
  p.click('#planTab')
  p.wait_for_timeout(240)
  plan=sizes(['.pnav .blackplus|.pside','.pcover|.pbody','.pweek button:nth-child(4)|.pbody','.pgrid|.pbody'])
  if w<=760:
   offset=p.evaluate('''()=>{const el=document.querySelector('.pnav .blackplus'),a=el.getBoundingClientRect(),b=el.querySelector('svg').getBoundingClientRect();return [a.x+a.width/2-innerWidth/2,b.x+b.width/2-a.x-a.width/2,b.y+b.height/2-a.y-a.height/2]}''')
   assert max(map(abs,offset))<0.51,offset
  if w in [1440,390,320]:p.screenshot(path=VOID/f'planui{w}.png')
  p.locator('[data-do="nav:5"]:visible').first.click()
  p.wait_for_timeout(120)
  focus=sizes(['.begin|.pbody','.liveDial|.pbody','.focushead|.pbody','.presets button:nth-child(2)|.pbody'])
  p.locator('[data-do="nav:0"]:visible').first.click()
  p.locator('[data-do="exit"]:visible').first.click()
  print(w,home,plan,focus,flush=True)
 b.close()
