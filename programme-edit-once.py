from pathlib import Path
from PIL import Image, ImageDraw, ImageFont
import fitz, io, math
root=Path('events/uncommon-favor-2026')
fontpath='/usr/share/fonts/truetype/liberation2/LiberationSerif-Italic.ttf'
if not Path(fontpath).exists(): fontpath='/usr/share/fonts/truetype/liberation/LiberationSerif-Italic.ttf'
assert Path(fontpath).exists()
# The existing "Sis." prefix stays intact. Only the old name is erased.
def fix(im):
    im=im.convert('RGB')
    sx=im.width/800; sy=im.height/1236
    assert abs(sx/sy-1)<.03
    x0,x1=round(532*sx),round(727*sx)
    y0,y1=round(233*sy),round(258*sy)
    # interpolate the dark blue background from just above and below the line
    for y in range(y0,y1):
        f=(y-y0+1)/(y1-y0+1)
        for x in range(x0,x1):
            a=im.getpixel((x,y0-1)); b=im.getpixel((x,y1))
            im.putpixel((x,y),tuple(round(aa*(1-f)+bb*f) for aa,bb in zip(a,b)))
    draw=ImageDraw.Draw(im)
    font=ImageFont.truetype(fontpath,round(26*sx))
    # Match the original italic lettering, baseline and generous character spacing.
    x=537*sx
    for ch in 'Jonell Bailey':
        draw.text((round(x),round(253*sy)),ch,font=font,fill=(235,235,232),anchor='ls')
        x+=draw.textlength(ch,font=font)+1.1*sx
    assert x<x1
    return im,(x0,y0,x1,y1)
im=Image.open(root/'page-2.webp')
assert im.size==(800,1236),im.size
out,_=fix(im)
out.save(root/'page-2.webp','WEBP',quality=95,method=6)
doc=fitz.open(root/'programme.pdf')
assert len(doc)==4
p=doc[1]
print('PDF page 2 rect',p.rect,'text chars',len(p.get_text()))
pix=p.get_pixmap(matrix=fitz.Matrix(3,3),alpha=False)
src=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
# Check the page shares the same normalized visual layout as the web image.
ref=im.convert('RGB')
test=src.resize(ref.size)
pts=[(400,120),(400,245),(750,240),(50,600),(750,700),(100,1000)]
for x,y in pts:
    assert max(abs(a-b) for a,b in zip(test.getpixel((x,y)),ref.getpixel((x,y))))<55, (x,y)
edited,box=fix(src)
patch=edited.crop(box)
data=io.BytesIO();patch.save(data,format='PNG')
r=fitz.Rect(box[0]*p.rect.width/src.width,box[1]*p.rect.height/src.height,box[2]*p.rect.width/src.width,box[3]*p.rect.height/src.height)
# Source is scanned/raster; add just the edited patch, preserving the other pages.
assert not p.search_for('Tamria Roberts'),'Original has selectable text; needs text replacement rather than overlay'
p.insert_image(r,stream=data.getvalue(),overlay=True)
target=root/'programme-updated.pdf'
doc.save(target,garbage=4,deflate=True)
doc.close()
target.replace(root/'programme.pdf')
check=fitz.open(root/'programme.pdf')
assert len(check)==4
print('Updated PDF and WebP; other PDF pages retained.')
