"""Verify anchors, paired keys, visible controls and navigation at real breakpoints."""
from view import launch,attach,sync_playwright,VOID
with sync_playwright() as s:
 b=launch(s);p=attach(b,1440,900,True)
 p.set_default_timeout(7500)
 failures=[]
 def centers(pairs):
  return p.evaluate("""pairs=>pairs.map(pair=>{
   let [a,b]=pair.split('|').map(q=>document.querySelector(q)?.getBoundingClientRect())
   return a?.width&&b?.width?Math.round((a.x+a.width/2-b.x-b.width/2)*10)/10:null
 })""",pairs)
 def verify(label,arr,tolerance=1.5):
  if any(v is None or abs(v)>tolerance for v in arr):failures.append((w,h,label,arr))
 for w,h in [(1440,900),(1024,720),(860,600),(768,1024),(420,900),(390,844),(360,880),(320,650),(915,412)]:
  p.set_viewport_size({'width':w,'height':h})
  p.wait_for_timeout(370)
  home=centers(['#mainNav|#bar','#modes|#clockBottom','#play|#clockBottom','#edit|#clockBottom','#modes button:nth-child(2)|#modes'])
  verify('timer',home)
  if w in [1440,860,390,320,915]:p.screenshot(path=VOID/f'homeui{w}.png')
  p.click('#planTab')
  p.wait_for_timeout(270)
  plan=centers(['#clockTab|#mainNav','.week button:nth-child(4)|.week','.pgrid|.week'])
  verify('plan',plan)
  if w<=760:
   offset=p.evaluate('''()=>{const el=document.querySelector('#clockTab'),a=el.getBoundingClientRect(),b=el.querySelector('svg').getBoundingClientRect();return [a.x+a.width/2-innerWidth/2,b.x+b.width/2-a.x-a.width/2]}''')
   verify('dock',offset,0.51)
  if w in [1440,390,320]:p.screenshot(path=VOID/f'planui{w}.png')
  p.click('#clockTab');p.click('#timeKey')
  p.wait_for_timeout(240)
  focus=centers(['#dial|.sessionBox','.sessionBox .tight|.sessionBox','.sessionBox .pick|.sessionBox'])
  verify('session',focus,2)
  p.click('#clockTab')
  print(w,home,plan,focus,flush=True)
 b.close()
 assert not failures,failures
