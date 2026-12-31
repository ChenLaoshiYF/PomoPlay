"""Artwork for the project page. Built-in scenes and a fictional local ledger only.
Run after npm run build, with Edge and ffmpeg available. No host browser profile is used.
"""
from view import P,VOID,launch,sync_playwright,url
from pathlib import Path
import subprocess as sp,sys
out=VOID/'showcase';out.mkdir(exist_ok=True)
media=P/'site/media'
demo="""()=>{
 const {book,timer,prefs,world}=lab,day='2026-12-31'
 prefs.volume=0
 book.edit(db=>{
   const rows=[
    ['画完冬日明信片','15:00','16:30',0,'插画',3],
    ['寄出新年礼物','17:00','17:30',0,'生活',1],
    ['读完山里的故事','19:00','19:50',1,'阅读',2],
    ['学一段陶笛','20:30','21:00',1,'练习',1],
    ['取楼下的快递','12:10','12:30',2,'生活',1,true],
    ['回复场地邮件','16:40','16:55',2,'工作',1],
    ['给薄荷浇水','09:30','09:40',3,'花园',1,true],
    ['去河边走走','18:00','18:40',3,'散步',1]]
   for(const [title,time,end,q,tag,target,done] of rows)
     book.add({title,time,end,q,tag,target,day,done:done?day:''})
   const notes=['开心','平静','期待','平静','疲惫','焦虑','期待','开心','开心','平静','难过']
   for(let j=1;j<=31;j++){
     const stamp='2026-12-'+String(j).padStart(2,'0')
     if(j%5!==0&&j!==28)
       book.add({kind:'note',day:stamp,title:j===31?'风里有松针的味道':'手账 · '+j,body:'在河边看了一场日落。',mood:notes[j%notes.length]})
     if(j!==31)for(let i=0;i<(j%4+2)%5;i++)db.focus.push({id:0,title:['绘本','阅读','去公园写生','练习'][i],day:stamp,kind:'pomodoro',time:(10+i*2)+':00',minutes:25,seconds:1500})
     if(j>=28&&j<31){
       book.add({title:'画速写',day:stamp,time:'14:00',end:'15:20',tag:'插画',q:1,done:stamp})
       book.add({title:'河边慢跑',day:stamp,time:'17:00',end:'17:40',q:3,done:stamp})
     }
   }
   db.focus.push({id:0,title:'读诗',day,kind:'pomodoro',time:'10:30',minutes:25,seconds:1500},{id:0,title:'色彩练习',day,kind:'pomodoro',time:'11:00',minutes:25,seconds:1500},{id:1,day,kind:'pomodoro',time:'15:00',minutes:25,seconds:1500})
   db.breaks.push({id:0,day,minutes:5,seconds:300,mode:1,toy:'cat'},{id:1,day,minutes:5,seconds:300,mode:1,toy:'cat'})
   db.pet.shoes=6;db.pet.hat=2;db.pet.light='night'
   db.pet.care={'2026-12-30':3,'2026-12-31':1}
   db.settings.breakToy='cat'
 })
 book.recount()
 timer.bind(1,25,'pomodoro',true)
 timer.s.started=timer.s.runAt=Date.now()-405000
 timer.s.until=Date.now()+1095000
 timer.s.cycle=3
 timer.save()
 lab.open(null)
 lab.refresh(true)
}"""
def record(image,name):
    if 'publish' in sys.argv:
        media.mkdir(exist_ok=True)
        sp.run(['ffmpeg','-loglevel','error','-y','-i',str(image),'-an','-frames:v','1','-c:v','libwebp','-quality','93','-compression_level','5',str(media/(name+'.webp'))],check=True)
def start(b):
    p=b.new_page(viewport=dict(width=1440,height=900),device_scale_factor=1.5,has_touch=True,timezone_id='Asia/Shanghai',locale='zh-CN')
    p.set_default_timeout(11000)
    p.clock.set_fixed_time("2026-12-31T15:36:45+08:00")
    p.goto(url)
    p.wait_for_selector('#clockTab')
    p.evaluate("lab.ready");p.evaluate(demo)
    return p
if __name__=='__main__':
 with sync_playwright() as s:
    b=launch(s);p=start(b);js=p.evaluate
    errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
    def size(w,h):p.set_viewport_size(dict(width=w,height=h))
    def shot(n,delay=580,selector=None):
        p.mouse.move(0,0)
        p.wait_for_timeout(delay)
        target=p if selector==None else p.locator(selector)
        target.screenshot(path=out/(n+'.png'))
        target.screenshot(path=out/(n+'-check.png'),scale='css')
        print(n,flush=True)
        record(out/(n+'.png'),n)
    def skin(n,scene):
        js("([n,scene])=>{lab.book.edit(db=>db.skin=n,['skin']);lab.world.scene(scene);lab.refresh(true)}",[n,scene])
    def act(k):js("s=>{lab.planner.action(...s.split(':'))}",k)
    try:
       shot('today',1250)
       size(390,844)
       shot('clock',850)
       p.tap('#planTab');shot('plan')
       p.tap('#calTab');act('mode:0');shot('agenda')
       p.tap('#clockTab');skin(11,'field');shot('sakura',1200)
       skin(9,'hearth');shot('lucky',1100)
       skin(14,'camp');shot('moon',1150)
       p.tap('#settings');p.tap('#skinSettings');p.tap('[data-skins=limited]');shot('wardrobe')
       p.tap('.psheet .sheetTop [data-do=cancel]')
       p.tap('#deskEntry');shot('fold',1100)
       p.tap('#foldBack')
       skin(0,'dawn')
       p.tap('#toyTab');shot('toys')
       p.tap('[data-toy=cat]');shot('cat',1050)
       p.tap('#meTab');p.tap('.gardenArt');shot('room',850)
       p.tap('.psheet .sheetTop [data-do=cancel]')
       act('nav:3');act('mode:1');shot('mood')
       act('nav:4');act('mode:1');shot('review')
       p.tap('#clockTab')
       for name in ['alps','train','glass','ocean']:
         js("k=>{lab.book.edit(db=>db.settings.figure=k,['settings']);lab.open(null)}",name)
         shot(name,890)
       js("()=>{lab.book.edit(db=>db.settings.figure='clock',['settings']);lab.open(null)}")
       p.tap('#settings');p.tap('#skinSettings');p.tap('[data-skins=classic]');shot('classics')
       p.tap('.psheet .sheetTop [data-do=cancel]')
       p.tap('#deskEntry');shot('fold-red',780)
       p.tap('#foldShape');shot('fold-cat',700)
       p.tap('#foldTurn')
       p.wait_for_function('()=>lab.desk.stage.toy.turns===1')
       shot('fold-side',300)
       p.tap('#foldAngle');shot('fold-options',510)
       p.tap('#foldDone');p.tap('#foldBack')
       js('lab.world.show(1)');shot('sound')
       js('lab.world.close()')
       size(1350,848);skin(14,'camp');shot('night',940)
       assert not errors,errors
    finally:b.close()
