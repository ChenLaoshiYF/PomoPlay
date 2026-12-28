from view import *
import io,math
from PIL import Image,ImageDraw
def frames(p,ids,width=328):
  out=Image.new("RGB",(width*3,width*len(ids)),"#f8f6f0")
  for j,id in enumerate(ids):
    for i in range(3):
     data=p.evaluate("""([id,i,w])=>{
       const e=lab.stage,t=lab.toys.find(t=>t.id===id)
       lab.prefs.types[t.id]=i;lab.prefs.quality=1
       lab.open(t);e.paused=true;e.size(w,w)
       if(e.toy.thumbnail)e.toy.thumbnail()
       for(let j=0;j<14;j++)e.toy.tick?.(1/60)
       e.render(1/60)
       const dst=document.createElement('canvas');dst.width=dst.height=w
       const c=dst.getContext('2d')
       c.fillStyle=t.tint;c.fillRect(0,0,w,w)
       c.drawImage(e.canvas,0,0,w,w)
       return dst.toDataURL()
     }""",[id,i,width])
     import base64
     im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[1])))
     out.paste(im,(width*i,width*j))
  out.save(VOID/(ids[0]+'-variations.jpg'),quality=94)
if __name__=='__main__':
 with sync_playwright() as s:
    b=launch(s);p=attach(b);frames(p,sys.argv[1:]);b.close()
