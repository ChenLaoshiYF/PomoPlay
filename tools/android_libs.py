"""Fetch just the AndroidX WindowManager runtime from official Maven repositories.
The fixed digests are checked on every build, including a warm offline build.
"""
from pathlib import Path
from concurrent.futures import ThreadPoolExecutor
import hashlib,os,urllib.request,zipfile

LOCK=Path(__file__).with_name('android-libs.sha256')
ROOT=Path(os.environ.get('LOCALAPPDATA',Path.home()/'.cache'))/'PomoPlay/android-libs'
def fetch(item):
    expected,coordinate=item.split()
    group,name,version,typ=coordinate.split(':')
    filename=f'{group}-{name}-{version}.{typ}'
    source=ROOT/filename
    if not source.is_file() or hashlib.sha256(source.read_bytes()).hexdigest()!=expected:
        prefix='https://dl.google.com/dl/android/maven2/' if group.startswith('androidx.') else 'https://repo.maven.apache.org/maven2/'
        url=prefix+group.replace('.','/')+f'/{name}/{version}/{name}-{version}.{typ}'
        data=urllib.request.urlopen(url,timeout=60).read()
        if hashlib.sha256(data).hexdigest()!=expected:
            raise ValueError('Unexpected digest for '+coordinate)
        source.write_bytes(data)
    return source
def dependencies(work):
    ROOT.mkdir(parents=True,exist_ok=True)
    jars=[]
    with ThreadPoolExecutor(max_workers=4) as pool:
        for src in pool.map(fetch,LOCK.read_text('ascii').splitlines()):
            if src.suffix=='.aar':
                jar=work/(src.stem+'.jar')
                with zipfile.ZipFile(src) as z:jar.write_bytes(z.read('classes.jar'))
                jars.append(jar)
            else:jars.append(src)
    return jars
def services(jars,apk):
    for jar in jars:
        with zipfile.ZipFile(jar) as z:
            for name in z.namelist():
                if name.startswith('META-INF/services/') and not name.endswith('/') and name not in apk.namelist():
                    apk.writestr(name,z.read(name))
