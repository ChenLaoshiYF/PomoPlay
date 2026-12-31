"""Website heads, live models, keyboard, gallery and fold seam smoke checks."""
from view import launch,sync_playwright,P,VOID
import os,sys
from pathlib import Path
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
server=None
if len(sys.argv)>1:url=sys.argv[1]
else:
 class Handler(SimpleHTTPRequestHandler):
    def log_message(self,*args):pass
 server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(P/'dist/site')))
 Thread(target=server.serve_forever,daemon=True).start()
 url='http://127.0.0.1:%d/'%server.server_port
with sync_playwright() as s:
 b=launch(s)
 p=b.new_page(viewport=dict(width=1440,height=900),has_touch=True,device_scale_factor=1)
 p.set_default_timeout(17000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda m:errors.append(m.text[:235]) if m.type=='error' else None)
 js=p.evaluate
 def shot(name):
    p.wait_for_timeout(360)
    p.screenshot(path=VOID/('site-'+name+'.png'))
 def fold(angle):
    js("""n=>{const tilt=document.getElementById('tilt')
       tilt.value=n;tilt.dispatchEvent(new Event('input',{bubbles:true}))}""",angle)
    p.wait_for_timeout(260)
    q=js("""()=>Array.from(document.querySelectorAll('.upper canvas,.lower canvas'),(c,i)=>{
       const a=c.getContext('2d').getImageData(0,i?0:c.height-1,c.width,1).data
       return [c.width,...[...a].filter((a,i)=>i%4===3&&a>200).slice(0,1),[...a].filter((a,i)=>i%4===3&&a>200).length]})""")
    assert len(q)==2 and all(a[-1]>a[0]*.41 for a in q),(angle,q)
    return q
 try:
    p.goto(url);p.wait_for_selector('#pieceBar');js('document.fonts.ready')
    shot('full')
    for w,h in [(1280,820),(1030,715),(820,1090),(768,1024),(375,812),(320,625),(390,844)]:
      p.set_viewport_size(dict(width=w,height=h));p.wait_for_timeout(470)
      values=js("""()=>{const r=x=>x.getBoundingClientRect()
       return [document.body.scrollWidth,innerWidth,...[...document.querySelectorAll('[data-piece],.cta a,[data-series],[data-desktop]')].filter(x=>{
         const b=r(x);return b.left<0||b.right>innerWidth+1||b.width<35||b.height<34
       }).map(x=>x.textContent)]}""")
      assert values[0]<=w and len(values)==2,(w,values)
      if w in [320,390,820]:shot(str(w))
    p.locator('#stage').press('ArrowRight')
    assert p.inner_text('#dialValue')=='26:00'
    box=p.locator('#stage').bounding_box()
    x,y=box['x']+box['width']/2,box['y']+box['height']/2
    p.mouse.move(x,y);p.mouse.down();p.mouse.move(x-58,y,steps=9);p.mouse.up()
    assert p.inner_text('#dialValue')!='26:00'
    for idx in [1,3,2,0]:
       p.tap('[data-piece="'+str(idx)+'"]')
       p.mouse.move(x,y);p.mouse.down();p.mouse.move(x+35,y,steps=8)
       if idx==1:shot('cat')
       p.mouse.up()
       p.locator('#stage').press('Space' if idx%2 else 'Home')
    assert js("!document.querySelector('#tourMovie').getAttribute('src') && !performance.getEntriesByType('resource').some(e=>e.name.endsWith('tour.mp4'))")
    js("window.movieTest=document.getElementById('tourMovie');movieTest.muted=true")
    p.tap('[data-desktop=movie]')
    p.wait_for_function("()=>movieTest.currentTime>.12 && movieTest.videoWidth===1280")
    assert js("movieTest.textTracks[0].mode==='showing'")
    p.wait_for_function("()=>movieTest.textTracks[0].cues?.length>=16")
    assert js("movieTest.duration===52 && getComputedStyle(document.getElementById('desktop')).display==='none'")
    shot('film')
    p.tap('[data-desktop=night]')
    assert js("movieTest.paused && movieTest.hidden && !document.getElementById('desktop').hidden")
    for key in ['night','today']:p.tap('[data-desktop="'+key+'"]')
    for key in ['play','clocks','plan','skins']:
       p.tap('[data-series="'+key+'"]')
       p.wait_for_timeout(480)
       assert js("Promise.all([...document.querySelectorAll('#screens img')].map(i=>i.decode())).then(()=>true)")
    p.locator('#tilt').scroll_into_view_if_needed()
    p.wait_for_selector('.paperPhone.live')
    js("document.querySelector('.crease').scrollIntoView({block:'start',behavior:'instant'})")
    shot('tilt390')
    p.set_viewport_size(dict(width=1300,height=845))
    js("document.querySelector('.crease').scrollIntoView({block:'center',behavior:'instant'})")
    for angle in [80,110,165]:
      print(angle,fold(angle))
      if angle==110:shot('tilt')
    assert p.locator('.downloadList a').count()==7
    for d in p.locator('details').all():d.locator('summary').click();assert d.locator('p').is_visible()
    assert js("Array.from(document.links).every(a=>a.href.startsWith('https://')||new URL(a.href).origin===location.origin)")
    assert not errors,errors
    print('Website, 8 sizes, 4 3D demos, pointer + keyboard, media, fold seam, download links and help OK')
 except Exception:
    print(errors[:4])
    shot('problem');raise
 finally:
    b.close()
    if server:server.shutdown();server.server_close()
