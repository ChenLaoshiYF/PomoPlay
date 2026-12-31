"""Serve the actual Pages output in isolation. Prove cold starts after going offline."""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from view import sync_playwright,launch,P,VOID
import functools,re,json
from urllib.parse import urlsplit
public=P/'dist/site'
site=public/'play'
shell=(site/'index.html').read_text('utf8')
marker=re.search('<meta name="pomo-web" content="(.*?)">',shell)[1]
worker=(site/'sw.js').read_text('utf8')
manifest=json.loads((site/'manifest.webmanifest').read_text('utf8'))
assert marker in worker and 'pomo-web" content="' not in (P/'dist/index.html').read_text('utf8')
assert len(manifest['shortcuts'])==4
second=False
events=[]
class Serving(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        path=urlsplit(self.path).path
        events.append(self.path)
        if not path.startswith('/PomoPlay/'):
            self.send_error(404);return
        self.path=path[len('/PomoPlay'):]
        if self.path in ['/play/','/play/index.html','/play/sw.js']:
            js=path.endswith('.js')
            text=worker if js else shell
            if second:text=text.replace(marker,'second-test-deploy')
            text=text.encode('utf8')
            self.send_response(200)
            self.send_header('Content-Type','application/javascript' if js else 'text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(text)))
            self.send_header('Cache-Control','public, max-age=1200' if not js else 'no-cache')
            self.end_headers();self.wfile.write(text)
            return
        super().do_GET()
server=ThreadingHTTPServer(('127.0.0.1',0),functools.partial(Serving,directory=str(public)))
thread=Thread(target=server.serve_forever,daemon=True)
thread.start()
url='http://127.0.0.1:%d/PomoPlay/play/'%server.server_port
with sync_playwright() as s:
  b=launch(s)
  ctx=b.new_context(has_touch=True,viewport=dict(width=390,height=844))
  errors=[]
  def until(p,condition):
    for _ in range(175):
        if p.evaluate(condition):return
        p.wait_for_timeout(90)
    raise AssertionError(condition)
  def load(query=''):
    p=ctx.new_page()
    p.set_default_timeout(16000)
    p.on('pageerror',lambda e:errors.append(str(e)))
    p.on('console',lambda m:errors.append(m.text[:250]) if m.type=='error' else None)
    p.goto(url+query)
    p.wait_for_selector('#play',state='attached')
    until(p,"!!navigator.serviceWorker?.controller")
    assert not p.evaluate("!!window.lab")
    assert p.evaluate("location.search===''")
    return p
  try:
    p=load('#lab')
    p.tap('#settings')
    until(p,"document.querySelector('#webCache').innerText.includes('已缓存')")
    p.screenshot(path=VOID/'web-app.png')
    p.tap('#done')
    p.tap('#play')
    until(p,"document.querySelector('#play').innerText.includes('暂停')")
    p.tap('#planTab')
    p.fill('#captureText','记录冷启动')
    p.press('#captureText','Enter')
    p.wait_for_selector('#planner .taskRow')
    p.close()
    assert not any('记录' in k for k in events)
    ctx.set_offline(True)
    for item,target in [('plan','#planner .taskRow'),('toys','#cards [data-toy=cat]'),('desk','#foldDesk'),('jot','[name=thought]'),('skin','[data-skin="11"]')]:
        p=load('?open='+item)
        p.wait_for_selector(target)
        if item=='plan':
            assert '记录冷启动' in p.inner_text('#planner')
            assert p.get_attribute('#miniTransport','aria-label')=='暂停'
        if item=='desk':
            assert p.is_hidden('#eyeLight')
        print('Offline',item,'OK',flush=True)
        p.close()
    p=load()
    assert '暂停' in p.inner_text('#play')
    ctx.set_offline(False)
    second=True
    p.tap('#settings')
    p.tap('#webCheck')
    until(p,"navigator.serviceWorker.getRegistration().then(r=>!!r.waiting)")
    until(p,"document.querySelector('#webCache').innerText.includes('关闭')")
    assert p.locator('[name=pomo-web]').get_attribute('content')==marker
    p.close()
    ctx.set_offline(True)
    p=load()
    assert p.locator('[name=pomo-web]').get_attribute('content')=='second-test-deploy'
    assert '暂停' in p.inner_text('#play')
    assert len(p.evaluate("caches.keys()"))==1
    assert not errors,errors
    print('Offline cold start, five deep links, active timer and local records, update deferred until all clients closed OK')
  except Exception:
    print(errors,events[-12:])
    for page in ctx.pages:
        page.screenshot(path=VOID/'web-failure.png')
    raise
  finally:
    b.close()
    server.shutdown()
    server.server_close()
