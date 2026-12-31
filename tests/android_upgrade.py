"""Replay on a fresh, read-only PomoTest with the 900x1830 flip profile.

Usage: python tests/android_upgrade.py PATH_TO_RELEASED_0.7.0_APK
This installs two versions on the disposable AVD. It refuses existing installs,
data wipes, physical devices, different AVD names and unrelated packages.
"""
import hashlib
import sys
import time
from pathlib import Path
from PIL import Image,ImageChops,ImageStat
from android import adb,shell,tap,snap,launch
from android_desk import sensor,measure

package='cn.yifan.pomoplay'
component=package+'/.MainActivity'
def press(x,y,wait=.6):
    tap(round(x*2.5),round(y*2.5))
    time.sleep(wait)
def screen(key):
    snap('update-'+key)
    im=Image.open('../checks/android-update-'+key+'.png').convert('RGB')
    assert im.size==(900,1830)
    print(key,flush=True)
    return im
def distance(a,b,rect):
    diff=ImageChops.difference(a.crop(rect),b.crop(rect))
    return round(sum(ImageStat.Stat(diff).mean)/3,2)
def version(expected):
    report=shell('dumpsys','package',package)
    assert 'versionName='+expected in report
    print('App version',expected,flush=True)
def run(old):
    assert hashlib.sha256(old.read_bytes()).hexdigest()=='6cbff7bda70419dce6967abd36d460167962f19aea94075be34cc6b71bbf1e79'
    assert '900x1830' in shell('wm','size')
    assert not shell('pm','list','packages',package).strip(),'Existing data. Start a clean disposable PomoTest.'
    sensor(180)
    print('Candidate',hashlib.sha256(Path('dist/PomoPlay-Android.apk').read_bytes()).hexdigest(),flush=True)
    print(adb('install',old))
    version('0.7.0')
    print(shell('am','start','-W','-n',component))
    time.sleep(6)
    base=screen('original')
    press(334,51)
    press(176,135)
    press(289,530)
    press(308,702)
    press(330,72)
    press(175,437)
    before=screen('running')
    print('Start surface change',distance(base,before,(30,74,532,182)))
    assert distance(base,before,(30,74,532,182))>90
    launch()
    version('0.7.1')
    time.sleep(2)
    after=screen('resumed')
    title=(30,74,532,182)
    assert distance(before,after,title)<3
    assert distance(before,after,(337,1051,566,1129))<6
    assert distance(before,after,(488,903,616,1002))>3
    sensor(92)
    measure('update-92')
    sensor(119)
    measure('update-119')
    press(178,625)
    sensor(179)
    screen('paused')
    press(176,436)
    press(334,51)
    screen('settings')
    press(249,231)
    screen('help')
    press(212,393)
    screen('shoes-link')
    press(175,585)
    screen('pet')
    press(325,548)
    screen('shoes')
    press(250,468)
    screen('tiger')
    press(320,704)
    press(311,696)
    wearing=screen('worn')
    press(204,473)
    press(284,244)
    screen('festival')
    press(58,528)
    screen('preview')
    shell('input','keyevent',4)
    cancel=screen('cancel')
    badge=(42,355,88,403)
    assert distance(wearing,cancel,badge)<2
    press(220,475)
    press(287,241)
    press(58,528)
    press(310,702)
    time.sleep(2)
    worn=screen('saved')
    assert distance(worn,cancel,badge)>30
    shell('am','force-stop',package)
    print(shell('am','start','-W','-n',component))
    time.sleep(6)
    screen('reopen')
    press(312,694)
    restored=screen('restored')
    assert distance(restored,worn,badge)<3
    # The mascot bobs when idle. Count the gold pixels in both shoes
    # instead of comparing the pose to a frame at another point in time.
    def shoes(frame):
        return sum(r>176 and 100<g<201 and b<60 for y in range(725,827)
                   for r,g,b in (frame.getpixel((x,y)) for x in range(247,470)))
    print('Tiger shoe gold pixels',shoes(worn),shoes(restored))
    assert shoes(worn)>1000 and shoes(restored)>1000
    assert abs(shoes(worn)-shoes(restored))<250
    press(333,52)
    press(250,231)
    press(206,541)
    screen('coat-link')
    press(202,593)
    screen('coat')
    shell('input','swipe',478,1257,478,580,420)
    time.sleep(.7)
    press(90,630)
    screen('chocolate')
    press(304,585)
    press(52,357)
    press(98,631)
    screen('ice')
    press(300,585)
    shell('input','swipe',448,694,448,1382,385)
    screen('three')
    press(326,161)
    shell('input','swipe',401,765,467,831,360)
    broken=screen('peeled')
    press(105,631)
    shell('input','swipe',495,760,470,845,730)
    hit=screen('crack')
    press(165,533)
    undo=screen('undo')
    press(209,533)
    redo=screen('redo')
    center=(340,675,593,902)
    delta=distance(hit,broken,center)
    back=distance(undo,broken,center)
    again=distance(redo,hit,center)
    print('Shell pixel change, undo and redo residuals',delta,back,again)
    assert delta>4 and back<delta and again<delta
    shell('input','keyevent',4)
    screen('clock')
    faults=adb('logcat','-d','-t','2500','-s','PomoPlay:E','AndroidRuntime:E').decode(errors='replace')
    assert 'FATAL EXCEPTION' not in faults
    print('Upgrade, hinge angles, settings, shoe preview, cancel, save, process restart, three layers, undo and redo OK')
if __name__=='__main__':
    run(Path(sys.argv[1]))
