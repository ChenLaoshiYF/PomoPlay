"""Build offline UI subsets. Arguments: Fredoka variable TTF and LXGWWenKaiGB-Medium.ttf."""
from pathlib import Path
import sys,re,hashlib
from fontTools import subset
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
root=Path(__file__).resolve().parents[1]
out=root/'assets/fonts'
def export(font,name,chars):
    options=subset.Options()
    subsetter=subset.Subsetter(options)
    subsetter.populate(text=chars)
    subsetter.subset(font)
    for n in font['name'].names:
        if n.nameID in (1,3,4,6,16):
            n.string=name.encode(n.getEncoding())
    font.flavor='woff2'
    font.save(out/(name+'.woff2'))
    print(name,len(font.getBestCmap()))
f=instantiateVariableFont(TTFont(sys.argv[1]),{'wght':540,'wdth':94})
# Centre each glyph in a fixed advance to avoid jumping countdown digits.
digits=[f.getBestCmap()[ord(ch)] for ch in '0123456789']
advance=max(f['hmtx'][g][0] for g in digits)
for g in digits:
    width,left=f['hmtx'][g]
    f['hmtx'][g]=(advance,left+round((advance-width)/2))
export(f,'TomatoDial','0123456789:.,-–—/ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz')
if len(sys.argv)>2:
    source=Path(sys.argv[2])
    assert hashlib.sha256(source.read_bytes()).hexdigest()=='6d30174e433f33c582f6dc2e221aea0d53ca70f2f6ee12929bb60577bb24cc73'
    text=''.join(p.read_text('utf8') for p in (root/'src').rglob('*') if p.suffix in ['.js','.html','.css'])
    text+=(root/'site/index.html').read_text('utf8')+(root/'site/site.js').read_text('utf8')
    chars=''.join(sorted(set(re.findall('[一-龥，。！？、（）]',text))))
    export(TTFont(source),'TomatoPen',chars)
