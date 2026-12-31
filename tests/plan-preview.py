"""Legacy command for rendering fictional planning screens with the current app.

Only tests/showcase.py publish writes selected images to the website.
"""
from pathlib import Path
import runpy
import sys
if __name__ == '__main__':
    sys.argv = sys.argv[:1]
    runpy.run_path(str(Path(__file__).with_name('showcase.py')),run_name='__main__')
