from view import launch,attach,sync_playwright,VOID
from pathlib import Path
import csv,io,struct
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(6500)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def click(a):
    p.locator('[data-do="'+a+'"]:visible').first.click()
 try:
    p.evaluate("""()=>{lab.book.edit(db=>{
       let today=new Date();today.setDate(1)
       for(let d=1;d<=28;d++){
          let day=[today.getFullYear(),String(today.getMonth()+1).padStart(2,'0'),String(d).padStart(2,'0')].join('-')
          for(let k=0;k<d%5+(d%3);k++) db.focus.push({title:'=private',id:0,day,time:'18:17',minutes:25})
       }
       db.focus.push({title:'otherPeriod',id:0,day:'2011-01-01',time:'18:16',minutes:12})
    },['focus']);lab.planner.navigate(4)}""")
    for mode in [1,2,0,3]:
       click('mode:'+str(mode));click('makePoster')
       if mode==2:
          for id in ['clock','glass','alps','train','ocean']:p.click('[data-exhibit='+id+']')
       p.wait_for_selector('.postcard [type=submit]:enabled')
       assert p.eval_on_selector('.postPreview canvas','n=>{let a=n.getBoundingClientRect(),b=n.parentNode.getBoundingClientRect();return a.top>=b.top-1&&a.bottom<=b.bottom+1&&a.height>230&&Math.abs(a.width/a.height-.75)<.01}')
       if mode==2:p.screenshot(path=VOID/'poster-ui.png')
       assert p.eval_on_selector('.postcard','n=>n.scrollWidth<=n.clientWidth+1')
       with p.expect_download() as f:p.click('.postcard [type=submit]')
       dest=VOID/('poster-'+str(mode)+'.png')
       f.value.save_as(dest)
       data=dest.read_bytes()
       print(f.value.suggested_filename,len(data))
       assert struct.unpack('>II',data[16:24])==(1080,1440) and b'private' not in data
    click('mode:2')
    with p.expect_download() as f:click('exportStats')
    rows=list(csv.reader(io.StringIO(Path(f.value.path()).read_text('utf-8-sig'))))
    assert len(rows)>3 and all(r[2]=="'=private" for r in rows[1:]),rows[:2]
    assert not errors,errors
    print('Summary preview and CSV valid',len(rows))
 finally:
    b.close()
