from view import launch,attach,sync_playwright,VOID
import sys
folder=VOID/'v7';folder.mkdir(parents=True,exist_ok=True)
with sync_playwright() as s:
 b=launch(s);p=attach(b,1440,900,True);p.set_default_timeout(4500)
 def shot(name):
    p.wait_for_timeout(620)
    print(name,p.evaluate("()=>[document.querySelector('#app').dataset.view,lab.stage.paused,lab.stage.frames,document.querySelector('.pbody').scrollWidth-document.querySelector('.pbody').clientWidth]"),flush=True)
    p.screenshot(path=folder/(name+'.png'))
 def size(w,h):
    p.set_viewport_size({'width':w,'height':h})
 shot('big')
 for w,h in [(1024,715),(860,550),(390,844),(320,600),(915,412)]:
   size(w,h);shot('home'+str(w))
 size(390,844)
 p.click('#planTab');shot('phone')
 if 'more' in sys.argv:
    def click(a):p.locator('[data-do="'+a+'"]:visible').first.click()
    click('add:0');shot('new')
    click('cancel')
    for i,line in enumerate(['9:00-10:30 提交选题 #大学 !1','修改实验报告 #大学 !1','读书半小时 30分钟 x2 !2','20:00 练琴 !2','把书还给同学 !3','取快递 !3','傍晚散步 !4','给绿萝浇水 !4']):
        p.fill('#captureText',line);p.press('#captureText','Enter')
    click('done:5')
    shot('filled')
    p.click('#clockTab');shot('phoneFilled')
    size(1440,900);shot('deskFilled')
    for id in ['calTab','toyTab','meTab']:
        p.click('#'+id);shot('wide'+id)
    size(390,844)
    for i in [1,2,3,4,5,6]:
        p.evaluate('i=>lab.planner.navigate(i)',i);shot('page'+str(i))
 b.close()
