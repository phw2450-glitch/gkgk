# Builds the 3 direction preview frames (1080x1920) and the comparison board.
import os, json, subprocess, shutil
from PIL import Image
S = '/tmp/claude-0/s/346666464090/scratchpad'
V = S + '/vi'
R = S + '/research'
os.makedirs(V + '/thumbs', exist_ok=True)

FONTS = '''<link rel="stylesheet" href="https://cdn.jsdelivr.net/gh/orioncactus/pretendard@v1.3.9/dist/web/static/pretendard.min.css">
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;500&family=JetBrains+Mono:wght@300;400&family=Instrument+Serif&family=Noto+Serif+KR:wght@400;600&display=swap" rel="stylesheet">'''

SUB_Y = 1452   # subtitle baseline area top, same in all directions (px)
SUB = '<span class="em">13.26%</span>가 나왔습니다.'   # real line, transcript [150.9]

DIRS = {
 'D1': dict(
   name='계측실', en='INSTRUMENT ROOM',
   concept='검은 계측실 안에서 숫자가 신호처럼 켜진다. 모든 화면을 "측정 장비의 판독창"으로 다룬다.',
   keywords=['순흑 #070707', '형광 흰빛 단일광', '모노스페이스 숫자', '점·바코드 데이터', '판독창 프레임', '눈금·타이머'],
   why=['원본 화면이 이미 검은 배경 데이터 그래픽(클립분석 §4) → 그대로 이어짐',
        '감정 정점 = 숫자(§3) → 숫자를 판독값처럼 크게 켬',
        '"1시간→0.4초", "100개 중 4.4개"(§2)를 타이머·도트로 표현'],
   picks='brand-01 photo-01 photo-02 mood-10 mood-18 mood-19 motion-05 motion-07 type-09 type-13 photo-06 mood-05'),
 'D2': dict(
   name='흑연 표본', en='GRAPHITE SPECIMEN',
   concept='숫자와 모델을 정밀 부품처럼 저조도로 촬영한 표본으로 다룬다. 금속·유리 위에 새긴 숫자.',
   keywords=['흑연 그라데이션', '따뜻한 측광 1등', '브러시드 스틸·각인', '정밀 공구 정렬', '영화적 저조도', '앰버 액센트'],
   why=['"유료 vs 무료", "내 노트북"(§2) → 물성 있는 사물로 가치를 보여줌',
        '짧을수록 좋은 막대 → 크기 순으로 정렬된 공구(mood-12, motion-11)',
        '얼굴 없는 영상에 촬영된 "주인공 사물"을 줘서 프리미엄감 확보'],
   picks='mood-01 mood-03 mood-12 mood-17 mood-34 motion-11 motion-13 motion-21 photo-26 photo-33 film-06 film-18'),
 'D3': dict(
   name='숫자 아카이브', en='NUMBER ARCHIVE',
   concept='스위스 통계 포스터처럼, 종이 위에 숫자의 크기가 곧 중요도가 된다. 한글·라틴 모노 병기의 기록물.',
   keywords=['종이 #EEEBE3', '버밀리언 단일 강조', '거대 세리프 숫자', '점선 통계표', '한/영 모노 병기', '구멍·눈금 격자'],
   why=['화법의 숫자·환산·나열(§3)이 통계표 문법과 1:1',
        '검은 쇼츠 피드에서 밝은 종이 화면으로 즉시 구분됨',
        '원본 그래픽을 반전하면 종이 위 인쇄물처럼 붙음(미리보기 참조)'],
   picks='type-17 type-16 type-19 type-34 type-33 brand-03 brand-14 mood-07 mood-11 photo-38 type-15 brand-02'),
}

def preview_html(k):
    base = f'''<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>
*{{margin:0;padding:0;box-sizing:border-box}} body{{width:1080px;height:1920px;overflow:hidden;position:relative}}
.sub{{position:absolute;left:0;right:0;top:{SUB_Y}px;text-align:center;font-family:Pretendard;font-weight:700;font-size:58px;letter-spacing:-1px;line-height:1.3}}
.clip{{position:absolute;left:60px;width:960px;height:330px;background:url(clip_c3.png) center/cover}}
'''
    if k == 'D1':
        return base + '''
body{background:#070707;color:#F2F2EE}
.grid{position:absolute;inset:0;background-image:radial-gradient(#1c1c1c 1.6px,transparent 1.7px);background-size:24px 24px}
.top{position:absolute;top:120px;left:60px;right:60px;display:flex;justify-content:space-between;font-family:'JetBrains Mono';font-size:24px;letter-spacing:3px;color:#8a8a86}
.top b{color:#F2F2EE;font-weight:400}
.frame{position:absolute;left:48px;top:560px;width:984px;height:354px;border:1px solid #2b2b2b}
.frame:before,.frame:after{content:"";position:absolute;width:22px;height:22px;border:2px solid #F2F2EE}
.frame:before{left:-2px;top:-2px;border-right:0;border-bottom:0}.frame:after{right:-2px;bottom:-2px;border-left:0;border-top:0}
.clip{top:572px;filter:grayscale(1) contrast(1.1)}
.read{position:absolute;left:60px;top:240px;font-family:'JetBrains Mono';font-weight:300;font-size:200px;letter-spacing:-6px;color:#F2F2EE}
.read small{font-size:40px;letter-spacing:2px;color:#8a8a86;display:block;margin-bottom:8px}
.tick{position:absolute;left:60px;right:60px;top:1000px;height:30px;background:repeating-linear-gradient(90deg,#3a3a3a 0 2px,transparent 2px 24px)}
.sub{color:#F2F2EE}.sub .em{color:#E8FF6A}
</style></head><body><div class="grid"></div>
<div class="top"><span><b>●</b> REC 02:31</span><span>받아쓰기 / 03</span></div>
<div class="read"><small>WER · CHiME-6</small>13.26%</div>
<div class="frame"></div><div class="clip"></div><div class="tick"></div>
<div class="sub">''' + SUB + '</div></body></html>'
    if k == 'D2':
        return base + '''
body{background:radial-gradient(120% 70% at 50% 28%,#3a3631 0%,#1b1a18 45%,#0c0b0a 100%);color:#EDE6DA}
.plate{position:absolute;left:90px;top:170px;width:900px;height:330px;border-radius:22px;
 background:linear-gradient(115deg,#9a9893 0%,#d9d6cf 22%,#8d8b86 46%,#c8c5be 68%,#7e7c78 100%);
 box-shadow:0 40px 80px rgba(0,0,0,.7), inset 0 1px 0 rgba(255,255,255,.6)}
.plate:after{content:"";position:absolute;inset:0;border-radius:22px;background:repeating-linear-gradient(0deg,rgba(255,255,255,.06) 0 1px,rgba(0,0,0,.05) 1px 3px)}
.etch{position:absolute;left:150px;top:205px;font-family:'Instrument Serif';font-size:250px;line-height:1;color:#5e5b56;text-shadow:0 2px 0 rgba(255,255,255,.55),0 -1px 0 rgba(0,0,0,.35)}
.tag{position:absolute;left:800px;top:380px;background:#E2632B;color:#1b120c;font-family:'IBM Plex Mono';font-size:28px;padding:10px 16px;transform:rotate(-6deg)}
.clip{top:660px;filter:sepia(.35) saturate(.6) brightness(.95);border-radius:10px;box-shadow:0 30px 60px rgba(0,0,0,.6)}
.cap{position:absolute;left:60px;top:1030px;font-family:'IBM Plex Mono';font-size:24px;color:#a59d90;letter-spacing:2px}
.sub{color:#EDE6DA}.sub .em{color:#F0A257}
.grain{position:absolute;inset:0;opacity:.18;background-image:url("data:image/svg+xml;utf8,<svg xmlns='http://www.w3.org/2000/svg' width='200' height='200'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/></filter><rect width='200' height='200' filter='url(%23n)'/></svg>")}
</style></head><body>
<div class="plate"></div><div class="etch">13.26</div><div class="tag">FREE</div>
<div class="clip"></div><div class="cap">SPECIMEN 03 — 소음 속 받아쓰기</div>
<div class="grain"></div>
<div class="sub">''' + SUB + '</div></body></html>'
    if k == 'D3':
        return base + '''
body{background:#EEEBE3;color:#141414}
.hd{position:absolute;top:110px;left:60px;right:60px;display:flex;justify-content:space-between;font-family:'IBM Plex Mono';font-size:24px;border-top:2px solid #141414;padding-top:14px}
.big{position:absolute;left:44px;top:180px;font-family:'Instrument Serif';font-size:380px;line-height:.9;letter-spacing:-8px;color:#141414}
.big i{font-style:normal;color:#D8452B}
.small{position:absolute;right:60px;top:240px;text-align:right;font-family:'Instrument Serif';font-size:110px;line-height:1;color:#141414}
.small span{display:block;font-family:'IBM Plex Mono';font-size:22px;margin-top:6px}
.clip{top:640px;filter:invert(1) grayscale(1) contrast(1.15);mix-blend-mode:multiply}
.rule{position:absolute;left:60px;right:60px;top:1010px;border-top:2px dotted #141414}
.note{position:absolute;left:60px;top:1030px;font-family:'IBM Plex Mono';font-size:22px;line-height:1.6}
.sub{color:#141414}.sub .em{color:#D8452B}
</style></head><body>
<div class="hd"><span>No. 03 — 받아쓰기 정확도</span><span>CHiME-6</span></div>
<div class="big">13<i>.</i>26</div>
<div class="small">20.29<span>위스퍼 large-v3</span></div>
<div class="clip"></div><div class="rule"></div>
<div class="note">단어 오류율(%) — 짧을수록 덜 틀림<br>WORD ERROR RATE — LOWER IS BETTER</div>
<div class="sub">''' + SUB + '</div></body></html>'

def thumb(i):
    slug, n = i.split('-')
    src = f'{R}/{slug}/sel/{n}.jpg'
    dst = f'{V}/thumbs/{i}.jpg'
    if not os.path.exists(dst):
        im = Image.open(src).convert('RGB'); im.thumbnail((600, 600)); im.save(dst, quality=88)
    return f'thumbs/{i}.jpg'

def render(html, png, w, h):
    open(html, 'w').write(html_content[html])
    subprocess.run(['node', V + '/render.js', html, png, str(w), str(h)], check=True, timeout=180)

html_content = {}
for k in DIRS:
    p = f'{V}/preview_{k}.html'; html_content[p] = preview_html(k)
    render(p, f'{V}/preview_{k}.png', 1080, 1920)

cols = ''
for idx, (k, d) in enumerate(DIRS.items(), 1):
    imgs = ''.join(f'<figure><img src="{thumb(i)}"><figcaption>{i}</figcaption></figure>' for i in d['picks'].split())
    kws = ''.join(f'<li>{x}</li>' for x in d['keywords'])
    why = ''.join(f'<li>{x}</li>' for x in d['why'])
    cols += f'''<section><div class="num">{idx}</div><h2>{d["name"]}<small>{d["en"]}</small></h2>
<p class="concept">{d["concept"]}</p><h3>키워드</h3><ul class="kw">{kws}</ul>
<h3>이 영상에 맞는 이유 (근거)</h3><ul class="why">{why}</ul>
<h3>리서치 보드 ({len(d["picks"].split())}장)</h3><div class="grid">{imgs}</div>
<h3>실제 클립 화면에 입힌 미리보기 (C3, 자막 [150.9])</h3><img class="pv" src="preview_{k}.png"></section>'''
board = f'''<!doctype html><html><head><meta charset="utf-8">{FONTS}<style>
*{{margin:0;padding:0;box-sizing:border-box}} body{{width:2700px;background:#d9d7d1;font-family:Pretendard;color:#111;padding:70px}}
header h1{{font-size:64px;font-weight:800;letter-spacing:-1px}} header p{{font-size:26px;color:#444;margin:10px 0 50px}}
main{{display:grid;grid-template-columns:repeat(3,1fr);gap:50px}}
section{{background:#fff;padding:44px;border-radius:8px;position:relative}}
.num{{position:absolute;right:40px;top:30px;font-family:'Instrument Serif';font-size:150px;line-height:1;color:#111}}
h2{{font-size:56px;font-weight:800}} h2 small{{display:block;font-family:'IBM Plex Mono';font-size:22px;font-weight:400;letter-spacing:4px;color:#666;margin-top:6px}}
.concept{{font-size:27px;line-height:1.5;margin:24px 0 10px;min-height:120px}}
h3{{font-size:20px;font-family:'IBM Plex Mono';font-weight:500;color:#666;margin:26px 0 10px;letter-spacing:1px}}
.kw{{display:flex;flex-wrap:wrap;gap:8px;list-style:none}} .kw li{{border:1.5px solid #111;border-radius:30px;padding:6px 16px;font-size:22px}}
.why{{font-size:23px;line-height:1.5;padding-left:26px;min-height:190px}}
.grid{{display:grid;grid-template-columns:repeat(4,1fr);gap:8px}}
figure{{background:#eee;aspect-ratio:1;position:relative;overflow:hidden}} figure img{{width:100%;height:100%;object-fit:cover}}
figcaption{{position:absolute;left:0;bottom:0;background:rgba(0,0,0,.65);color:#fff;font:15px 'IBM Plex Mono';padding:2px 6px}}
.pv{{width:100%;display:block;border:1px solid #bbb}}
footer{{margin-top:40px;font-size:22px;color:#444;line-height:1.6}}
</style></head><body><header><h1>★ 방향 고르기 — 비교 보드</h1>
<p>리서치 6개 스페이스 · 1,062장 열람 · 213장 선정(11점↑) 중 방향별 12장 · 미리보기는 실제 클립(C3) 그래픽 + 실제 자막 "13.26%가 나왔습니다." · 자막 위치 세 안 모두 동일(y={SUB_Y}px)</p></header>
<main>{cols}</main><footer>이미지 번호 = vi/research/&lt;종류&gt;_scores.csv 의 id (점수·출처·작가 기록). 번호로 골라 주세요: 1 / 2 / 3 (섞기도 가능, 예: "1 + 3의 숫자 타이포")</footer></body></html>'''
p = f'{V}/board_directions.html'; html_content[p] = board
render(p, f'{V}/board_directions.png', 2700, 1000)
print('ok')
