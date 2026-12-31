"""Follow links rendered in real chapters. Only serve the local website.
A cached launch must not grant camera access or change a running focus session.
"""
from view import sync_playwright,launch,VOID,P
from http.server import ThreadingHTTPServer,SimpleHTTPRequestHandler
from threading import Thread
from functools import partial
import json
class Serve(SimpleHTTPRequestHandler):
    def log_message(self,*a):pass
    def do_GET(self):
        try:super().do_GET()
        except (BrokenPipeError, ConnectionResetError):pass

topics=json.loads((P/'src/help/topics.json').read_text('utf8'))
targets={
    'time':'#dur1','skins':'[data-skin="2"]','pet':'[name=shoes]',
    'coat':'#glazeInfo','audio':'[data-layer="rain"]','ritual':'[name=launch]',
    'today':'#captureText','jot':'[name=thought]','desk':'#foldDesk','eye':'#eyeStart',
    'device':'#autoFold','settings':'[name=file]','cache':'#webCache','cat':'#turnSoft',
    'home':'#play','return':'#helpQuery','figures':'.psheet h2','stats':'#planner'
}
assert set(targets)=={t['command'] for t in topics}
server=ThreadingHTTPServer(('127.0.0.1',0),partial(Serve,directory=str(P/'dist/site')))
Thread(target=server.serve_forever,daemon=True).start()
root='http://127.0.0.1:%d/'%server.server_port
with sync_playwright() as s:
    b=launch(s)
    ctx=b.new_context(viewport={'width':390,'height':844},has_touch=True)
    ctx.add_init_script("""window.cameraRequested=false
    if (navigator.mediaDevices) navigator.mediaDevices.getUserMedia=async()=>{
        window.cameraRequested=true;throw new Error("camera access")
    }""")
    errors=[]
    def tab():
        p=ctx.new_page()
        p.set_default_timeout(15500)
        p.on('pageerror',lambda e:errors.append(str(e)[:160]))
        return p
    p=tab()
    try:
        p.goto(root+'guide/')
        links={}
        for i,t in enumerate(topics):
            p.locator('#list button').nth(i).click()
            links[t['command']]=p.locator('#webLink').evaluate('e=>e.href')
        assert len(set(links.values()))==len(links)==18
        p.goto(root+'play/')
        p.tap('#settings')
        p.wait_for_function("()=>document.querySelector('#webCache').innerText.includes('已缓存全部')",timeout=40000)
        p.tap('#done')
        assert '暂停' not in p.inner_text('#play')
        p.tap('#play')
        p.wait_for_function("()=>document.querySelector('#play').innerText.includes('暂停')")
        p.close()
        ctx.set_offline(True)
        for command,url in list(links.items())+[('unknown',root+'play/?guide=play')]:
            p=tab()
            p.goto(url)
            p.wait_for_selector('#play',state='attached')
            if command in ('cat','coat'):
                p.wait_for_selector('#helpGo')
                assert p.inner_text('.helpBody h3')==next(t['title'] for t in topics if t['command']==command)
                p.tap('#helpGo')
            p.wait_for_selector(targets.get(command,'#play'))
            if command=='stats':assert '统计复盘' in p.inner_text('#planner')
            if command=='figures':assert '计时摆件' in p.inner_text('.psheet h2')
            if command=='unknown':assert p.is_hidden('#mask')
            assert p.evaluate("!location.search && !window.cameraRequested && !window.lab")
            assert '暂停' in p.locator('#play').text_content(),command
            if command in ('pet','coat','eye','time','cache'):
                p.screenshot(path=VOID/('link-'+command+'.png'))
            assert not errors,errors
            p.close()
            print(command,'OK',flush=True)
        print('18 distinct guide links opened offline. Camera untouched, timer running, unknown route ignored.')
    except Exception:
        print('Failed',p.url,errors[:3])
        if not p.is_closed():p.screenshot(path=VOID/'link-problem.png')
        raise
    finally:
        b.close()
        server.shutdown()
        server.server_close()
