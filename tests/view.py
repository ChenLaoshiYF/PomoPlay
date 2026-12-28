from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,json
P=Path(__file__).resolve().parents[1]
VOID=P.parent/'checks'
VOID.mkdir(exist_ok=True)
url=(P/'dist/index.html').as_uri()+'#lab'
def attach(browser,w=1360,h=850,touch=False):
    p=browser.new_page(viewport={'width':w,'height':h},has_touch=touch)
    p.on("console",lambda m:print(m.type,m.text[:1000]) if m.type=='error' else None)
    p.on('pageerror',lambda m:print("PAGE ERROR",str(m)[:700],str(m.stack)[:500]))
    p.goto(url)
    for _ in range(150):
        if p.evaluate("!!window.lab"):break
        p.wait_for_timeout(60)
    assert p.evaluate("!!window.lab")
    p.evaluate('lab.ready')
    return p
def launch(s):
    import os
    if os.getenv('POMO_ENGINE')=='edge':
        return s.chromium.launch(channel='msedge',headless=True,args=['--enable-gpu','--enable-webgl'])
    if os.getenv('POMO_ENGINE')=='webkit':
        return s.webkit.launch()
    exe=next((Path.home()/'AppData/Local/ms-playwright').glob('chromium_headless_shell-*/*/chrome-headless-shell.exe'),None)
    return s.chromium.launch(executable_path=exe,args=['--enable-unsafe-swiftshader','--disable-dev-shm-usage'])
if __name__=='__main__':
 with sync_playwright() as s:
    b=launch(s);p=attach(b)
    w=int(sys.argv[1]) if len(sys.argv)>1 else 1280
    h=int(sys.argv[2]) if len(sys.argv)>2 else 800
    p.set_viewport_size({'width':w,'height':h})
    name='home'
    if len(sys.argv)>3:
        name=sys.argv[3]
        if name!='home':p.evaluate('id=>lab.open(lab.toys.find(t=>t.id===id))',name)
    p.wait_for_timeout(480)
    print(p.evaluate('()=>[!!lab.stage.renderer,lab.stage.frames,lab.stage.w,lab.stage.h]'))
    p.screenshot(path=VOID/f'{name}{w}.png')
    b.close()
