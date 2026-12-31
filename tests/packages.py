"""Check the bytes that ship, including the web views inside the native shells.

Run after building the site and every platform. APK signatures and launch
tests are handled separately by the platform build scripts.
"""
import json
import plistlib
from hashlib import sha256
from pathlib import Path, PurePosixPath
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parents[1]
DIST = ROOT / 'dist'
VERSION = json.loads((ROOT / 'package.json').read_text('utf-8'))['version']
BUNDLE = 'cn.yifan.pomoplay'
PAGE = (DIST / 'index.html').read_bytes()
assert VERSION.encode() in PAGE and b'manifest.webmanifest' not in PAGE
assert len(PAGE) > 1_000_000


def equals(blob, name):
    assert blob == PAGE, f'{name} has a different version of the app.'
    print(name, 'ok')


def inspect(package):
    with ZipFile(DIST / ('PomoPlay-' + package)) as z:
        assert z.testzip() is None and len(z.namelist()) == len(set(z.namelist()))
        for name in z.namelist():
            part = PurePosixPath(name)
            assert '..' not in part.parts and not part.is_absolute() and '\\' not in name
            assert part.suffix.lower() not in {
                '.keystore', '.jks', '.p12', '.pfx', '.key', '.pem', '.apk', '.env',
            }
            assert part.name not in {'local.properties', '.env', 'credentials.json'}
        if package == 'Android.apk':
            equals(z.read('assets/index.html'), package)
            assert z.read('classes.dex')[:4] == b'dex\n'
            assert 'res/xml/today_widget.xml' in z.namelist()
        elif package == 'macOS.zip':
            prefix = 'PomoPlay.app/Contents/'
            equals(z.read(prefix + 'Resources/index.html'), package)
            equals(z.read('PomoPlay-offline.html'), 'Mac fallback')
            info = plistlib.loads(z.read(prefix + 'Info.plist'))
            assert info['CFBundleShortVersionString'] == VERSION
            assert info['CFBundleIdentifier'] == BUNDLE
            exe = z.getinfo(prefix + 'MacOS/' + info['CFBundleExecutable'])
            assert (exe.external_attr >> 16) & 0o111
            assert z.read(exe)[:8] == bytes.fromhex('ca fe ba be 00 00 00 02')
        else:
            stage = package.endswith('.zip')
            base = 'PomoPlay/entry/src/main/' if stage else ''
            equals(z.read(base + 'resources/rawfile/index.html'), package)
            app = json.loads(z.read('PomoPlay/AppScope/app.json5' if stage else 'module.json'))['app']
            assert app['versionName'] == VERSION and app['bundleName'] == BUNDLE
            if stage:
                assert 'signingConfigs' in json.loads(z.read('PomoPlay/build-profile.json5'))['app']
                assert 'foldAngleChange' in z.read(base + 'ets/pages/FoldEndpoint.ets').decode()
            else:
                assert not app.get('debug') and app.get('buildMode') == 'release'
                assert len(z.read('ets/modules.abc')) > 400


def main():
    print('Offline app', VERSION, len(PAGE), sha256(PAGE).hexdigest())
    exe = (DIST / 'PomoPlay.exe').read_bytes()
    assert exe[:2] == b'MZ' and exe.count(PAGE) == 1
    print('Windows embedded resource ok')
    for package in ('macOS.zip', 'Android.apk', 'HarmonyOS-Stage.zip', 'OpenHarmony-unsigned.hap'):
        inspect(package)
    site = DIST / 'site'
    assert (site / '.nojekyll').is_file()
    web = site / 'play'
    html = (web / 'index.html').read_bytes()
    assert VERSION.encode() in html and b'manifest.webmanifest' in html
    manifest = json.loads((web / 'manifest.webmanifest').read_text('utf-8'))
    assert {s['url'].split('=')[-1] for s in manifest['shortcuts']} == {'plan', 'jot', 'toys', 'desk'}
    for icon in manifest['icons']:
        assert (web / icon['src']).is_file()
    assert (web / 'sw.js').stat().st_size > 700
    assert not any(p.suffix.lower() in {'.exe', '.apk', '.zip', '.key', '.p12'} for p in site.rglob('*'))
    print('Hosted app', len(html), sha256(html).hexdigest())


if __name__ == '__main__':
    main()
