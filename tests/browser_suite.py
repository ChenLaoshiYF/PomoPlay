"""Serial release checks. Never launches ADB or a physical browser profile."""
import argparse
import json
import os
from pathlib import Path
import subprocess
import sys
import time

ROOT = Path(__file__).resolve().parents[1]
TESTS = """
sound_layout environment webapp web_media site guide_site guide_links help_routes controls rotation contrast journey phase-ui
rest_ui jot backup peek mood room alignment viewer fold_desk fold_cpu skins
festival templates poster upgrade connect exports travel travel_perf planner
desk lens balance-ui layout software regression webkit hearing cleaning
fastener draws tracking actions coat strands squish
""".split()


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('--previous', type=Path, help='0.6.0 PomoPlay.html for upgrade.py')
    ap.add_argument('--list', action='store_true')
    ap.add_argument('--only', choices=TESTS, nargs='+', help='Run selected checks')
    args = ap.parse_args()
    names = args.only or TESTS
    for name in names:
        assert (ROOT/'tests'/f'{name}.py').is_file(), name
    if args.list:
        print(*names)
        return
    if not (ROOT/'dist/site/play/index.html').is_file():
        ap.error('Build with npm run site first.')
    old = (args.previous or ROOT.parents[1]/'outputs/PomoPlay-0.6.0/PomoPlay.html').resolve()
    if 'upgrade' in names and not old.is_file():
        ap.error('Supply the previous release with --previous PATH_TO_0.6.0_HTML.')
    reports = ROOT.parent/'checks'/'runs'/time.strftime('%Y%m%d-%H%M%S')
    reports.mkdir(parents=True, exist_ok=False)
    env = dict(os.environ, PYTHONUTF8='1', PYTHONIOENCODING='utf-8')
    results = []
    for name in names:
        cmd = [sys.executable, '-u', 'tests/'+name+'.py']
        if name == 'upgrade':
            cmd.append(str(old))
        start = time.perf_counter()
        with (reports/(name+'.log')).open('wb') as log:
            rc = subprocess.run(cmd, cwd=ROOT, env=env, stdout=log, stderr=subprocess.STDOUT).returncode
        row = dict(check=name, exit=rc, seconds=round(time.perf_counter()-start,2))
        results.append(row)
        print(row, flush=True)
        (reports/'summary.json').write_text(json.dumps(results, indent=2), 'utf8')
    failed = [r['check'] for r in results if r['exit']]
    print(reports)
    if failed:
        raise SystemExit('Failed: '+', '.join(failed))


if __name__ == '__main__':
    main()
