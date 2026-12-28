from view import *
import io,base64
from PIL import Image
def stage(p,id,dim=472,extra=None):
 return p.evaluate("""([id,dim,extra])=>{
  window.widthForTest=dim;const e=lab.stage;e.paused=true;lab.prefs.quality=1;lab.open(lab.toys[0]);e.paused=true
  lab.prefs.quality=0;e.start(lab.studio(id,extra||{}));e.paused=true;e.size(dim,dim)
  const t=e.toy;e.render(1/50)
  return [Math.round(e.canvas.width),t.batch.n,t.batch.nv,t.batch.ni]
 }""",[id,dim,extra])
def get(p):
 r=p.evaluate("()=>{const e=lab.stage;if(e.w!==window.widthForTest)e.size(window.widthForTest,window.widthForTest);e.render(1/90);return e.canvas.toDataURL('image/jpeg',.958)}")
 return Image.open(io.BytesIO(base64.b64decode(r.split(',')[1])))
def many(p,ids,dim=382,cols=3):
 gallery=Image.new('RGB',(dim*cols,dim*((len(ids)+cols-1)//cols)))
 for j,id in enumerate(ids):
  print(id,stage(p,id,dim),flush=True)
  gallery.paste(get(p),(j%cols*dim,j//cols*dim))
 gallery.save(VOID/('studio-'+ids[0]+'.jpg'),quality=95)
if __name__=='__main__':
 with sync_playwright() as s:
  b=launch(s);p=attach(b,1120,760)
  ids=sys.argv[1:] or ['duck','honey','unicorn','potter','cake','night']
  many(p,ids,380 if len(ids)>1 else 812,min(3,len(ids)));b.close()
