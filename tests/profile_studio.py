from view import *
with sync_playwright() as s:
 b=s.chromium.launch(channel="msedge",headless=True,args=['--enable-gpu','--enable-webgl'])
 p=attach(b,1276,808,True)
 p.set_default_timeout(60000)
 p.evaluate("""() => {
 window.times={};window.sample=[]
 window.setup=t=>{
 const e=lab.stage;const targets=[[t,'tick'],[t,'maintain'],[t,'pick'],[t.shell,'tick'],[t.shell,'strike'],[t.shell,'runoff'],[t.batch,'update'],[t.body,'update'],[t.look,'height'],[t.look,'update'],[t.filling,'update'],[e.renderer,'render'],[e,'render'],[e,'hit'],[t.shell?.geometry,'flush'],[t.batch,'extract']]
 for(let i=0;i<targets.length;i++){
 let [o,k]=targets[i];if(!o)continue;
 let f=o[k].bind(o)
 o[k]=(...args)=>{const t0=performance.now(),q=f(...args);let tag=i+'_'+k;times[tag]=(times[tag]||0)+performance.now()-t0
 if(o===e){sample.push([performance.now(),times]);times={}}
 return q}
 }
 }
 }""")
 id=sys.argv[1] if len(sys.argv)>1 else 'duck'
 p.evaluate('id=>{lab.bench.open(id);setup(lab.stage.toy)}',id)
 v=p.locator('#viewport').bounding_box()
 x=v['x']+.5*v['width'];y=v['y']+.49*v['height']
 p.mouse.move(x,y);p.mouse.down();p.wait_for_timeout(2340)
 p.mouse.up();p.wait_for_timeout(1306)
 a=p.evaluate('sample')
 print('frames',len(a))
 for first,last in [(0,7),(7,len(a)//2),(len(a)//2,len(a)-5),(len(a)-5,len(a))]:
  d=a[first:last]
  if len(d)<2:continue
  print(first,last,round((d[-1][0]-d[0][0])/(len(d)-1),2),{k:round(sum(b.get(k,0) for _,b in d)/len(d),2) for k in sorted(set(k for tm,b in d for k in b))})
 b.close()
