from study import *
def run(p,recipe='honey',dim=395):
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 p.on('console',lambda e:errors.append(e.text[:260]) if e.type=='error' else None)
 p.evaluate('id=>{lab.bench.open(id);lab.bench.selectTab(4);lab.stage.paused=true}',recipe)
 p.wait_for_timeout(62)
 p.screenshot(path=VOID/f'coat-ui-{recipe}.png')
 p.evaluate("""dim=>{
   const e=lab.stage;e.paused=true;e.size(dim,dim);window.widthForTest=dim;e.render(1/90)
   const t=e.toy
   window.advance=n=>{
    const shadow=t.look.update.bind(t.look);t.look.update=()=>{}
    const update=t.body.update.bind(t.body);t.body.update=()=>{}
    for(let i=0;i<n;i++)t.tick(1/32)
    t.look.update=shadow;t.body.update=update;t.batch.changed=true;e.render(1/90)
   }
   window.used=()=>{
    const top=t.shell
    if(t.batch.p.subarray(0,t.batch.n*20).some(x=>!Number.isFinite(x)))throw Error('unstable body')
    if(top?.cells.some(q=>!Number.isFinite(q.pos.x+q.pos.y+q.pos.z)))throw Error('unstable shell')
    return [(t.shell?.sheets||[]).map(s=>[s.c.crust,s.broken,s.cells.length]),t.batch.n,t.filling.items.length,t.history.past.length,t.history.future.length]
   }
  }""",dim)
 frame=Image.new('RGB',(dim*3,dim*3))
 def snap(i):
  state=p.evaluate("used()");print(i,state,flush=True)
  frame.paste(get(p),(i%3*dim,i//3*dim))
  return state
 a=snap(0)
 if recipe=='honey':
  p.evaluate("""()=>{
   const e=lab.stage,t=e.toy;t.select('palm')
   let p={id:3,x:.173,y:-.068,px:.173,py:-.068,ox:.173,oy:-.068,vx:0,vy:0}
   e.hands.set(3,p);t.down(p);advance(17)
   e.hands.delete(3);t.up(p);advance(6)
   t.ink='#e03669';t.dyeAt(t.pose(.17,-.18,.92),.5,.94)
   t.filling.sprinkle({x:.12,y:.12,z:1.44},'hearts',21);advance(12)
   window.applied=t.batch.p.slice()
  }""")
  snap(1)
  p.evaluate("()=>{document.querySelector('[data-coating=chocolate]').click();document.getElementById('glazeNow').click();advance(12)}")
 else:
  p.evaluate("()=>{document.querySelector('[data-coating=ice]').click();document.getElementById('glazeNow').click();advance(12)}")
  snap(1)
  p.evaluate("advance(22)")
 snap(2)
 p.evaluate("advance(28)")
 snap(3)
 p.evaluate("()=>{document.querySelector('[data-coating=sugar]').click();document.getElementById('glazeNow').click();advance(34)}")
 snap(4)
 if recipe=='honey':
  p.evaluate("()=>{document.querySelector('[data-coating=ice]').click();document.getElementById('glazeNow').click();advance(34)}")
 final=snap(5);assert len(final[0])==3
 assert p.evaluate("document.getElementById('glazeNow').disabled")
 p.evaluate("""()=>{
   const e=lab.stage,t=e.toy;t.select('peel')
   let p={id:3,x:0,y:.16,px:0,py:.16,ox:0,oy:.16,vx:0,vy:0}
   e.hands.set(3,p);t.down(p);p.x=.56;p.y=.59;advance(9)
   e.hands.delete(3);t.up(p);advance(7)
  }""")
 partial=snap(6);assert partial[0][2][1]>0 and partial[0][1][1]==0
 p.evaluate("()=>{let t=lab.stage.toy;t.crumble();advance(38)}")
 peeled=snap(7);assert peeled[0][-1][1]==peeled[0][-1][2] and peeled[0][1][1]==0
 p.evaluate("()=>{let t=lab.stage.toy;t.crumble();advance(42)}")
 below=snap(8);assert below[0][1][1]==below[0][1][2] and below[0][0][1]==0
 frame.save(VOID/f'coat-{recipe}.jpg',quality=94)
 check=p.evaluate("""()=>{
   let t=lab.stage.toy, report=[]
   const save=structuredClone(t.save())
   while(t.history.past.length){t.history.visit();report.push(used()[0].length)}
   while(t.history.future.length){t.history.visit(false);report.push(used()[0].length)}
   t.load(save);advance(5);return [report,used()]
 }""")
 print('history',check,flush=True)
 assert min(check[0])==len(a[0]) and check[1][0]==below[0]
 assert not errors,errors
if __name__=='__main__':
 with sync_playwright() as s:
  b=launch(s)
  for key in sys.argv[1:] or ['honey','duck']:
   p=attach(b,1370,935);run(p,key);p.close()
  b.close()
