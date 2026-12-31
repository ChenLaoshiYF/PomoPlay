"""Record an app tour with the real toys, synthesized foley and a fictional day.

Run 'python tests/tour.py' after building. Use --proof for stills and WAV only.
Uses the local #lab entry, a new browser context, and an offline audio graph.
The cuts, tap indicators, input paths and 24 Hz clock are for the film only.
"""
from pathlib import Path
import subprocess as sp
import sys
from view import launch, sync_playwright, VOID, url, P
from hearing import prepare, render
from showcase import demo

fps = 24
proof = '--proof' in sys.argv
folder = VOID / 'tour'
folder.mkdir(exist_ok=True)
timeline = [
    ('desk', 3.5), ('dress', 4), ('sakura', 2), ('train', 3), ('fold', 4.75),
    ('cat', 4.5), ('duck', 3.75), ('honey', 3.25), ('press', 3), ('sandcut', 3),
    ('pop', 2.5), ('mix', 2.5), ('globe', 2.5), ('mood', 2.5), ('room', 4.25),
    ('night', 3),
]
frames = sum(round(sec*fps) for _, sec in timeline)

SETUP = r"""()=>{
 const {world,sound,stage,timer,prefs}=lab, epoch=Date.now()
 timer.clock = ()=>epoch+Math.round(window.frameClock*1000)
 sound.master.gain.value=.74
 prefs.volume=.74
 prefs.quality=0
 stage.paused=true
 world.mix.start()
 const style=document.createElement('style')
 style.textContent='.demoTouch{position:fixed;width:26px;height:26px;pointer-events:none;border-radius:50%;border:2px solid white;background:#fff4;box-shadow:0 2px 9px #291d2866;transform:translate(-50%,-50%);z-index:9999} .demoTouch.dot{background:#ef5735aa;box-shadow:0 0 0 8px #ff846648}'
 document.head.append(style)
 window.tips=[0,1,2].map(i=>{const el=document.createElement('div');el.className='demoTouch'+(i===2?' dot':'');el.hidden=true;document.body.append(el);return el})
 window.touch=(e,id,a,b)=>{
    const tip=tips[id]
    let h=e.hands.get(id)
    if (a===null){
      if(h){ e.hands.delete(id);e.toy.up?.(h,false);if(!e.hands.size)e.onContact?.(false) }
      tip.hidden=true
      return
    }
    const box=e.host.getBoundingClientRect()
    tip.hidden=!!e.toy?.studio
    tip.style.left=box.left+box.width/2+a*e.u+'px'
    tip.style.top=box.top+box.height/2-b*e.u+'px'
    if(!h){
      h={id,x:a,y:b,px:a,py:b,ox:a,oy:b,vx:0,vy:0,pressure:.65,contactWidth:id===1?1.1:1,time:performance.now(),start:performance.now(),pen:false}
      e.hands.set(id,h)
      if(e.hands.size===1)e.onContact?.(true)
      e.toy.down?.(h)
    }else{
      h.px=h.x;h.py=h.y;h.vx=(a-h.x)*24;h.vy=(b-h.y)*24;h.x=a;h.y=b;h.time=performance.now()
      e.toy.move?.(h)
    }
 }
}"""

CUT = r"""name=>{
 const {planner,desk,book,world,stage}=lab
 const $=id=>document.getElementById(id)
 const figure=k=>{book.edit(db=>db.settings.figure=k,['settings']);lab.open(null)}
 tips.forEach(t=>t.hidden=true)
 if(desk.shown)desk.exit()
 if(planner.modal)planner.action('cancel')
 if(name==='desk'){lab.open(null);if(lab.timer.running)lab.timer.toggle()}
 else if(name==='dress'){
   $('settings').click()
   $('skinSettings').click()
   document.querySelector('[data-skins=limited]').click()
 }else if(name==='train')figure('train')
 else if(name==='fold'){
   figure('clock')
   desk.enter()
   desk.stage.paused=true
 }else if(name==='duck'||name==='honey'){
   lab.bench.open(name)
   if(name==='honey')document.querySelector('[data-act=stretch]').click()
 }else if(name==='mix'){
   lab.open(null)
   world.show(1)
 }else if(name==='mood'){
   lab.open(null)
   planner.action('nav','3')
   planner.action('mode','1')
 }else if(name==='room'){
   $('meTab').click()
   document.querySelector('.gardenArt').click()
   document.querySelector('[data-room=day]').click()
 }else if(name==='night'){
   book.edit(db=>db.skin=14,['skin'])
   world.scene('camp')
   lab.open(null)
 }else if(name!=='sakura'){
   if(name==='globe')world.scene('hearth')
   if(name==='cat')world.scene('dawn')
   lab.open(lab.toys.find(t=>t.id===name))
   lab.focus(true)
 }
 stage.paused=true
 stage.resize()
 document.activeElement?.blur()
 $('cards').scrollTop=0
}"""

STEP = r"""([f,i,kind])=>{
 window.frameClock=f/24
 const {desk,stage}=lab, e=desk.shown?desk.stage:stage
 stage.paused=true
 e.paused=true
 const t=i/24, {cos,sin}=Math
 let x=null,y=0,u=null,v=0
 const indicate=(frame,sel)=>{
   if(i<frame-3||i>frame)return
   const el=document.querySelector(sel)
   if(!el||el.offsetWidth===0)throw new Error('Hidden control '+sel)
   const tip=tips[2],r=el.getBoundingClientRect()
   tip.hidden=false;tip.style.left=r.left+r.width*.68+'px';tip.style.top=r.top+r.height*.58+'px'
   if(i===frame)el.click()
 }
 tips[2].hidden=true
 if(kind==='desk')indicate(23,'[data-row="1"] [data-do="play:1"]')
 if(kind==='dress'){
   indicate(19,'[data-skin="9"]')
   indicate(40,'[data-skin="14"]')
   indicate(60,'[data-skin="11"]')
   indicate(80,'.psheet .foot button[type=submit]')
 }
 if(kind==='train'&&t>.63&&t<2.1){
   x=.55*sin((t-.63)*2.5);y=.12*sin((t-.63)*4)
 }
 if(kind==='fold'){
   indicate(24,'#foldShape')
   indicate(51,'#foldTurn')
   indicate(81,'#foldTurn')
 }
 if(kind==='cat'){
   if(t>.23&&t<1.57){const w=t-.23;x=-.27+.41*sin(2.8*w);y=.107+.19*cos(3.12*w)}
   if(t>1.99&&t<3.61){const w=t-1.99;x=-.34-.57*sin(w*1.55);u=-x;y=v=.04-.14*sin(w*3.64)}
 }
 if(kind==='duck'){
   if(t>.195&&t<.425){x=-.20;y=.19}
   if(t>.67&&t<2.56){const w=(t-.67)/1.89;x=.01+.14*sin(w*4.6);y=.07-.164*w}
 }
 if(kind==='honey'&&t>.18&&t<2.15){
   const r=Math.min(1,(t-.18)/1.46);x=-.05-1.19*r;y=.059+.415*r
 }
 if(kind==='press'&&t>.14&&t<2.15){x=.73;y=.825-Math.min(1.76,(t-.14)*1.065)}
 if(kind==='pop'&&t>.14&&t<2.39){
   const k=(t-.14)/2.26*6,j=Math.floor(k);x=.803*(j%2?-1:1)*(2*(k-j)-1);y=.803-.321*j
 }
 if(kind==='sandcut'&&t>.18&&t<2.68){x=.738-.221*t;y=.91-.13*t}
 if(kind==='mix')indicate(26,'[data-layer=white] button')
 if(kind==='globe'&&t>.26&&t<1.66){
   x=.43*sin(9.3*(t-.26));y=.10+.14*sin(5.2*t)
 }
 if(kind==='room'){
   indicate(16,'[data-room=pat]')
   indicate(42,'[data-room=water]')
   indicate(67,'[data-room=lamp]')
 }
 if(kind==='night'&&i===43)lab.world.mix.stop()
 touch(e,0,x,y)
 touch(e,1,u,v)
 lab.refresh()
 lab.world.tick()
 if(desk.shown)desk.tick()
 e.render(1/24)
}"""

def record():
    with sync_playwright() as session:
        b = launch(session)
        p = b.new_page(viewport={'width':1440, 'height':900}, has_touch=True,
                       locale='zh-CN', timezone_id='Asia/Shanghai')
        errors = []
        p.on('pageerror', lambda exc: errors.append(str(exc)))
        p.set_default_timeout(14000)
        p.clock.set_fixed_time("2026-12-31T15:36:45+08:00")
        p.goto(url)
        p.wait_for_selector('#clockTab')
        p.evaluate("lab.ready")
        p.evaluate(demo)
        p.evaluate("lab.prefs.volume=.74")
        prepare(p, frames / fps)
        p.evaluate(SETUP)
        for _ in range(200):
            if p.evaluate('lab.world.mix.active.size>0'):
                break
            p.wait_for_timeout(80)
        assert p.evaluate('lab.world.mix.active.size>0')
        print('Playing', p.evaluate('[...lab.world.mix.active.keys()]'),flush=True)
        temp = folder / 'silent.mp4'
        video = None
        if not proof:
            video = sp.Popen(['ffmpeg','-nostdin','-y','-loglevel','error','-f','image2pipe',
                              '-r',str(fps),'-vcodec','mjpeg','-i','-','-vcodec','libx264',
                              '-threads','3','-preset','fast','-crf','16','-pix_fmt','yuv420p',
                              '-vf',f'fade=t=in:d=0.24,fade=t=out:st={frames/fps-.55}:d=0.53',
                              str(temp)],stdin=sp.PIPE)
        index = 0
        try:
            for name, sec in timeline:
                p.evaluate(CUT,name)
                p.wait_for_timeout(520)
                print(index,name,p.evaluate('[lab.stage.w,lab.stage.h,lab.timer.running,lab.book.db.skin]'),flush=True)
                for i in range(round(sec*fps)):
                    p.evaluate(STEP,[index,i,name])
                    key = i in [round(sec*fps*.33), round(sec*fps*.72)]
                    if video or key:
                        buf=p.screenshot(type='jpeg',quality=95)
                        if video:
                            video.stdin.write(buf)
                        if key:
                            (folder/f'{name}-{i:03d}.jpg').write_bytes(buf)
                    index += 1
                assert p.evaluate('lab.timer.running') and not errors, errors
            assert p.evaluate('lab.book.db.skin===14 && lab.book.db.pet.light==="night"')
        finally:
            if video:
                video.stdin.close()
                video.wait(85)
        assert index == frames
        if video:
            assert video.returncode == 0
        render(p,'tour/tour')
        b.close()
    if not proof:
        sp.run(['ffmpeg','-nostdin','-y','-loglevel','error','-i',str(temp),'-i',str(folder/'tour.wav'),
                '-c:v','copy','-c:a','aac','-b:a','192k','-af',
                f'afade=t=in:d=0.25,afade=t=out:st={frames/fps-.8}:d=0.78',
                '-movflags','+faststart',str(folder/'PomoPlay-Preview.mp4')],check=True)
    print(index,'frames',index/fps,'seconds',flush=True)

def publish():
    # The website uses a smaller, opt-in stream. The release keeps the full
    # resolution clip. Neither is part of any application package.
    sp.run(['ffmpeg','-nostdin','-loglevel','error','-y','-i',str(folder/'PomoPlay-Preview.mp4'),
            '-vf','scale=1280:800:flags=lanczos','-c:v','libx264','-preset','medium',
            '-threads','3','-crf','22','-pix_fmt','yuv420p','-c:a','copy','-movflags',
            '+faststart',str(P/'site/media/tour.mp4')],check=True)

if __name__=='__main__':
    if '--site-only' not in sys.argv:
        record()
    if '--site-only' in sys.argv or '--publish' in sys.argv:
        publish()
