"""Compare equally throttled shells. Check optional downloads, integrity,
resume and offline image, sound and vision playback with a disposable profile.
No camera or calls outside the local server are needed.
"""
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from threading import Thread
from urllib.parse import urlsplit
from functools import partial
import hashlib, re, time, os
from view import P, VOID, launch, sync_playwright

root = P/'dist/site'
web = root/'play'
kit = web/'kit'
shell = web/'index.html'
standalone = P/'dist/index.html'
rate = 1024*1024
full = list(kit.iterdir())
assets = {x.name: x.stat().st_size for x in full}
assert full and len(assets) >= 120
assert all(hashlib.sha256(x.read_bytes()).hexdigest()[:24] == x.stem for x in full)
html = shell.read_text('utf8')
assert all('./kit/'+n in html for n in assets)
assert 'data:audio/mpeg;base64' not in html
assert 'data:audio/mpeg;base64' in standalone.read_text('utf8')
assert shell.stat().st_size < standalone.stat().st_size*.14
print('HTML sizes',standalone.stat().st_size,shell.stat().st_size,'saved %.2f%%'%(
    100*(1-shell.stat().st_size/standalone.stat().st_size)),len(full),'assets',sum(assets.values()),flush=True)
slow = True
# A sound that only plays on demand. The intentionally damaged copy must not stick.
damage = kit/(hashlib.sha256((P/'assets/sounds/cafe.mp3').read_bytes()).hexdigest()[:24]+'.mp3')
events = []
class Serving(SimpleHTTPRequestHandler):
    protocol_version = 'HTTP/1.1'
    def log_message(self,*args):pass
    def do_GET(self):
        path = urlsplit(self.path).path
        events.append(path)
        if path.endswith('/'+damage.name) and corrupt:
            self.send_response(200)
            self.send_header('Cache-Control','public, max-age=600')
            self.send_header('Content-Type','audio/mpeg')
            self.send_header('Content-Length', str(assets[damage.name]))
            self.end_headers()
            self.wfile.write(bytes(assets[damage.name]))
            return
        if path=='/standalone/' or path=='/PomoPlay/play/':
            data=(standalone if path=='/standalone/' else shell).read_bytes()
            self.send_response(200)
            self.send_header('Content-Type','text/html; charset=utf-8')
            self.send_header('Content-Length',str(len(data)))
            self.send_header('Cache-Control','public, max-age=1200')
            self.end_headers()
            t=time.perf_counter()
            for i in range(0,len(data),65536):
                chunk=data[i:i+65536]
                if slow:time.sleep(max(0,t+(i+len(chunk))/rate-time.perf_counter()))
                self.wfile.write(chunk)
            return
        if '/kit/' in path and slow:time.sleep(.065)
        if not path.startswith('/PomoPlay/'):return self.send_error(404)
        self.path=path[len('/PomoPlay'):]
        super().do_GET()
    def handle(self):
        try: super().handle()
        except (ConnectionError,TimeoutError):pass

server=ThreadingHTTPServer(('127.0.0.1',0),partial(Serving,directory=str(root)))
Thread(target=server.serve_forever,daemon=True).start()
base='http://127.0.0.1:%d/'%server.server_port
url=base+'PomoPlay/play/'
corrupt=True
with sync_playwright() as s:
    b=launch(s)
    def start(path, saver=False):
        ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True)
        if saver:
            ctx.add_init_script("""Object.defineProperty(navigator,'connection',{value:{saveData:true}})""")
        p=ctx.new_page()
        p.set_default_timeout(45000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        p.on('request',lambda req:outside.append(req.url[:100]) if req.url.startswith(('http:','https:')) and not req.url.startswith(base) else None)
        t=time.perf_counter()
        p.goto(path,wait_until='domcontentloaded')
        assert not p.locator('#pomoBoot').count()
        p.tap('#play')
        p.wait_for_function("()=>document.querySelector('#play').innerText.includes('暂停')")
        elapsed=time.perf_counter()-t
        print('1 MiB/s' if slow else 'Unthrottled','first play to running',path.split('/')[-2],round(elapsed,2),'s',flush=True)
        return ctx,p,elapsed
    outside=[]
    errors=[]
    try:
        if os.getenv('POMO_SKIP_SPEED')!='1':
            ctx,p,t1=start(base+'standalone/')
            ctx.close()
        else:
            slow=False
            t1=90
        ctx,p,t2=start(url, True)
        assert t2<t1*.6
        slow=True
        p.wait_for_function('()=>!!navigator.serviceWorker.controller')
        p.tap('#settings')
        p.wait_for_selector('#webMedia')
        p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('省流量')")
        def seen():
            return len(set(e for e in events if '/kit/' in e))
        def saved():
            return p.evaluate("""async()=>{const c=await caches.open((await caches.keys())[0])
              return (await c.keys()).filter(r=>r.url.includes('/kit/')).map(r=>r.url.split('/').pop())}""")
        p.wait_for_timeout(650)
        initial=seen()
        initial_media=sum(assets[e.split('/')[-1]] for e in set(events) if '/kit/' in e)
        print('On demand only',initial,'media files requested before prefetch,',initial_media,'bytes',flush=True)
        assert initial<len(assets)//2 and damage.name not in saved()
        p.screenshot(path=VOID/'web-save-data.png')
        p.tap('#webMedia')
        p.wait_for_function("()=>document.querySelector('#webMedia').innerText.includes('暂停')")
        p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('正在保存')")
        p.tap('#webMedia')
        p.wait_for_function("()=>!document.querySelector('#webMedia').innerText.includes('暂停')")
        p.wait_for_timeout(480)
        done=set(saved())
        assert 0<len(done)<len(assets),len(done)
        assert p.is_visible('#mediaMeter')
        assert p.evaluate("document.getElementById('mediaMeter').value>0")
        p.wait_for_timeout(400)
        assert done==set(saved())
        print('Paused',len(done), 'files',flush=True)
        slow=False
        p.reload()
        p.wait_for_selector('#play')
        p.tap('#settings')
        p.wait_for_selector('#webMedia')
        p.wait_for_function("()=>document.querySelector('#webMedia').innerText.includes('继续')")
        p.tap('#webMedia')
        p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('未下载')")
        missing=set(assets)-set(saved())
        print('After corrupt response, only missing',missing,flush=True)
        assert missing=={damage.name}
        p.screenshot(path=VOID/'web-retry.png')
        corrupt=False
        offset=len(events)
        p.tap('#webMedia')
        p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('已缓存')")
        assert set(assets)==set(saved())
        assert not p.is_visible('#webMedia') and not p.is_visible('#mediaMeter')
        assert {path.split('/')[-1] for path in events[offset:] if '/kit/' in path}=={damage.name}
        p.screenshot(path=VOID/'web-saved.png')
        p.close()
        ctx.set_offline(True)
        p=ctx.new_page()
        p.set_default_timeout(20000)
        p.on('pageerror',lambda e:errors.append(str(e)))
        audio = p.evaluate("!!(window.AudioContext || window.webkitAudioContext)")
        if audio:
            p.add_init_script("""window.sizes=[]; window.loops=0
                const ac=window.AudioContext||window.webkitAudioContext
                const orig = ac.prototype.decodeAudioData
                ac.prototype.decodeAudioData=function(bytes,...rest){
                    sizes.push(bytes.byteLength)
                    return orig.call(this,bytes,...rest)
                }
                const starts = AudioBufferSourceNode.prototype.start
                AudioBufferSourceNode.prototype.start=function(...args){
                    if (this.loop && this.buffer?.duration>2) loops++
                    return starts.call(this,...args)
                }""")
        assert p.goto(url).from_service_worker
        p.wait_for_selector('#play')
        assert '暂停' in p.inner_text('#play')
        p.tap('#skyOpen')
        p.tap('[data-view="camp"]')
        p.tap('[data-sky="1"]')
        p.tap('#emptyBed')
        for kind in ['rain','cafe','fire']:p.tap('[data-layer="'+kind+'"] button')
        if audio:
            p.wait_for_function('()=>loops>=3')
            expected=[(P/'assets/sounds'/(v+'.mp3')).stat().st_size for v in ['rain','cafe','fire']]
            assert set(expected)<=set(p.evaluate('sizes'))
            assert (P/'assets/materials.mp3').stat().st_size in p.evaluate('sizes')
            print('Offline audio',p.evaluate('[loops,sizes.length]'),flush=True)
        else:
            lengths=p.evaluate("""async files=>Promise.all(files.map(async p=>{
                const r=await fetch('./kit/'+p)
                return (await r.arrayBuffer()).byteLength
            }))""",[f for f in assets if f.endswith('.mp3')])
            assert lengths==[n for f,n in assets.items() if f.endswith('.mp3')]
            print('Web Audio unavailable in this browser build. Verified',len(lengths),'cached MP3 replies only.')
        all_imgs=p.evaluate("""async paths=>{
            for(let i=0;i<paths.length;i+=8)await Promise.all(paths.slice(i,i+8).map(async n=>{
              const im=new Image();im.src='./kit/'+n;await im.decode()
              if(!im.naturalWidth)throw Error(n)
            }))
            return paths.length
          }""",[n for n in assets if n.endswith('.webp')])
        assert all_imgs==101
        wk=next(n for n in assets if n.endswith('.js'))
        status=p.evaluate("""n=>new Promise((resolve,reject)=>{
            const w=new Worker('./kit/'+n)
            w.onmessage=({data})=>{if(data.status==='online')w.postMessage(new Uint8Array(192*192*4).buffer)
              else {w.terminate();resolve(data.status)}}
            w.onerror=()=>reject(Error('worker unavailable'))
            setTimeout(()=>{w.terminate();reject(Error('timeout'))},8000)
          })""",wk)
        assert status=='lost',status
        assert not errors and not outside,(errors,outside[:2])
        print('All',all_imgs,'images decoded. Local vision worker accepts blank frames offline. No camera accessed.')
        ctx.close()
    except Exception:
        print('Errors',errors, 'last',events[-3:])
        if not p.is_closed():
            print(p.locator('body').inner_text()[-320:])
            p.screenshot(path=VOID/'web-media-fail.png')
        raise
    finally:
        b.close()
        server.shutdown()
        server.server_close()
