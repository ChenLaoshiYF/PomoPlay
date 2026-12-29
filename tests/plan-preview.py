"""Render sample data only in an isolated browser context."""
from view import launch,sync_playwright,url,VOID,P
out=P.parent.parent/'outputs/PomoPlay-0.6.0'
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as s:
 b=launch(s)
 p=b.new_page(viewport={'width':390,'height':844},device_scale_factor=3,has_touch=True)
 p.set_default_timeout(6000)
 p.on('pageerror',lambda e:print(e))
 p.goto(url)
 p.wait_for_function('!!window.lab')
 p.evaluate('lab.ready')
 p.evaluate("""()=>{
 const now=new Date(), day=now.getDate(), rows=[]
 const add=(title,q,n=day,time='',done=false)=>{
 const d=new Date(now.getFullYear(),now.getMonth(),n,12).toISOString().slice(0,10)
 rows.push({id:rows.length+1,title,day:d,q,kind:'task',body:'',time,end:'',done:done?d:'',checks:[],steps:[],logs:[],repeat:'不重复',tag:'',mood:'',target:1,minutes:25})
 }
 add('修改实验报告',0,day,'09:30')
 add('提交选题',0,day,'16:00')
 add('整理参考资料',0,day,'',true)
 add('取快递',2)
 add('去图书馆还书',2)
 add('回复邮件',2,day,'',true)
 add('读书半小时',1)
 add('练吉他',1,day,'20:30')
 add('傍晚散步',3)
 add('给绿萝浇水',3)
 let labels=['背单词','晨跑','高数复习','约球','实验课','去书店','写周记','整理笔记','组会','做手账','看电影','打印材料']
 for(let i=1;i<=31;i++)if(i!==day&&i%5&&new Date(now.getFullYear(),now.getMonth(),i).getMonth()===now.getMonth()){
 for(let j=0;j<=i%3;j++)add(labels[(i+j*5)%12],(i+j)%4,i)
 }
 localStorage.setItem('pomoplay.plans1',JSON.stringify({rows,seq:rows.length,focus:[],skin:0}))
 }""")
 p.reload()
 p.click('#planTab')
 def click(a):p.locator('[data-do="'+a+'"]:visible').first.click()
 for i,name in [(0,'01-四象限'),(1,'02-日程月历'),(5,'03-番茄专注')]:
    click('nav:'+str(i))
    p.wait_for_timeout(200)
    p.screenshot(path=out/(name+'.png'))
    p.screenshot(path=VOID/('see'+str(i)+'.png'),scale='css')
 click('mode:1')
 click('begin')
 p.wait_for_timeout(1300)
 assert p.inner_text('#dial')!='00:00'
 click('begin')
 click('mode:0')
 click('begin')
 assert p.evaluate('lab.timer.running')
 click('exit')
 assert p.evaluate('lab.timer.running')
 p.click('#planTab')
 click('nav:0')
 click('mine')
 click('nav:2')
 click('add')
 p.fill('[name=title]','计划测试')
 p.click('.foot .selected')
 click('nav:0')
 p.set_viewport_size({'width':1320,'height':840})
 p.screenshot(path=out/'04-电脑计划.png',scale='css')
 b.close()
