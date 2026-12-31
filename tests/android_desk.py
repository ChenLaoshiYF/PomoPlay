"""Run on PomoTest with the 900x1830 emulated hinge. No cameras accessed here."""
import time
from pathlib import Path
from PIL import Image
from android import adb,shell,snap,launch,tap

def sensor(deg):
    assert 'OK' in adb('emu','sensor','set','hinge-angle0',deg).decode()
    time.sleep(1.05)
def measure(name):
    snap(name)
    im=Image.open(Path('../checks')/('android-'+name+'.png')).convert('RGB')
    w,h=im.size
    assert (w,h)==(900,1830)
    bands=[]
    for y in range(480,1380):
        bands.append(sum(max(im.getpixel((x,y)))>36 for x in range(90,w-90,6)))
    live=[i+480 for i,v in enumerate(bands) if v>22]
    assert live, 'clock missing'
    print('painted bounds, rows near hinge',live[0],live[-1],bands[435-1:435+2],flush=True)
    assert live[0]<780 and live[-1]>1100 and min(bands[420:450])>40
if __name__=='__main__':
    sensor(180)
    launch()
    time.sleep(1.8)
    snap('native7')
    print(shell('settings','get','global','display_features'))
    sensor(92)
    measure('twin7')
    sensor(119)
    measure('twin119')
    tap(448,1550)
    sensor(179)
    snap('unfolded7')
    print(adb('logcat','-d','-t','1800','-s','PomoPlay:W','AndroidRuntime:E','chromium:E').decode(errors='replace')[-480:])
