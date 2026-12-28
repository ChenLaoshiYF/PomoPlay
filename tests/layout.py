from view import *
from PIL import Image,ImageDraw
import io
sizes=[(320,568),(360,720),(393,852),(430,932),(600,800),(768,1024),(844,390),(667,375),(1000,600),(1280,720),(1440,900),(1920,1080),(1024,1366)]
with sync_playwright() as s:
 b=launch(s);page=attach(b)
 sheet=Image.new('RGB',(4*330,((len(sizes)*2+3)//4)*295),'#e7e7e7');draw=ImageDraw.Draw(sheet)
 report={}
 for k,(w,h) in enumerate(sizes):
  page.set_viewport_size({'width':w,'height':h})
  for j in range(2):
   page.evaluate("lab.open("+("null" if j==0 else "lab.toys.find(t=>t.id==='keys')")+")")
   page.wait_for_timeout(180)
   name=f"{w}x{h}-"+('clock' if j==0 else 'toy')
   errors=page.evaluate("""()=>{let errors=[];
   const ids=['#play','#time','#timerActions','#editIcon','#stats','#modes','#tray','#pocket','#hint','#toyHead','#viewport','.pocket','#bar','.nameRow','#name','#like','#catalog','#stats','#tray','#variants','#clockBottom']
   const box=s=>document.querySelector(s)?.getBoundingClientRect()
   const show=s=>box(s)?.width>0
   for(const id of ids){
    if(!show(id))continue
    const a=box(id)
    if(a.left < -1 || a.right>innerWidth+1)errors.push('x '+id)
    if(id!=='#catalog'&&a.bottom>innerHeight+1)errors.push('y '+id)
   }
   if(show('#time')&&box('#stats').bottom>box('#scene').bottom+1)errors.push('stats')
   for(const [x,y] of [['.nameRow','.pocket'],['#time','#timerActions'],['#timerActions','#stats'],['#modes','#time'],['#tray','#hint']]){
    if(!show(x)||!show(y))continue;const a=box(x),b=box(y)
    if(a.left<b.right && b.left<a.right && a.top<b.bottom && b.top<a.bottom)errors.push(x+' overlaps '+y)
   }
   if(show('#tray')&&box('#tray').left-1>box('#library').left&&show('#library'))errors.push('tray overflow')
   return errors}""")
   report[name]=errors
   if errors:print(name,errors,flush=True)
   data=page.screenshot()
   if w in [393,1440,844,320]: (VOID/(name+'.png')).write_bytes(data)
   im=Image.open(io.BytesIO(data));im.thumbnail((325,265))
   x=(2*k+j)%4*330;y=(2*k+j)//4*295;sheet.paste(im,(x,y));draw.text((x,y+268),name,fill='#333')
 sheet.save(VOID/'layout.jpg',quality=88)
 (VOID/'layout.json').write_text(json.dumps(report,indent=2))
 b.close()
