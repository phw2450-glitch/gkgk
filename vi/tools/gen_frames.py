# Step 5: style frames, 3 tones x 4 frames, 1080x1920. Same subtitle zone in all.
import subprocess, sys
V = '/tmp/claude-0/s/346666464090/scratchpad/vi'
FONTS = '''<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<link href="https://fonts.googleapis.com/css2?family=JetBrains+Mono:wght@200;300;400&family=IBM+Plex+Mono:wght@400;500&family=Nanum+Gothic+Coding&display=swap" rel="stylesheet">'''

TONES = {
 'T1': dict(name='신호', bg='#070707', fg='#F2F2EE', mute='#8A8A86', line='#2A2A2A', acc='#E3FF6B',
            emph='color:var(--acc)', dot='#1B1B1B', grain=0.0, clip='grayscale(1) contrast(1.08)', scan=False, warm=False),
 'T2': dict(name='흑연', bg='#0F1011', fg='#E9E9E6', mute='#7C7D7F', line='#2C2D2F', acc='#E9E9E6',
            emph='background:var(--fg);color:var(--bg);padding:0 10px;border-radius:2px', dot='#1A1B1C', grain=0.07,
            clip='grayscale(1) contrast(1.15) brightness(.95)', scan=False, warm=False),
 'T3': dict(name='계기등', bg='#0B0907', fg='#EDE6DA', mute='#8E8476', line='#2E2822', acc='#FFB04A',
            emph='color:var(--acc)', dot='#1C1712', grain=0.05, clip='grayscale(1) sepia(.55) saturate(1.4) hue-rotate(-8deg) brightness(.92)',
            scan=True, warm=True),
}
SUB_TOP = 1440

FRAMES = {
 'F1': dict(kind='화자 장면', sub='음성 인식 API를 <span class=em>이겨버렸습니다.</span>', src='[1.9] C1'),
 'F2': dict(kind='사물 이미지', sub='트랜스크라이브 2는 <span class=em>4.4개만</span><br>틀린다라는 의미입니다.', src='[68.7–70.6] C2'),
 'F3': dict(kind='단락 제목', sub='그럼 진짜 중요한 건 <span class=em>속도</span>잖아요.', src='[246.3–248.1] C4'),
 'F4': dict(kind='마지막 장면', sub='그럼 저는 다음 영상에서<br>뵙도록 하겠습니다.', src='[401.2–402.7] C5'),
}

def css(t):
    g = ("<svg xmlns='http://www.w3.org/2000/svg' width='220' height='220'><filter id='n'><feTurbulence type='fractalNoise' "
         "baseFrequency='.95' numOctaves='2' stitchTiles='stitch'/></filter><rect width='220' height='220' filter='url(%23n)'/></svg>")
    return f'''<style>:root{{--bg:{t['bg']};--fg:{t['fg']};--mute:{t['mute']};--line:{t['line']};--acc:{t['acc']}}}
*{{margin:0;padding:0;box-sizing:border-box}}
body{{width:1080px;height:1920px;overflow:hidden;position:relative;background:var(--bg);color:var(--fg);font-family:Pretendard}}
.dots{{position:absolute;inset:0;background-image:radial-gradient({t['dot']} 1.6px,transparent 1.7px);background-size:24px 24px}}
.grain{{position:absolute;inset:0;pointer-events:none;opacity:{t['grain']};background-image:url("data:image/svg+xml;utf8,{g}");mix-blend-mode:screen}}
.scan{{position:absolute;inset:0;background:repeating-linear-gradient(0deg,rgba(255,176,74,.035) 0 2px,transparent 2px 5px)}}
.mark{{position:absolute;top:96px;left:60px;right:60px;display:flex;justify-content:space-between;font:400 22px 'IBM Plex Mono';letter-spacing:3px;color:var(--mute)}}
.mark b{{color:var(--fg);font-weight:500}}
.sub{{position:absolute;left:60px;right:60px;top:{SUB_TOP}px;text-align:center;font:700 56px/1.32 Pretendard;letter-spacing:-1px;color:var(--fg)}}
.sub .em{{{t['emph']}}}
.lbl{{font:400 22px 'IBM Plex Mono';letter-spacing:3px;color:var(--mute)}}
.read{{font-family:'JetBrains Mono';font-weight:200;letter-spacing:-4px;color:var(--fg);line-height:1}}
.frame{{position:absolute;border:1px solid var(--line)}}
.frame:before,.frame:after{{content:"";position:absolute;width:22px;height:22px;border:2px solid var(--fg)}}
.frame:before{{left:-2px;top:-2px;border-right:0;border-bottom:0}}.frame:after{{right:-2px;bottom:-2px;border-left:0;border-top:0}}
.clip{{position:absolute;background-size:cover;background-position:center;filter:{t['clip']}}}
.tick{{position:absolute;height:26px;background:repeating-linear-gradient(90deg,var(--line) 0 2px,transparent 2px 24px)}}
</style>'''

def body(k, t):
    mark = '<div class=mark><span><b>●</b> 받아쓰기</span><span>{}</span></div>'
    if k == 'F1':
        return (mark.format('01 / 05') + '''
<div class=lbl style="position:absolute;left:60px;top:300px">PAID API ─ vs ─ FREE OPEN</div>
<div class=read style="position:absolute;left:52px;top:350px;font-size:190px">₩0</div>
<div class=lbl style="position:absolute;right:60px;top:420px;text-align:right">공개 모델 정확도<br><span style="color:var(--fg);font-size:40px;letter-spacing:0">1위</span></div>
<div class=frame style="left:48px;top:640px;width:984px;height:354px"></div>
<div class=clip style="left:60px;top:652px;width:960px;height:330px;background-image:url(clip_c1.png)"></div>
<div class=tick style="left:60px;right:60px;top:1080px"></div>
<div class=lbl style="position:absolute;left:60px;top:1130px">C1 · 00:01.9</div>''')
    if k == 'F2':
        return (mark.format('02 / 05') + '''
<div style="position:absolute;left:0;top:150px;width:1080px;height:1270px;background:url(obj_instrument.png) center 38%%/cover;filter:%s"></div>
<div style="position:absolute;left:0;right:0;top:1060px;height:380px;background:linear-gradient(transparent,var(--bg))"></div>
<div class=lbl style="position:absolute;left:60px;top:1150px">ERRORS PER 100 WORDS</div>
<div class=read style="position:absolute;left:52px;top:1195px;font-size:150px">4.4<span style="font-size:60px;letter-spacing:0;color:var(--mute)"> / 100</span></div>
<div class=lbl style="position:absolute;right:60px;top:1258px;text-align:right">위스퍼 7.8<br>트랜스크라이브 2 4.4</div>''' % ('none' if not t['warm'] else 'sepia(.35) saturate(1.3) hue-rotate(-10deg)'))
    if k == 'F3':
        return (mark.format('04 / 05') + '''
<div class=lbl style="position:absolute;left:60px;top:560px">SECTION 04 ─ SPEED</div>
<div style="position:absolute;left:52px;top:610px;font:800 260px/1 Pretendard;letter-spacing:-12px">속도</div>
<div class=tick style="left:60px;right:60px;top:930px"></div>
<div class=read style="position:absolute;left:60px;top:990px;font-size:64px;letter-spacing:-1px;color:var(--mute)">1h → 0.4s</div>
<div class=lbl style="position:absolute;right:60px;top:1008px">H200 · ×8,700</div>''')
    if k == 'F4':
        return (mark.format('05 / 05') + '''
<div class=frame style="left:48px;top:300px;width:984px;height:354px"></div>
<div class=clip style="left:60px;top:312px;width:960px;height:330px;background-image:url(clip_c5.png)"></div>
<div class=lbl style="position:absolute;left:60px;top:720px">END OF RECORD</div>
<div style="position:absolute;left:52px;top:770px;font:800 120px/1.05 Pretendard;letter-spacing:-5px">[시리즈명]</div>
<div class=lbl style="position:absolute;left:60px;top:920px">EP.01 받아쓰기 ─ 무료가 유료를 이겼다</div>
<div class=tick style="left:60px;right:60px;top:1000px"></div>
<div class=lbl style="position:absolute;left:60px;top:1060px;color:var(--fg)">NEXT ▸ 다음 기록</div>''')

def build(tk, fk):
    t = TONES[tk]
    extra = ('<div class=dots></div>' if fk != 'F2' else '') + ('<div class=scan></div>' if t['scan'] else '')
    html = f'<!doctype html><html><head><meta charset="utf-8">{FONTS}{css(t)}</head><body>{extra}{body(fk,t)}<div class=sub>{FRAMES[fk]["sub"]}</div><div class=grain></div></body></html>'
    p = f'{V}/sf_{tk}_{fk}.html'; open(p, 'w').write(html)
    subprocess.run(['node', V + '/render.js', p, f'{V}/sf_{tk}_{fk}.png', '1080', '1920'], check=True, timeout=180)

if __name__ == '__main__':
    for tk in (sys.argv[1:] or TONES):
        for fk in FRAMES: build(tk, fk)
    print('ok')
