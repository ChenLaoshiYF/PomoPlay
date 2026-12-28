import time,subprocess as sp,io,os
from pathlib import Path
from PIL import Image
SERIAL=os.getenv('POMO_ANDROID_SERIAL','emulator-5572')
def adb(*args):
 if not (SERIAL.startswith('emulator-') and SERIAL[9:].isdigit()):
  raise RuntimeError('Use a disposable PomoTest AVD for this test.')
 base=['adb','-s',SERIAL]
 name=sp.check_output([*base,'emu','avd','name'],timeout=10).decode().splitlines()
 if not name or name[0].strip()!='PomoTest':
  raise RuntimeError('This test installs an APK and taps the screen. Use a PomoTest AVD.')
 return sp.check_output([*base,*map(str,args)],timeout=55)
def shell(*args):return adb("shell",*args).decode(errors='replace')
def snap(name):
 time.sleep(1.25)
 im=Image.open(io.BytesIO(adb("exec-out","screencap","-p")))
 Path('../checks').mkdir(exist_ok=True)
 im.save(Path('../checks')/('android-'+name+'.png'))
 im.resize((360,732)).save(Path('../checks')/('a-'+name+'.png'))
def tap(x,y):shell('input','tap',x,y)
def launch():
 print(adb('install','-r','dist/PomoPlay-Android.apk'))
 print(shell('am','start','-W','-n','cn.yifan.pomoplay/.MainActivity'))
 time.sleep(4)
if __name__=='__main__':
 launch();snap('home')
 tap(453,1114);time.sleep(.59);tap(162,1639);time.sleep(1);snap('cat')
 shell('input','swipe',458,910,664,857,633)
 shell('input','keyevent',4);snap('clock')
 print(adb('logcat','-d','-t','800','-s','PomoPlay:E','AndroidRuntime:E','chromium:E').decode(errors='replace')[-400:])
