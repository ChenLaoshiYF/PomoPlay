"""Emit a portable HarmonyOS Stage project, and an API-26 OpenHarmony test build."""
import os,json,sys,subprocess as sp,tempfile,shutil,zipfile
from pathlib import Path
root=Path(__file__).resolve().parents[1]
def generate(d,oh):
 def write(name,data):
  path=d/name;path.parent.mkdir(parents=True,exist_ok=True)
  path.write_text(data if isinstance(data,str) else json.dumps(data,ensure_ascii=False,indent=2),encoding='utf8')
 def copy(src,to):
  dest=d/to;dest.parent.mkdir(parents=True,exist_ok=True);shutil.copyfile(root/src,dest)
 ver='6.0.0' if oh else '5.0.0'
 target=dict(name='default',compatibleSdkVersion=12,compileSdkVersion='26.0.0',targetSdkVersion='26.0.0',runtimeOS='OpenHarmony') if oh else dict(name='default',compatibleSdkVersion='5.0.0(12)',targetSdkVersion='5.0.0(12)',runtimeOS='HarmonyOS')
 shutil.copytree(root/'platform/harmony',d,dirs_exist_ok=True)
 write('build-profile.json5',dict(app=dict(signingConfigs=[],products=[target],buildModeSet=[dict(name=m) for m in ['debug','release']]),modules=[dict(name='entry',srcPath='./entry',targets=[dict(name='default',applyToProducts=['default'])])]))
 write('entry/build-profile.json5',dict(apiType='stageMode',targets=[dict(name='default')]))
 for p,typ in [('', 'appTasks'),('entry/', 'hapTasks')]:
  write(p+'hvigorfile.ts',"import { "+typ+" } from '@ohos/hvigor-ohos-plugin';\nexport default {system: "+typ+", plugins: []};\n")
  # This is the OHPM wrapper. Hvigor requires a nonzero major here.
  # The installable app keeps the release version in AppScope/app.json5.
  config=dict(name='entry' if p else 'pomoplay',version='1.0.0',dependencies={})
  if not p:config['modelVersion']=ver
  write(p+'oh-package.json5',config)
 write('hvigor/hvigor-config.json5',dict(modelVersion=ver,dependencies={}))
 write('AppScope/app.json5',dict(app=dict(bundleName='cn.yifan.pomoplay',vendor='PomoPlay',versionCode=7,versionName='0.7.0',icon='$media:mark',label='$string:app_name')))
 mod='entry/src/main/'
 ability=dict(name='EntryAbility',srcEntry='./ets/entryability/EntryAbility.ets',exported=True,launchType='singleton',orientation='auto_rotation_restricted',icon='$media:mark',label='$string:app_name',startWindowIcon='$media:mark',startWindowBackground='$color:launch',skills=[dict(entities=['entity.system.home'],actions=['ohos.want.action.home'])])
 write(mod+'module.json5',dict(module=dict(name='entry',type='entry',mainElement='EntryAbility',deviceTypes=['default' if oh else 'phone','tablet','2in1'],deliveryWithInstall=True,installationFree=False,pages='$profile:main_pages',abilities=[ability],requestPermissions=[dict(name='ohos.permission.VIBRATE'),dict(name='ohos.permission.CAMERA',reason='$string:eye_camera',usedScene=dict(abilities=['EntryAbility'],when='inuse'))])))
 for base in ['AppScope/']:
  write(base+'resources/base/element/string.json',dict(string=[dict(name='app_name',value='番茄小憩')]))
  copy('assets/launch.png',base+'resources/base/media/mark.png')
 write(mod+'resources/base/element/string.json',dict(string=[dict(name='eye_camera',value='仅在手动开启后在本机估算双眼位置，离开桌钟时关闭。')]))
 write(mod+'resources/base/element/color.json',dict(color=[dict(name='launch',value='#FAF9F5')]))
 write(mod+'resources/base/profile/main_pages.json',dict(src=['pages/Index']))
 copy('dist/index.html',mod+'resources/rawfile/index.html')
with tempfile.TemporaryDirectory(prefix='pomo-stage-',ignore_cleanup_errors=True) as tmp:
 d=Path(tmp)/'PomoPlay';generate(d,False)
 with zipfile.ZipFile(root/'dist/PomoPlay-HarmonyOS-Stage.zip','w',compression=8) as z:
  for p in d.rglob('*'):
   if p.is_file():z.write(p,p.relative_to(tmp))
 if '--project-only' in sys.argv:sys.exit()
 d=Path(tmp)/'open';generate(d,True)
 sdk=Path(os.environ['OHOS_BASE_SDK_HOME'])
 modules=Path(os.environ.get('HVIGOR_HOME',sdk.parent/'hvigor'))/'node_modules'
 cli=modules/'@ohos/hvigor/bin/hvigor.js'
 (d/'local.properties').write_text('sdk.dir='+sdk.as_posix()+'\n')
 sp.run(['node',cli,'--mode','module','-p','module=entry@default','-p','product=default','-p','buildMode=release','assembleHap','--no-daemon'],cwd=d,env=dict(os.environ,NODE_PATH=str(modules)),check=True)
 hap=next(d.glob('entry/build/default/outputs/default/*-unsigned.hap'))
 with zipfile.ZipFile(hap) as z:
  assert z.read('resources/rawfile/index.html')==(root/'dist/index.html').read_bytes()
  assert len(z.read('ets/modules.abc'))>400 and z.testzip() is None
  app=json.loads(z.read('module.json'))['app']
  assert app.get('buildMode')=='release' and not app.get('debug')
 shutil.copy(hap,root/'dist/PomoPlay-OpenHarmony-unsigned.hap')
