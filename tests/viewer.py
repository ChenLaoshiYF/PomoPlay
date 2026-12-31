"""Offline end-to-end tracking using an injected deterministic canvas stream.
No device media APIs are called. All scene pixels are from skimage's astronaut.
"""
from view import launch,attach,sync_playwright,VOID
from vision import samples,cv2
import base64
frames=['data:image/png;base64,'+base64.b64encode(cv2.imencode('.png',cv2.cvtColor(img,cv2.COLOR_RGB2BGR))[1]).decode() for img in samples()]
with sync_playwright() as s:
 b=launch(s)
 p=attach(b,390,844,True)
 p.set_default_timeout(7500)
 errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.evaluate("""async urls=>{
 let canvas=document.createElement('canvas')
 canvas.width=canvas.height=192
 let ctx=canvas.getContext('2d')
 let images=await Promise.all(urls.map(async u=>{let img=new Image();img.src=u;await img.decode();return img}))
 let frame=1
 window.setFrame=n=>{frame=n}
 setInterval(()=>ctx.drawImage(images[frame],0,0),50)
 window.calls=0
 Object.defineProperty(navigator,'mediaDevices',{configurable:true,value:{getUserMedia:async args=>{
  window.calls++
  if(args.audio!==false)throw Error('No sound capture expected')
  if(window.mock==='denied')throw new DOMException('no','NotAllowedError')
  const stream=canvas.captureStream(12)
  window.stream=stream
  if(window.mock==='slow')await new Promise(done=>window.release=done)
  return stream
 }}})
}""",frames)
 def shot(k):p.screenshot(path=VOID/(k+'7.png'))
 def wait(expr):
    for i in range(85):
        if p.evaluate(expr):return
        p.wait_for_timeout(100)
    raise AssertionError((expr,p.locator('#eyeState').text_content(),p.evaluate('[calls,lab.desk.stage.fold]')))
 def stopped():wait("!lab.desk.camera && stream.getTracks().every(t=>t.readyState==='ended')")
 p.click('#deskEntry');p.click('#foldAngle')
 assert p.evaluate("calls===0")
 shot('calibration')
 p.click('#eyeStart')
 wait("document.getElementById('eyeState').textContent.includes('跟随中')")
 p.click('#eyeCenter')
 shot('camera')
 p.click('#foldDone')
 p.evaluate("setFrame(2)")
 wait("lab.desk.stage.fold.x>1 && lab.desk.stage.fold.z>10.5")
 shot('leftEye')
 p.tap('#foldShape')
 for width in [390,320,280,430,450,844]:
    p.set_viewport_size({'width':width,'height':390 if width>700 else 810})
    p.wait_for_timeout(120)
    assert p.evaluate("""()=>{
      const nodes=[...document.querySelectorAll('#foldHUD button')].filter(b=>b.offsetWidth)
      const boxes=nodes.map(b=>b.getBoundingClientRect())
      return nodes.length===4&&boxes.every(({x,y,width,height},i)=>
        x>=0&&x+width<=innerWidth&&(!i||x>=boxes[i-1].right)&&
        nodes[i].contains(document.elementFromPoint(x+width/2,y+height/2)))
    }"""),width
 p.set_viewport_size({'width':390,'height':844})
 shot('rotateEye')
 p.tap('#foldTurn')
 wait('lab.desk.stage.toy.turns===1')
 p.evaluate("setFrame(3)")
 wait('lab.desk.stage.fold.x<-.4')
 shot('rightEye')
 p.evaluate("setFrame(5)")
 wait("document.getElementById('eyeState').textContent.includes('多人')")
 p.evaluate("setFrame(4)")
 wait("document.getElementById('eyeState').textContent.includes('未看清')")
 p.click('#eyeLight')
 stopped()
 p.click('#foldAngle')
 p.evaluate("window.mock='denied'")
 p.click('#eyeStart')
 wait("document.getElementById('eyeState').textContent.includes('未授权')")
 assert p.evaluate("!lab.desk.camera")
 p.evaluate("window.mock='slow'")
 p.click('#eyeStart')
 wait("window.calls===3")
 p.click('#eyeStart')
 p.evaluate("window.release()")
 stopped()
 p.evaluate("window.mock='';setFrame(1)")
 p.click('#eyeStart')
 wait("window.calls===4")
 p.evaluate("window.dispatchEvent(new Event('pomo-suspend'))")
 stopped()
 p.click('#eyeStart')
 wait("window.calls===5")
 p.click('#foldDone');p.click('#foldBack');stopped()
 assert not errors,errors
 assert p.evaluate("""()=>!Object.keys(localStorage).some(k=>/camera|gaze|viewpoint|landmark/i.test(k))""")
 b.close()
 print('mock stream, move, distance, multiple viewers, loss, deny, late permission, suspend, exit OK')
