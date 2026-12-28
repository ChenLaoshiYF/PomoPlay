from study import *
import json
with sync_playwright() as s:
 b=launch(s);p=attach(b,1290,820)
 fp=P/'assets/recipes.json'
 pack=json.loads(fp.read_text()) if fp.exists() else {}
 names=p.evaluate('lab.recipes.map(t=>t.id)')
 ids=sys.argv[1:]
 for name in names:
  if not ids or name in ids or name not in pack:
   stage(p,name,380)
   data=p.evaluate("""id=>{
    let e=lab.stage,t=e.toy
    e.size(402,402);e.paused=true
    t.zoom(id==='starwax'?1.097:1.24)
    const b=t.batch
    if(t.shell&&['duck','taro','matcha','frost','lava','yuzu'].includes(id)){
     const s=t.shell,pt=s.info.center.clone(),angle=id==='duck'?-.285:-.238
     pt.set(.164,angle,s.info.center.z*1.93-.064)
     s.strike(pt,id==='matcha'?.386:.471,id==='frost'?1.51:2.4,'poke')
     for(let k=0;k<25;k++){s.tick(1/90);b.contacts.fill(0);s.force(0,1/90);b.step();s.runoff(1/90)}
    }else if(!t.shell){b.step(12)}
    e.render(1/90)
    const c=document.createElement('canvas');c.width=c.height=300
    const ctx=c.getContext('2d')
    ctx.imageSmoothingEnabled=true;ctx.imageSmoothingQuality='high'
    ctx.drawImage(e.canvas,0,0,300,300)
    return c.toDataURL('image/webp',.886)
   }""",name)
   assert len(data)>2000,name
   pack[name]=data
   fp.write_text(json.dumps(pack,separators=(',',':')))
   print(name,len(data),flush=True)
 b.close()
 print('tiles',len(pack),fp.stat().st_size)
