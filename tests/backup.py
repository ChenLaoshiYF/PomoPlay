"""Portable backups across two independent profiles. No file chooser on the host."""
from view import VOID,attach,launch,sync_playwright
import json
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(6300)
 errors=[]
 def listen():
    p.on('pageerror',lambda e:errors.append(str(e)))
 def openPref():
    if p.is_visible('.psheet'):p.tap('.psheet .sheetTop button')
    p.tap('#meTab')
    p.locator('[data-do=settings]:visible').first.tap()
    p.wait_for_selector('[name=backup]')
 def restore(doMix=True):
    if not doMix:p.uncheck('[name=withLibrary]')
    p.check('[name=restore]')
    p.tap('.psheet [type=submit]')
    p.wait_for_selector('.psheet',state='hidden')
 def file(raw):
    p.set_input_files('[name=file]',dict(name='PomoPlay-2026-12-31.json',mimeType='application/json',buffer=raw.encode()))
    p.wait_for_timeout(270)
 def shot(name):p.screenshot(path=VOID/('backup-'+name+'.png'))
 try:
    listen()
    p.evaluate("""()=>{Object.assign(lab.prefs,{volume:0,faves:['cat'],types:{cat:2},combos:[{name:'雨中散步',scene:'bamboo',levels:{rain:.75},level:.3,visual:{dim:.15,blur:3,weather:true}}]})
      lab.book.edit(db=>{db.skin=9;lab.book.add({title:'读一本书'})})
      lab.timer.toggle()}""")
    openPref()
    with p.expect_download() as dl:p.tap('[data-do=download]')
    raw=dl.value.path().read_text('utf8')
    p.close()
    document=json.loads(raw)
    assert document['library']['faves']==['cat'] and 'notifications' not in raw and not document['clock']['until']
    p=attach(b,390,844,True)
    p.set_default_timeout(6500);listen()
    p.evaluate("lab.book.edit(()=>{lab.book.add({title:'另外一份任务'});lab.book.add({title:'第二条任务'})})")
    openPref()
    fail=json.loads(raw)
    fail['library']['combos'][0]['code']='missing'
    file(json.dumps(fail))
    assert p.is_disabled('[name=restore]') and '未通过' in p.inner_text('.backupDiff')
    file(raw)
    assert '2 → 1' in p.inner_text('.backupDiff') and not p.is_checked('[name=restore]')
    p.locator('[name=restore]').scroll_into_view_if_needed();shot('preview')
    restore()
    assert p.evaluate("lab.book.db.skin===9 && lab.book.db.rows.length===1 && !lab.timer.running && lab.prefs.faves.includes('cat') && lab.prefs.types.cat===2 && lab.prefs.combos[0].levels.rain===.75")
    openPref()
    p.tap('#previousBackup')
    assert '1 → 2' in p.inner_text('.backupDiff')
    restore(False)
    assert p.evaluate("lab.book.db.rows[0].title==='另外一份任务' && lab.prefs.faves.includes('cat') && lab.prefs.combos.length===1")
    p.reload()
    p.wait_for_selector('#meTab')
    assert p.evaluate("lab.book.db.rows.length===2 && lab.prefs.combos[0].name==='雨中散步'")
    openPref()
    assert not p.is_visible('#previousBackup')
    file(json.dumps(document['db']))
    assert not p.is_disabled('[name=restore]') and not p.is_visible('[name=withLibrary]')
    restore()
    assert p.evaluate("lab.book.db.skin===9 && lab.prefs.combos[0].name==='雨中散步'")
    assert not errors,errors
    print('Private file roundtrip, preview, invalid mix, favourites, variants, selective restore, before-image and legacy plan OK')
 except Exception:
    shot('failure');print(errors)
    raise
 finally:b.close()
