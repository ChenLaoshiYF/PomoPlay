"""Check guide lookup, topic links, illustrations, narrow widths and captions."""
from view import sync_playwright, launch, P, VOID
from http.server import ThreadingHTTPServer, SimpleHTTPRequestHandler
from functools import partial
from threading import Thread
import json,sys,re

topics=json.loads((P/'src/help/topics.json').read_text('utf8'))
gallery=json.loads((P/'src/help/gallery.json').read_text('utf8'))
assert {x['command'] for x in topics} == set(gallery['routes'])
server=None
if len(sys.argv)>1:
    base=sys.argv[1].rstrip('/')+'/'
else:
    class Handler(SimpleHTTPRequestHandler):
        def log_message(self,*args):pass
        def do_GET(self):
            # Mirror byte-range requests supported by Pages. The basic
            # Python handler ignores Range, which disables seeking in Edge.
            try:
                if self.path!='/media/tour.mp4':
                    return super().do_GET()
                data=(P/'dist/site/media/tour.mp4').read_bytes()
                size=len(data)
                match=re.fullmatch(r'bytes=([0-9]+)-([0-9]*)', self.headers.get('Range',''))
                start,stop=0,size-1
                if match:
                    start=int(match[1])
                    stop=min(stop,int(match[2] or stop))
                    if start>stop:
                        self.send_response(416)
                        self.send_header('Content-Range',f'bytes */{size}')
                        self.end_headers()
                        return
                self.send_response(206 if match else 200)
                self.send_header('Content-Type','video/mp4')
                self.send_header('Accept-Ranges','bytes')
                self.send_header('Content-Length',str(stop-start+1))
                if match:self.send_header('Content-Range',f'bytes {start}-{stop}/{size}')
                self.end_headers()
                self.wfile.write(data[start:stop+1])
            except (BrokenPipeError,ConnectionResetError):pass
    server=ThreadingHTTPServer(('127.0.0.1',0),partial(Handler,directory=str(P/'dist/site')))
    Thread(target=server.serve_forever,daemon=True).start()
    base='http://127.0.0.1:%d/'%server.server_port
with sync_playwright() as s:
    b=launch(s)
    p=b.new_page(viewport={'width':1440,'height':900},has_touch=True)
    p.set_default_timeout(14000 if server else 100000)
    errors=[]
    p.on('pageerror',lambda e:errors.append(str(e)[:250]))
    p.on('console',lambda m:errors.append(m.text[:215]) if m.type=='error' else None)
    try:
        root=base+'guide/'
        p.goto(root+'#3')
        p.wait_for_selector('#list button[aria-current=true]')
        assert p.inner_text('#title')==topics[2]['title']
        p.evaluate('document.fonts.ready')
        seen=set()
        for w,h in [(1440,900),(1120,744),(820,980),(390,844),(320,625)]:
            p.set_viewport_size(dict(width=w,height=h))
            for i,t in enumerate(topics):
                p.locator('#list button').nth(i).click()
                p.evaluate("document.getElementById('image').decode()")
                assert p.url==root+'#'+str(i+1),p.url
                assert p.inner_text('#title')==t['title']
                assert p.locator('#steps li').all_text_contents()==t['steps']
                assert p.locator('#webLink').get_attribute('href').startswith('../play/')
                assert p.evaluate('document.documentElement.scrollWidth')<=w,(w,i)
                if w==1440:
                    num=p.locator('#thumbs button').count()
                    for x in range(num or 1):
                        if num:p.locator('#thumbs button').nth(x).click()
                        p.evaluate("document.getElementById('image').decode()")
                        seen.add(p.locator('#image').get_attribute('src'))
                    p.click('#picture')
                    assert p.is_visible('#large')
                    p.click('#close')
                # WebKit's screenshot shim attempts to inject an inline
                # stylesheet; keep CSP intact and capture the page via Edge.
                if b.browser_type.name!='webkit' and (w,i) in [(1440,0),(390,2),(320,6)]:
                    p.screenshot(path=VOID/f'public-guide-{w}.png',full_page=True)
            print(w,'18 chapters OK',flush=True)
        assert seen=={v[0] for v in gallery['files'].values()}
        p.fill('#search','三层')
        assert p.inner_text('#title')==topics[6]['title']
        p.fill('#search','换鞋')
        assert p.inner_text('#title')==topics[3]['title']
        p.fill('#search','missing999')
        assert p.is_visible('#empty')
        p.click('#reset')
        p.click('#next')
        assert p.inner_text('#title')==topics[4]['title']
        p.click('#prev')
        assert p.inner_text('#title')==topics[3]['title']
        p.evaluate("document.getElementById('film').muted=true")
        p.click('#movie')
        p.wait_for_function("""()=>{const f=document.querySelector('video')
           return f.currentTime>.15 && f.textTracks[0].cues?.length>=16 && f.duration===52}""")
        assert p.evaluate("document.querySelector('video').textTracks[0].mode==='showing'")
        assert p.locator('#transcript button').count()==17
        p.click('#transcript summary')
        if b.browser_type.name!='webkit':
            p.screenshot(path=VOID/'public-guide-video.png')
        p.locator('#transcript button').nth(11).click()
        p.wait_for_function("()=>{const e=document.querySelector('video');return !e.seeking&&e.currentTime>=34.82&&e.currentTime<40}")
        print('Video seek verified at',p.evaluate("document.querySelector('video').currentTime"),flush=True)
        p.keyboard.press('Escape')
        p.wait_for_function("()=>document.querySelector('video').paused")
        p.locator('.brand').click()
        p.wait_for_function("()=>location.hash==='#1'")
        p.goto(root+'?tour=text')
        p.wait_for_selector('#transcript[open]')
        assert p.evaluate("document.querySelector('video').paused")
        assert '明信片' in p.locator('#transcript button').first.inner_text()
        p.keyboard.press('Escape')
        assert p.locator('footer a').get_attribute('href').endswith('v'+json.loads((P/'package.json').read_text('utf8'))['version'])
        assert not errors,errors
        print(len(seen),'illustrations, direct chapter link, lookup, next and previous, dialog, video and captions OK')
    except Exception:
        print(errors[:5])
        p.screenshot(path=VOID/'public-guide-problem.png')
        raise
    finally:
        b.close()
        if server:server.shutdown();server.server_close()
