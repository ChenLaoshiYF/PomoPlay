from view import *
import base64,io
from PIL import Image,ImageDraw
def run(b,ids):
 p=attach(b,960,780)
 dest=P/'assets/thumbs.json'
 pack=json.loads(dest.read_text()) if dest.exists() else {}
 toys=p.evaluate("lab.toys.map(t=>[t.id,t.tint])")
 out=Image.new('RGB',(5*225,((len(toys)+4)//5)*214),'#f8f6ee')
 for n,(id,col) in enumerate(toys):
    if not ids or id in ids or id not in pack:
        data=p.evaluate('''async id=>{
        const e=lab.stage
        lab.prefs.quality=1;lab.open(lab.toys.find(t=>t.id===id))
        e.paused=true;e.size(408,408)
        if(id==='fog')await new Promise(resolve=>setTimeout(resolve,100))
        e.toy.thumbnail?.();e.render(.016)
        return e.canvas.toDataURL('image/png')
        }''',id)
        im=Image.open(io.BytesIO(base64.b64decode(data.split(',')[-1]))).convert('RGBA')
        if not im.getbbox():print('EMPTY',id)
        im.thumbnail((312,312),Image.Resampling.LANCZOS)
        buf=io.BytesIO();im.save(buf,format='WEBP',quality=89)
        pack[id]='data:image/webp;base64,'+base64.b64encode(buf.getvalue()).decode()
    im=Image.open(io.BytesIO(base64.b64decode(pack[id].split(',')[-1]))).convert('RGBA')
    im.thumbnail((180,180),Image.Resampling.LANCZOS)
    x,y=n%5*225,n//5*214
    dr=ImageDraw.Draw(out);dr.rectangle((x,y,x+220,y+180),fill=col if col.startswith('#') else '#eee')
    out.paste(im,(x+20,y),im);dr.text((x+6,y+182),id,fill='black')
 dest.write_text(json.dumps({k:pack[k] for k,c in toys},separators=(',',':')))
 out.save(VOID/'toys.jpg',quality=94)
 print(len(toys),'items',dest.stat().st_size)
if __name__=='__main__':
 with sync_playwright() as s:
    b=launch(s);run(b,sys.argv[1:]);b.close()
