"""Upgrade the first public HTML and service worker to the streamed web build.

This extra check reads the first deployment from a local git checkout which
contains the gh-pages history. It never requests production data.
"""
import subprocess, re, functools, threading, hashlib, argparse
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlsplit
from view import P, VOID, launch, sync_playwright

first='c061f1f26028a90ea148e4d107a53755d6eb7c5d'
args=argparse.ArgumentParser(description=__doc__)
args.add_argument('--streamed',action='store_true',help='Use the incremental 0.7.0 deployment with media cached individually.')
streamed=args.parse_args().streamed
if streamed:first='30a7e10031ffa35b5c881d02dc05568b5d7fe371'
root=P/'dist/site'
def old(name):
    return subprocess.check_output(['git','show',first+':play/'+name],cwd=P)
before=old('index.html')
worker=old('sw.js')
expected=('f288362d6cee844e7d24e5dd70b4264a4a48cbbafb74ebf903cd962becf51f0e' if streamed
          else '992746dc63fc1d2ea7c75bfcb34c0804f015dd7015c13c40f8510adbde1f09f4')
assert hashlib.sha256(before).hexdigest()==expected
new=(root/'play/index.html').read_text('utf8')
marker=re.search('<meta name="pomo-web" content="(.*?)">',new)[1]
entries={f.name for f in (root/'play/kit').iterdir()}
events=[]
latest=False
class Serve(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        path=urlsplit(self.path).path
        events.append(path)
        if not path.startswith('/PomoPlay/'):return self.send_error(404)
        if not latest and path in ('/PomoPlay/play/','/PomoPlay/play/sw.js'):
            page=path.endswith('/')
            data=before if page else worker
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8' if page else 'text/javascript')
            self.send_header('Cache-Control','max-age=3600' if page else 'no-cache')
            self.send_header('Content-Length',str(len(data)))
            self.end_headers()
            self.wfile.write(data)
            return
        self.path=path[len('/PomoPlay'):]
        super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serve,directory=str(root)))
threading.Thread(target=server.serve_forever,daemon=True).start()
url='http://127.0.0.1:%d/PomoPlay/play/'%server.server_port
with sync_playwright() as s:
 b=launch(s)
 ctx=b.new_context(has_touch=True,viewport={'width':390,'height':844})
 errors=[]
 def page():
    p=ctx.new_page()
    p.set_default_timeout(33000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.goto(url)
    p.wait_for_function("()=>!!navigator.serviceWorker.controller")
    return p
 try:
    p=page()
    p.tap('#play')
    p.tap('#planTab')
    p.fill('#captureText','更新之前画一张地图')
    p.press('#captureText','Enter')
    p.wait_for_selector('#planner .taskRow')
    p.tap('#settings')
    p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('已缓存')")
    if streamed:
        p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('已缓存全部')")
        assert {e.split('/')[-1] for e in events if '/kit/' in e}==entries
    offset=len(events)
    latest=True
    p.tap('#webCheck')
    p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('关闭所有')")
    assert p.evaluate("navigator.serviceWorker.getRegistration().then(r=>r.waiting?.state)")=='installed'
    assert p.locator('meta[name=pomo-web]').get_attribute('content')!=marker
    downloads=[e.split('/')[-1] for e in events[offset:] if '/kit/' in e]
    print('Update transfers',downloads,flush=True)
    if streamed:assert not downloads
    else:assert len(downloads)==1 and downloads[0].endswith('.js')
    p.close()
    ctx.set_offline(True)
    p=page()
    assert p.locator('meta[name=pomo-web]').get_attribute('content')==marker
    assert '暂停' in p.inner_text('#play')
    p.tap('#planTab')
    assert '更新之前画一张地图' in p.inner_text('#planner')
    p.tap('#settings')
    p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('已缓存全部')")
    records=p.evaluate("""async()=>{
      const names=await caches.keys()
      const keys=await (await caches.open(names[0])).keys()
      return [names.length,keys.filter(r=>r.url.includes('/kit/')).map(r=>r.url.split('/').pop())]
    }""")
    assert records[0]==1 and set(records[1])==entries and not errors,(len(records[1]),errors)
    p.screenshot(path=VOID/('web-upgrade.png' if streamed else 'web-migration.png'))
    print('Migrated',len(entries)-len(downloads),'assets from the cached release. Offline first launch retained the task and running timer.')
 finally:
    b.close()
    server.shutdown()
    server.server_close()
