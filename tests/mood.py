"""A private diary, including multiple entries on leap day, search and review."""
from view import attach,launch,sync_playwright,VOID
with sync_playwright() as s:
    b=launch(s);p=attach(b,390,844,True)
    js=p.evaluate
    p.set_default_timeout(5200)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)))
    def tap(command):p.locator('[data-do="'+command+'"]:visible').first.tap()
    def shot(name):
        p.wait_for_timeout(340);p.screenshot(path=VOID/('mood-'+name+'.png'))
    try:
        js("""()=>{lab.prefs.volume=0;lab.book.edit(db=>{
         const day='2028-02-29'
         for(let i=1;i<30;i++){
            if(i%4===0)continue
            lab.book.add({day:'2028-02-'+String(i).padStart(2,'0'),kind:'note',title:'沿河散步 '+i,body:'感觉风很轻。',mood:['开心','平静','期待','疲惫','焦虑','难过',''][i%7]})
         }
         lab.book.add({day,kind:'note',title:'窗边的夜莺',body:'看到了木星！',mood:'期待'})
         lab.book.add({day,kind:'note',title:'读书',body:'读完了结尾。',mood:''})
         lab.book.add({day,title:'清洗草莓',done:day})
         db.focus.push({day,minutes:12,seconds:720})
         db.breaks.push({day,minutes:3,seconds:180,mode:1,toy:'cat'})
        });lab.planner.state.day='2028-02-29';lab.planner.navigate(3,0)}""")
        p.fill('#diaryQuery','木星')
        assert p.locator('#planner .taskRow:visible').count()==1
        p.fill('#diaryQuery','2028-02-29')
        assert p.locator('#planner .taskRow:visible').count()==3
        tap('mode:1')
        assert p.locator('.moodMonth button').count()==29
        assert '期待 3 篇' in p.get_attribute('.moodMonth .chosen','aria-label')
        assert '麻薯小猫' in p.inner_text('.dayString')
        for w,h in [(390,844),(320,625),(915,430),(1360,850)]:
            p.set_viewport_size({'width':w,'height':h})
            shot(str(w))
            assert js("[...document.querySelectorAll('.moodMonth button')].every(e=>e.offsetWidth>32&&e.closest('.moodPage').scrollWidth<=e.closest('.moodPage').clientWidth+2)")
        tap('next')
        assert p.locator('.moodMonth button').count()==31
        tap('prev')
        tap('date:2028-02-04')
        assert '0 分钟' in p.inner_text('.dayString')
        tap('date:2028-02-29')
        tap('memory')
        text=p.input_value('textarea[name=body]')
        assert all(x in text for x in ['12 分钟','3 分钟','清洗草莓','麻薯小猫'])
        p.select_option('select[name=mood]','平静')
        p.tap('.psheet .foot [type=submit]')
        p.wait_for_selector('.psheet',state='hidden')
        assert '平静 4 篇' in p.get_attribute('.moodMonth .chosen','aria-label')
        tap('dayStats')
        assert js("lab.planner.state.page===4 && lab.planner.state.day==='2028-02-29' && lab.planner.state.sub[4]===0")
        assert not errors,errors
        print('Month rollover, leap day, 4 layouts, multiple moods, private text and date search, recap and date navigation OK')
    except Exception:
        shot('failure')
        print(errors)
        raise
    finally:b.close()
