from pathlib import Path
import io
from PIL import Image
import cairosvg
root=Path(__file__).resolve().parents[1]
svg=(root/'src/logo.js').read_text(encoding='utf8').split(chr(96))[1]
back='<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100"><rect width="100" height="100" rx="23" fill="#fff1d9"/><g transform="translate(10 9)">'+svg.split('>',1)[1].split('</svg>')[0]+'</g></svg>'
def make(svg,w):return Image.open(io.BytesIO(cairosvg.svg2png(bytestring=svg.encode(),output_width=w,output_height=w))).convert('RGBA')
out=root/'assets'
make(svg,512).save(out/'icon.png')
make(svg,256).save(out/'icon.ico',sizes=[(i,i) for i in (16,24,32,48,64,128,256)])
make(back,1024).save(out/'PomoPlay.icns',format='ICNS')
make(back,512).save(out/'launch.png')
(out/'icon.svg').write_text(svg,encoding='utf8')
