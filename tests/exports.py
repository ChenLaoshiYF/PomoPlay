"""Verify real UI filenames and payloads against each platform's export policy.
The test captures bridge calls. It never drives a user's system file dialog."""
from view import P,launch,attach,sync_playwright
import re,base64,struct,json
windows=(P/'platform/windows/Program.cs').read_text('utf8')
android=(P/'platform/android/LocalFiles.java').read_text('utf8')
stage=(P/'platform/harmony/entry/src/main/ets/pages/Bridge.ets').read_text('utf8')
mac=(P/'platform/macos/main.c').read_text('utf8')
patterns=[
 re.search(r'@"\\A(PomoPlay-.*?)\\z"',windows)[1],
 re.search(r'filename.matches\("(PomoPlay-.*?)"\)',android)[1].replace('\\\\','\\'),
 re.search(r'/\^(PomoPlay-.*?)\$/\.test\(name\)',stage)[1],
]
assert len(set(patterns))==1,patterns
for wrong in ['PomoPlay-2030-01-01/../secret.json','PomoPlay-2030-01-01.cmd','file:///tmp/test.csv','PomoPlay-2030-01-01-2030-01-02.png','PomoPlay-2030-01-01-week.json']:
 assert not re.fullmatch(patterns[0],wrong)
def receive(mode):
 p=attach(b,412,878,True)
 p.set_default_timeout(5000)
 errors=[]
 p.on('pageerror',lambda e:errors.append(str(e)))
 def press(k):p.locator('[data-do="'+k+'"]:visible').first.tap()
 p.evaluate("""mode=>{
  window.messages=[]
  const save=(filename,text)=>messages.push({filename,text})
  if(mode==='windows'){
    window.PomoWindows=true
    window.chrome.webview={postMessage:m=>{
      if(!m.startsWith('pomo-save:'))throw Error('Invalid message')
      const i=m.indexOf('\\n')
      save(m.slice(10,i),m.slice(i+1))
    }}
  }else if(mode==='mac'){
    window.webkit={messageHandlers:{pomoSave:{postMessage:m=>save(m.filename,m.text)}}}
  }else window.SoftideTouch={document:save}
 }""",mode)
 p.tap('#meTab');press('settings');press('download');press('ical');press('exportICS');press('cancel')
 p.tap('#meTab');press('nav:4')
 for i in [0,1,2,3]:
    press('mode:'+str(i));press('exportStats');press('makePoster')
    p.tap('.postcard [type=submit]:enabled')
    p.wait_for_selector('.postcard',state='hidden')
 msgs=p.evaluate('window.messages')
 assert len(msgs)==10,len(msgs)
 assert not errors,errors
 for m in msgs:
    name,text=m['filename'],m['text']
    ext=name.split('.')[-1]
    assert 'same(ext,str("'+ext+'"))' in mac
    assert all(re.fullmatch(pattern,name) for pattern in patterns),name
    assert len(text)<12000000
    if ext=='json':assert json.loads(text)['schema']==2
    if ext=='ics':assert text.startswith('BEGIN:VCALENDAR')
    if ext=='csv':assert text.startswith('\ufeff"日期"')
    if ext=='png':
       raw=base64.b64decode(text,validate=True)
       assert raw[:8]==b'\x89PNG\r\n\x1a\n' and struct.unpack('>II',raw[16:24])==(1080,1440)
 print(mode,'UI bridge',len(msgs),'files, largest',max(len(m['text']) for m in msgs))
 p.close()
with sync_playwright() as s:
 b=launch(s)
 try:
    for mode in ['windows','mac','mobile']:receive(mode)
 finally:b.close()
