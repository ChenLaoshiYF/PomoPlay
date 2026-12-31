"""Build with existing Android SDK + JDK. A local test key is kept out of source and packages."""
from pathlib import Path
from android_libs import dependencies,services
import os,shutil,subprocess as sp,zipfile,tempfile,sys
top=Path(__file__).resolve().parents[1]
fold_probe='--fold-probe' in sys.argv
probe='--probe' in sys.argv or fold_probe
dest=top/('dist/PomoPlay-Probe.apk' if probe else 'dist/PomoPlay-Android.apk')
sdk=Path(os.environ['ANDROID_HOME'])
tools=sdk/'build-tools/35.0.0';api=sdk/'platforms/android-34/android.jar'
src=top/'platform/android'
def cmd(*args):sp.run([str(s) for s in args],check=True)
bat='.bat' if os.name=='nt' else ''
exe='.exe' if os.name=='nt' else ''
with tempfile.TemporaryDirectory(prefix='pomo-apk-') as w:
 d=Path(w);(d/'res/drawable-nodpi').mkdir(parents=True);(d/'assets').mkdir();(d/'classes').mkdir()
 shutil.copy(top/'assets/icon.png',d/'res/drawable-nodpi/icon.png')
 shutil.copy(top/'dist/index.html',d/'assets/index.html')
 if (src/'res').exists():shutil.copytree(src/'res',d/'res',dirs_exist_ok=True)
 jars=dependencies(d)
 manifest=src/'AndroidManifest.xml'
 sources=sorted(src.glob('*.java'))
 if probe:
  # Separate application ID and data directory. Production builds never inject the probe.
  for p in [manifest,*sources]:
   data=p.read_text('utf8').replace('cn.yifan.pomoplay','cn.yifan.pomoplay.probe').replace('web.loadUrl(PAGE);','web.loadUrl(PAGE+"#lab");')
   data=data.replace('if(PAGE.equals(req.getUrl().toString()))','if(PAGE.equals(req.getUrl().toString())||(PAGE+"#lab").equals(req.getUrl().toString()))')
   data=data.replace('if(m.messageLevel()==ConsoleMessage.MessageLevel.ERROR)','if(m.message().startsWith("PomoCheck"))android.util.Log.i("PomoCheck",m.message());else if(m.messageLevel()==ConsoleMessage.MessageLevel.ERROR)')
   (d/p.name).write_text(data,encoding='utf8')
  manifest=d/manifest.name
  sources=[d/p.name for p in sources]
  page=d/'assets/index.html'
  js=(top/('tests/fold-probe.js' if fold_probe else 'tests/probe.js')).read_text('utf8')
  page.write_text(page.read_text('utf8').replace('</body>', '<script>'+js+'</script></body>'),encoding='utf8')
 aapt=tools/('aapt2'+exe)
 cmd(aapt,'compile','--dir',d/'res','-o',d/'resources.zip')
 cmd(aapt,'link','--java',d/'gen','-I',api,'--manifest',manifest,'-A',d/'assets','-o',d/'app.apk',d/'resources.zip')
 cmd('javac','-J-Duser.language=en','-Xlint:-options','-encoding','UTF-8','-source','8','-target','8','-bootclasspath',str(tools/'core-lambda-stubs.jar')+os.pathsep+str(api),'-classpath',os.pathsep.join(map(str,jars)),'-d',d/'classes',*sources,*sorted((d/'gen').rglob('*.java')))
 cmd(tools/('d8'+bat),'--lib',api,'--min-api',26,'--output',d,*jars,*sorted((d/'classes').rglob('*.class')))
 with zipfile.ZipFile(d/'app.apk','a') as f:
  for dex in sorted(d.glob('classes*.dex')):f.write(dex,dex.name)
  services(jars,f)
 cmd(tools/('zipalign'+exe),'-f','4',d/'app.apk',d/'aligned.apk')
 key=Path(os.environ.get('POMOPLAY_TEST_KEY',top.parent/'pomoplay-debug.jks'))
 if not key.exists():
  cmd('keytool','-genkeypair','-keystore',key,'-storepass','android','-keypass','android','-alias','androiddebugkey','-dname','CN=PomoPlay Test','-keyalg','RSA','-keysize','2048','-validity','3650')
 cmd(tools/('apksigner'+bat),'sign','--ks',key,'--ks-pass','pass:android','--v4-signing-enabled','false','--out',dest,d/'aligned.apk')
 cmd(tools/('apksigner'+bat),'verify','--verbose',dest)
 with zipfile.ZipFile(dest) as f:assert f.read('assets/index.html')==(d/'assets/index.html').read_bytes()
 print('Verified',dest,dest.stat().st_size)
