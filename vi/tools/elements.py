# Step 4: element boards + measured palette for direction 1 (Instrument Room)
import json, os, numpy as np
from PIL import Image, ImageDraw, ImageFont
S='/tmp/claude-0/s/346666464090/scratchpad'; R=S+'/research'; O=S+'/vi/el'
pool=json.load(open(S+'/vi/d1_pool.json'))
EL={
 'mood':['screen-in-void','light-bars','object-on-void','long-exposure-screen','dark-gallery-glow','geometric-void','measured-dark'],
 'light':['phosphor-mono','phosphor-amber-panel','dot-matrix-light','scanline-gradient','light-bars','data-barcode-mono'],
 'material':['instrument-macro','embossed-numeral','dark-geometric-tool','graphite-waveform','hairline-construction-dark','object-on-void'],
 'object':['instrument-dial','type-dial','instrument-macro','tile-dot-grid','dot-grid-count','lab-specimen-mono','swiss-dot-grid'],
 'type':['machine-text-mono','mono-terminal-sheet','floating-numerals-mono','segment-numerals','dot-matrix-type','giant-numeral-card','stacked-wordmark-mono','mono-receipt'],
 'motion':['dot-to-type','phosphor-numerals','dark-data-constellation','dark-ranked-list','voice-waveform-poster','chroma-waveform','dark-flow-diagram','mono-hud-black'],
}
def path(r): return f"{R}/{r['slug']}/sel/{r['id'].split('-')[1]}.jpg"
fnt=ImageFont.truetype('/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf',16)
def kmeans(px,k=8,it=12):
    rng=np.random.default_rng(0); c=px[rng.choice(len(px),k,replace=False)]
    for _ in range(it):
        d=((px[:,None,:]-c[None])**2).sum(-1); l=d.argmin(1)
        c=np.array([px[l==i].mean(0) if (l==i).any() else c[i] for i in range(k)])
    return c,np.bincount(l,minlength=k)/len(l)
out={}
for el,cls in EL.items():
    rs=sorted([r for r in pool if r['cluster'] in cls],key=lambda r:-int(r['total']))[:9]
    px=[]
    for r in rs:
        im=Image.open(path(r)).convert('RGB'); im.thumbnail((120,120)); px.append(np.asarray(im).reshape(-1,3))
    px=np.concatenate(px).astype(float)
    c,w=kmeans(px); o=np.argsort(-w)
    pal=[('#%02X%02X%02X'%tuple(int(v) for v in c[i]),round(float(w[i])*100,1)) for i in o]
    out[el]={'ids':[r['id'] for r in rs],'palette':pal}
    # board: 3x3 + palette strip
    B=Image.new('RGB',(960,1080),(16,16,16)); dr=ImageDraw.Draw(B)
    for j,r in enumerate(rs):
        t=Image.open(path(r)).convert('RGB'); t.thumbnail((310,280)); x=(j%3)*320+5; y=(j//3)*300+5
        B.paste(t,(x+(310-t.width)//2,y+(280-t.height)//2)); dr.text((x+4,y+282),r['id'],fill=(230,230,200),font=fnt)
    x=0
    for hx,p in pal:
        wpx=int(960*p/100); dr.rectangle([x,920,x+wpx,1000],fill=hx); 
        if wpx>70: dr.text((x+4,1005),f'{hx} {p}%',fill=(220,220,220),font=fnt)
        x+=wpx
    B.save(f'{O}/{el}.jpg',quality=88)
json.dump(out,open(O+'/elements.json','w'),indent=1)
for k,v in out.items(): print(k,len(v['ids']),v['palette'][:5])
