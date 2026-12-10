import sys,glob,os
from PIL import Image,ImageDraw,ImageFont
# usage: sheet.py out.jpg cols cell label=dir ...
out,cols,cell=sys.argv[1],int(sys.argv[2]),int(sys.argv[3])
items=[]
for a in sys.argv[4:]:
    lab,d=a.split('=')
    for f in sorted(glob.glob(d+'/*.jpg')): items.append((f'{lab}-{os.path.basename(f)[:-4]}',f))
rows=(len(items)+cols-1)//cols
W=cols*cell;H=rows*(cell+22)
im=Image.new('RGB',(W,H),(30,30,30));dr=ImageDraw.Draw(im)
fnt=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',14) if os.path.exists('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf') else None
for i,(lab,f) in enumerate(items):
    x,y=(i%cols)*cell,(i//cols)*(cell+22)
    try:
        t=Image.open(f).convert('RGB');t.thumbnail((cell-6,cell-6))
        im.paste(t,(x+3+(cell-6-t.width)//2,y+3+(cell-6-t.height)//2))
    except Exception as e: pass
    dr.text((x+4,y+cell+2),lab,fill=(240,240,0),font=fnt)
im.save(out,quality=85);print(len(items),im.size)
