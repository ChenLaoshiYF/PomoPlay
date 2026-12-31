"""Build arm64 and x86_64 slices using existing Clang + Mach-O lld, then form a FAT executable."""
import os,struct,tempfile,subprocess as sp,plistlib,zipfile,shutil,sys
from pathlib import Path
root=Path(__file__).resolve().parents[1]
llvm=Path(os.environ.get('POMO_LLVM',Path(os.environ.get('OHOS_BASE_SDK_HOME',''))/'26.0.0/native/llvm/bin'))
ext='.exe' if os.name=='nt' else ''
def tool(n):
 return str(llvm/(n+ext)) if (llvm/(n+ext)).exists() else shutil.which(n)
clang=tool('clang');link=tool('ld64.lld')
symbols='objc_getClass sel_registerName objc_msgSend objc_autoreleasePoolPush objc_autoreleasePoolPop objc_allocateClassPair objc_registerClassPair class_addMethod'.split()
binary=[]
with tempfile.TemporaryDirectory(prefix='pomo-mac-') as t:
 d=Path(t);libs=[]
 # Text-based link interfaces only. The OS provides all runtime implementations.
 for name,path,syms in [('System','/usr/lib/libSystem.B.dylib',['dyld_stub_binder']),('objc','/usr/lib/libobjc.A.dylib',['_'+s for s in symbols]),('AppKit','/System/Library/Frameworks/AppKit.framework/Versions/C/AppKit',[]),('WebKit','/System/Library/Frameworks/WebKit.framework/Versions/A/WebKit',[])]:
  file=d/(name+'.tbd')
  file.write_text("--- !tapi-tbd-v3\narchs: [ x86_64, arm64 ]\nplatform: macosx\ninstall-name: '"+path+"'\ncurrent-version: 1.0\ncompatibility-version: 1.0\nexports:\n  - archs: [ x86_64, arm64 ]\n    symbols: [ "+', '.join(syms)+" ]\n...\n")
  libs.extend(['-needed_library',str(file)])
 for arch in ['x86_64','arm64']:
  obj=d/(arch+'.o');exe=d/('PomoPlay-'+arch)
  sp.run([clang,'-target',arch+'-apple-macos12','-fno-stack-protector','-Oz','-ffreestanding','-fblocks','-c',root/'platform/macos/main.c','-o',obj],check=True)
  sp.run([link,'-arch',arch,'-platform_version','macos','12.0','14.0','-Z','-adhoc_codesign','-o',exe.name,obj,*libs],cwd=d,check=True)
  data=exe.read_bytes()
  assert str(d).encode() not in data, 'Unexpected build directory in Mach-O'
  magic,cpu,sub,filetype,ncmd,sz,flags,reserved=struct.unpack_from('<8I',data)
  assert magic==0xfeedfacf and filetype==2
  cur=32;cmds=[];paths=[]
  for i in range(ncmd):
   kind,size=struct.unpack_from('<II',data,cur);cmds.append(kind)
   if kind==12:paths.append(data[cur+24:cur+size].split(b'\0')[0].decode())
   cur+=size
  assert 0x1d in cmds and 0x80000028 in cmds and len(paths)==4,(cmds,paths)
  print(arch,len(data),'Mach-O executable, LC_MAIN, LC_CODE_SIGNATURE',paths)
  binary.append((cpu,sub,data))
 fat=bytearray(16384);struct.pack_into('>II',fat,0,0xcafebabe,len(binary))
 for i,(cpu,sub,data) in enumerate(binary):
  start=len(fat);struct.pack_into('>IIIII',fat,8+20*i,cpu,sub,start,len(data),14);fat.extend(data)
  if i==0:fat.extend(bytes(-len(fat)%16384))
 info=dict(CFBundleIdentifier='cn.yifan.pomoplay',CFBundleName='PomoPlay',CFBundleDisplayName='番茄小憩',CFBundlePackageType='APPL',CFBundleExecutable='PomoPlay',CFBundleVersion='8',CFBundleShortVersionString='0.7.1',NSCameraUsageDescription='仅在你开启桌钟双眼跟随后，用摄像头在本机计算相对视点。退出或切至后台即关闭，不保留影像。',CFBundleIconFile='PomoPlay.icns',LSMinimumSystemVersion='12.0',NSHighResolutionCapable=True,NSPrincipalClass='NSApplication',CFBundleDevelopmentRegion='zh_CN')
 with zipfile.ZipFile(root/'dist/PomoPlay-macOS.zip','w') as z:
  def add(path,data,mode=0o644):
   item=zipfile.ZipInfo('PomoPlay.app/Contents/'+path);item.create_system=3;item.external_attr=(0o100000|mode)<<16
   z.writestr(item,data,compress_type=zipfile.ZIP_DEFLATED)
  add('MacOS/PomoPlay',fat,0o755);add('Info.plist',plistlib.dumps(info))
  add('Resources/index.html',(root/'dist/index.html').read_bytes())
  add('Resources/PomoPlay.icns',(root/'assets/PomoPlay.icns').read_bytes())
  z.write(root/'dist/index.html','PomoPlay-offline.html',compress_type=zipfile.ZIP_DEFLATED)
