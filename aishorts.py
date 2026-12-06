"""폴더 영상 -> AI 한국어 자막 쇼츠.

받아쓰기(faster-whisper) -> 편집안(Claude, 없으면 기본 규칙) -> 사용자가 확인/수정 -> 승인하면 ffmpeg 렌더링.
"""
import glob
import hashlib
import json
import os
import platform
import re
import shutil
import subprocess
import threading
import time
import uuid
import wave

import numpy as np

ROOT = os.path.dirname(os.path.abspath(__file__))
INPUT = os.path.join(ROOT, "input")
OUTPUT = os.path.join(ROOT, "output")
MUSIC = os.path.join(ROOT, "music")
WORK = os.path.join(ROOT, "ai_work")
VIDEO_EXT = {".mp4", ".mov", ".mkv", ".webm", ".m4v", ".avi"}
AUDIO_EXT = {".mp3", ".wav", ".m4a", ".ogg", ".flac", ".aac"}
MOODS = ["밝은", "잔잔한", "긴장감", "감동", "웅장한", "코믹"]
WHISPER_MODELS = ["small", "medium", "large-v3-turbo"]
CLAUDE_MODEL = os.environ.get("AI_MODEL", "claude-opus-5-5")
OUT_W, OUT_H, FPS = 1080, 1920, 30
MAX_SPEECH = 58.0
HOOK_MAX = 3.5
FILLERS = {"음", "어", "아", "으", "흠", "엄", "어어", "음음", "um", "umm", "uh", "uhh", "uhm", "erm", "hmm", "mm", "ah", "eh"}

for d in (INPUT, OUTPUT, MUSIC, WORK):
    os.makedirs(d, exist_ok=True)


class AIError(Exception):
    pass


# ───────── 파일
def list_files():
    out = []
    for f in sorted(os.listdir(INPUT)):
        p = os.path.join(INPUT, f)
        if os.path.isfile(p) and os.path.splitext(f)[1].lower() in VIDEO_EXT:
            out.append({"name": f, "size": os.path.getsize(p)})
    return out


def input_path(name):
    name = os.path.basename(str(name))
    p = os.path.join(INPUT, name)
    if not name or not os.path.isfile(p) or os.path.splitext(name)[1].lower() not in VIDEO_EXT:
        raise AIError("폴더에서 그 영상을 찾을 수 없어요.")
    return p


def probe(path):
    r = subprocess.run(["ffprobe", "-v", "error", "-print_format", "json", "-show_streams", "-show_format", path],
                       capture_output=True, text=True)
    if r.returncode:
        raise AIError("영상 파일을 읽을 수 없어요. 손상됐거나 지원하지 않는 형식이에요.")
    j = json.loads(r.stdout)
    v = next((s for s in j["streams"] if s["codec_type"] == "video"), None)
    a = next((s for s in j["streams"] if s["codec_type"] == "audio"), None)
    if not v:
        raise AIError("영상 트랙이 없는 파일이에요.")
    if not a:
        raise AIError("소리가 없는 영상이라 자막을 만들 수 없어요.")
    w, h = int(v["width"]), int(v["height"])
    rot = 0
    for sd in v.get("side_data_list", []):
        if "rotation" in sd:
            rot = int(float(sd["rotation"]))
    rot = rot or int(v.get("tags", {}).get("rotate", 0) or 0)
    if abs(rot) % 180 == 90:
        w, h = h, w
    return {"w": w, "h": h, "dur": float(j["format"].get("duration") or v.get("duration") or 0)}


# ───────── 받아쓰기
_whisper = {}
_whisper_lock = threading.Lock()


def _model(size):
    from faster_whisper import WhisperModel
    import ctranslate2
    if size not in _whisper:
        gpu = ctranslate2.get_cuda_device_count() > 0
        _whisper[size] = WhisperModel(size, device="cuda" if gpu else "cpu", compute_type="float16" if gpu else "int8")
    return _whisper[size]


def transcribe(path, size, progress):
    st = os.stat(path)
    key = hashlib.sha1(f"{os.path.basename(path)}|{st.st_size}|{st.st_mtime}|{size}".encode()).hexdigest()
    cache = os.path.join(WORK, "transcripts", key + ".json")
    if os.path.isfile(cache):
        with open(cache, encoding="utf-8") as f:
            return json.load(f)
    try:
        import faster_whisper  # noqa: F401
    except ImportError:
        raise AIError("받아쓰기 모듈이 없어요. 'pip install -r requirements.txt' 를 다시 실행해 주세요.")
    with _whisper_lock:
        progress(0.01, "받아쓰기 모델 준비 중... (처음 한 번은 내려받느라 몇 분 걸려요)")
        model = _model(size)
        # 오디오는 ffmpeg 로 직접 꺼낸다 (PyAV 버전에 따라 faster-whisper 의 파일 열기가 실패하는 일이 있음)
        pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                             capture_output=True).stdout
        audio = np.frombuffer(pcm, np.float32)
        if not len(audio):
            raise AIError("영상에서 소리를 꺼내지 못했어요.")
        words = []
        for vad in (True, False):  # 음악이 깔린 말소리는 VAD 가 통째로 버리는 일이 있어서 한 번 더
            segs, info = model.transcribe(audio, word_timestamps=True, vad_filter=vad, beam_size=5)
            for seg in segs:
                for w in seg.words or []:
                    t = w.word.strip()
                    if t:
                        words.append([round(w.start, 3), round(max(w.end, w.start + 0.05), 3), t])
                progress(min(seg.end / max(info.duration, 1), 1), f"받아쓰는 중... {int(seg.end)}초 / {int(info.duration)}초")
            if words:
                break
    if not words:
        raise AIError("영상에서 말소리를 찾지 못했어요.")
    data = {"lang": info.language, "words": words}
    os.makedirs(os.path.dirname(cache), exist_ok=True)
    with open(cache, "w", encoding="utf-8") as f:
        json.dump(data, f, ensure_ascii=False)
    return data


def split_sentences(words):
    sents, cur = [], []

    def flush():
        if cur:
            sents.append({"id": len(sents), "a": cur[0], "b": cur[-1]})
            cur.clear()

    for i, w in enumerate(words):
        if cur and (w[0] - words[i - 1][1] > 0.8 or len(cur) >= 30):
            flush()
        cur.append(i)
        if re.search(r"[.?!。？！]$", w[2]):
            flush()
    flush()
    for s in sents:
        s["start"], s["end"] = words[s["a"]][0], words[s["b"]][1]
        s["text"] = " ".join(words[i][2] for i in range(s["a"], s["b"] + 1))
    return sents


def is_filler(word):
    return re.sub(r"[^\w]", "", word.lower()) in FILLERS


# ───────── 편집안 (Claude)
SYSTEM = """You are a senior short-form video editor making Korean YouTube Shorts from longer videos.
You receive a timestamped transcript split into numbered sentences (S<id>); each word is numbered within its sentence and carries its start time in seconds (n:word@time).

Produce an edit plan:
- title: a catchy Korean title of at most 22 characters, shown on screen for the whole short.
- mood: the background-music mood that fits the content.
- Choose a total length that suits the material: usually 20-45 seconds of speech, never more than 55. A complete, satisfying mini-story beats cramming.
- hook: the single most curiosity-provoking line in the whole video, as a word range inside one sentence, at most 3 seconds long when spoken (check the word times). It is moved to the very start of the short. It must make a viewer need to know what happens next (a surprising claim, a question, a teaser) without giving away the payoff.
- body: sentence ids that follow the hook, in chronological order, forming a coherent arc that pays off the hook. Do not include the hook's sentence. Skip filler, off-topic, repeated or hesitant sentences.
- subtitles: for the hook sentence and every body sentence, natural spoken Korean subtitle chunks. Translate when the source is not Korean; when it is Korean, clean it up (drop fillers like 음/어/그, fix obvious transcription errors) without changing the meaning. Each chunk is one line of at most 16 Korean characters and covers a contiguous word range (first_word..last_word, word numbers of that sentence) whose meaning it carries, so it appears exactly while those words are spoken. Chunks of a sentence are in order and together cover its words; for the hook sentence cover only the hook range.
- emphasis: 0-2 key words copied exactly from that chunk's text (the punchline, numbers, names, strong emotion). Leave it empty for most chunks."""

SCHEMA = {
    "type": "object",
    "properties": {
        "title": {"type": "string"},
        "mood": {"type": "string", "enum": MOODS},
        "hook": {
            "type": "object",
            "properties": {"sentence_id": {"type": "integer"}, "first_word": {"type": "integer"},
                           "last_word": {"type": "integer"}, "reason": {"type": "string"}},
            "required": ["sentence_id", "first_word", "last_word", "reason"],
            "additionalProperties": False,
        },
        "body": {"type": "array", "items": {"type": "integer"}},
        "subtitles": {
            "type": "array",
            "items": {
                "type": "object",
                "properties": {
                    "sentence_id": {"type": "integer"},
                    "chunks": {
                        "type": "array",
                        "items": {
                            "type": "object",
                            "properties": {"text": {"type": "string"}, "first_word": {"type": "integer"},
                                           "last_word": {"type": "integer"},
                                           "emphasis": {"type": "array", "items": {"type": "string"}}},
                            "required": ["text", "first_word", "last_word", "emphasis"],
                            "additionalProperties": False,
                        },
                    },
                },
                "required": ["sentence_id", "chunks"],
                "additionalProperties": False,
            },
        },
    },
    "required": ["title", "mood", "hook", "body", "subtitles"],
    "additionalProperties": False,
}


def ask_claude(name, dur, lang, words, sents):
    import anthropic
    lines = []
    for s in sents:
        ws = " ".join(f"{k}:{words[i][2]}@{words[i][0]:.1f}" for k, i in enumerate(range(s["a"], s["b"] + 1)))
        lines.append(f"S{s['id']} [{s['start']:.1f}-{s['end']:.1f}s] {ws}")
    user = (f"Video file: {name}\nDuration: {dur:.1f}s\nDetected spoken language: {lang}\n\n"
            "Transcript:\n" + "\n".join(lines))
    client = anthropic.Anthropic()
    kw = dict(model=CLAUDE_MODEL, max_tokens=32000, system=SYSTEM,
              messages=[{"role": "user", "content": user}],
              output_config={"effort": "high", "format": {"type": "json_schema", "schema": SCHEMA}})
    try:
        # 안전 분류기가 거절하면 서버가 다른 모델로 다시 시도하게 한다
        with client.beta.messages.stream(betas=["server-side-fallback-2026-07-01"], fallbacks="default", **kw) as st:
            msg = st.get_final_message()
    except anthropic.BadRequestError:
        with client.messages.stream(**kw) as st:
            msg = st.get_final_message()
    if msg.stop_reason == "refusal":
        raise AIError("AI가 이 영상의 편집안 만들기를 거절했어요.")
    if msg.stop_reason == "max_tokens":
        raise AIError("영상이 너무 길어서 AI 편집안이 중간에 끊겼어요.")
    return json.loads("".join(b.text for b in msg.content if b.type == "text"))


def chunk_words(words, a, b, limit=16):
    """자막 한 줄씩 나누기. 줄 길이가 고르게 되도록(가장 긴 줄이 가장 짧아지게) 나눈다."""
    keep = [i for i in range(a, b + 1) if not is_filler(words[i][2])]
    if not keep:
        return []
    L = [len(words[i][2]) for i in keep]
    m = len(keep)
    span = lambda x, y: sum(L[x:y]) + (y - x - 1)  # noqa: E731
    n = max(1, -(-span(0, m) // limit))
    while True:
        best = {0: (0, [])}  # 앞에서 k개 단어까지 나눴을 때 (가장 긴 줄, 나눈 위치)
        for _ in range(n):
            nxt = {}
            for x, (worst, cuts) in best.items():
                for y in range(x + 1, m + 1):
                    w = max(worst, span(x, y))
                    if y not in nxt or w < nxt[y][0]:
                        nxt[y] = (w, cuts + [y])
            best = nxt
        if m in best and (best[m][0] <= limit or n >= m):
            break
        n += 1
    edges = [0] + best[m][1]
    out = [keep[edges[k]:edges[k + 1]] for k in range(len(edges) - 1)]
    return [{"text": " ".join(words[j][2] for j in c), "a": c[0], "b": c[-1]} for c in out]


def heuristic_plan(name, words, sents):
    """AI 없이: 짧은 질문/감탄 문장을 훅으로, 그 뒤 문장들을 40초 정도 이어 붙인다."""
    def score(s):
        d = s["end"] - s["start"]
        cta = re.search(r"댓글|구독|좋아요|알림|subscribe|comment", s["text"], re.I) is not None
        return ("?" in s["text"]) * 3 + ("!" in s["text"]) * 2 + min(s["b"] - s["a"], 6) * 0.2 \
            - max(0, d - HOOK_MAX) * 2 - cta * 5

    hook = max(sents, key=score)
    b = hook["a"]
    while b < hook["b"] and words[b + 1][1] - words[hook["a"]][0] <= 3.0:
        b += 1
    body, total = [], 0.0
    order = [s for s in sents if s["id"] > hook["id"]] + [s for s in reversed(sents) if s["id"] < hook["id"]]
    for s in order:
        if total > 40:
            break
        body.append(s["id"])
        total += s["end"] - s["start"]
    body.sort()
    subs = [{"sentence_id": hook["id"], "chunks": chunk_words(words, hook["a"], b)}]
    subs += [{"sentence_id": i, "chunks": chunk_words(words, sents[i]["a"], sents[i]["b"])} for i in body]
    return {"title": os.path.splitext(name)[0][:22], "mood": "잔잔한", "body": body, "subtitles": subs,
            "hook": {"sentence_id": hook["id"], "first_word": 0, "last_word": b - hook["a"], "reason": "기본 규칙"}}, True


def mark(text, emphasis):
    text = re.sub(r"[\[\]{}\\]", "", text).strip()
    for e in emphasis[:2]:
        e = re.sub(r"[\[\]{}\\]", "", e).strip()
        if e and e in text:
            text = text.replace(e, f"[{e}]", 1)
    return text


def normalize_plan(raw, words, sents, heuristic):
    """AI 답을 검증해서 단어 번호(전체 기준)가 붙은 항목 목록으로 바꾼다."""
    n = len(sents)
    hk = raw["hook"]
    hs = sents[min(max(int(hk["sentence_id"]), 0), n - 1)]
    span = hs["b"] - hs["a"]
    a = hs["a"] + min(max(int(hk["first_word"]), 0), span)
    b = hs["a"] + min(max(int(hk["last_word"]), 0), span)
    a, b = min(a, b), max(a, b)
    while b > a and words[b][1] - words[a][0] > HOOK_MAX:
        b -= 1
    items = [{"kind": "hook", "sid": hs["id"], "a": a, "b": b}]
    for sid in sorted({int(i) for i in raw["body"] if 0 <= int(i) < n and int(i) != hs["id"]}):
        items.append({"kind": "body", "sid": sid, "a": sents[sid]["a"], "b": sents[sid]["b"]})
    subs = {}
    for s in raw["subtitles"]:
        sid = int(s["sentence_id"])
        if not 0 <= sid < n:
            continue
        base = sents[sid]["a"]
        subs[sid] = [{"text": mark(c["text"], c.get("emphasis", [])) if not heuristic else c["text"],
                      "a": c["a"] if heuristic else base + int(c["first_word"]),
                      "b": c["b"] if heuristic else base + int(c["last_word"])} for c in s["chunks"]]
    total = 0.0
    keep = []
    for it in items:
        it["start"], it["end"] = words[it["a"]][0], words[it["b"]][1]
        d = sum(e - s for s, e in cut_intervals(words, it["a"], it["b"]))
        if it["kind"] == "body" and total + d > MAX_SPEECH:
            break
        total += d
        cs = [dict(c, a=max(c["a"], it["a"]), b=min(c["b"], it["b"])) for c in subs.get(it["sid"], [])]
        cs = [c for c in cs if c["a"] <= c["b"] and c["text"]]
        it["subs"] = cs or chunk_words(words, it["a"], it["b"])
        it["text"] = " ".join(words[i][2] for i in range(it["a"], it["b"] + 1))
        it["on"] = True
        keep.append(it)
    title = re.sub(r"[{}\\]", "", str(raw.get("title", "")))[:40]
    mood = raw.get("mood") if raw.get("mood") in MOODS else "잔잔한"
    return {"title": title, "mood": mood, "hookReason": hk.get("reason", ""), "items": keep}


# ───────── 컷 (군말/긴 쉼 빼기)
def cut_intervals(words, a, b, gap=0.3, pre=0.05, post=0.12):
    ivs = []
    for i in range(a, b + 1):
        if is_filler(words[i][2]):
            continue
        s, e = words[i][0], words[i][1]
        if ivs and s - ivs[-1][1] <= gap:
            ivs[-1][1] = e
        else:
            ivs.append([s, e])
    out = []
    for k, (s, e) in enumerate(ivs):
        s = max(s - pre, out[-1][1] if out else 0)
        e = e + post
        if k + 1 < len(ivs):
            e = min(e, ivs[k + 1][0] - pre)
        if e - s > 0.08:
            out.append([round(s, 3), round(e, 3)])
    return out


# ───────── 얼굴 위치
YUNET_SHA = "8f2383e4dd3cfbb4553ea8718107fc0423210dc964f9f4280604804ed2552fa4"
YUNET_URLS = ["https://huggingface.co/opencv/face_detection_yunet/resolve/main/face_detection_yunet_2023mar.onnx",
              "https://media.githubusercontent.com/media/opencv/opencv_zoo/main/models/face_detection_yunet/face_detection_yunet_2023mar.onnx"]
_det = {}


def _yunet():
    """얼굴 찾기 모델(YuNet, 230KB)을 처음 한 번 내려받는다. 실패하면 None (Haar 로 대신)."""
    import cv2
    import urllib.request
    path = os.path.join(WORK, "models", "yunet.onnx")
    if not os.path.isfile(path):
        os.makedirs(os.path.dirname(path), exist_ok=True)
        for url in YUNET_URLS:
            try:
                data = urllib.request.urlopen(url, timeout=30).read()
            except Exception as err:
                print("yunet download failed:", url, err)
                continue
            if hashlib.sha256(data).hexdigest() == YUNET_SHA:
                with open(path, "wb") as f:
                    f.write(data)
                break
    if not os.path.isfile(path) or not hasattr(cv2, "FaceDetectorYN"):
        return None
    return cv2.FaceDetectorYN.create(path, "", (320, 320), 0.6, 0.3, 5000)


def detect_x(fr):
    """한 프레임에서 가장 큰 얼굴의 가로 중심(0~1). 없으면 None."""
    import cv2
    if "yn" not in _det:
        _det["yn"] = _yunet()
        _det["haar"] = [cv2.CascadeClassifier(os.path.join(cv2.data.haarcascades, n))
                        for n in ("haarcascade_frontalface_default.xml", "haarcascade_profileface.xml")]
    sc = 640 / fr.shape[1]
    img = cv2.resize(fr, None, fx=sc, fy=sc)
    if _det["yn"] is not None:
        _det["yn"].setInputSize((img.shape[1], img.shape[0]))
        _, faces = _det["yn"].detect(img)
        if faces is None or not len(faces):
            return None
        b = max(faces, key=lambda r: r[2] * r[3])
        return float((b[0] + b[2] / 2) / img.shape[1])
    g = cv2.equalizeHist(cv2.cvtColor(img, cv2.COLOR_BGR2GRAY))
    for k, cas in enumerate(_det["haar"]):
        for flip in ((False, True) if k else (False,)):
            src = cv2.flip(g, 1) if flip else g
            faces = cas.detectMultiScale(src, scaleFactor=1.1, minNeighbors=6, minSize=(40, 40))
            if len(faces):
                x, y, w, h = max(faces, key=lambda f: f[2] * f[3])
                cx = (x + w / 2) / src.shape[1]
                return float(1 - cx if flip else cx)
    return None


def face_x(cap, times):
    """여러 시점에서 얼굴의 가로 중심(0~1) 중앙값. 못 찾으면 None."""
    import cv2
    xs, frame0 = [], None
    for t in times:
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, fr = cap.read()
        if not ok:
            continue
        frame0 = fr if frame0 is None else frame0
        x = detect_x(fr)
        if x is not None:
            xs.append(x)
    return (float(np.median(xs)) if xs else None), frame0


def face_runs(cap, s, e, cx0, step=0.5, tol=0.07):
    """구간 안에서 얼굴을 따라가도록, 얼굴 위치가 크게 바뀌는 곳에서 구간을 나눈다."""
    import cv2
    ts = list(np.arange(s + 0.2, e - 0.1, step)) or [(s + e) / 2]
    xs, prev = [], cx0
    for t in ts:
        cap.set(cv2.CAP_PROP_POS_MSEC, t * 1000)
        ok, fr = cap.read()
        x = detect_x(fr) if ok else None
        prev = x if x is not None else prev
        xs.append(prev)
    runs = [[s, None, [xs[0]]]]
    for t, x in zip(ts[1:], xs[1:]):
        if abs(x - np.median(runs[-1][2])) > tol and t - runs[-1][0] >= 1.0:
            cut = t - step / 2
            runs[-1][1] = cut
            runs.append([cut, None, [x]])
        else:
            runs[-1][2].append(x)
    runs[-1][1] = e
    return [(round(a, 3), round(b, 3), float(np.median(v))) for a, b, v in runs if b - a > 0.05]


def crop_box(src, cx):
    """원본에서 9:16로 잘라낼 영역. 세로 영상이면 None(자르지 않음)."""
    w, h = src["w"], src["h"]
    if w / h <= 0.62:
        return None
    cw = int(round(h * 9 / 16)) // 2 * 2
    x = int(round(cx * w - cw / 2))
    return cw, h, max(0, min(w - cw, x)) // 2 * 2


def find_faces(path, src, items, plan_dir):
    import cv2
    cap = cv2.VideoCapture(path)
    prev = 0.5
    for k, it in enumerate(items):
        d = it["end"] - it["start"]
        cx, fr = face_x(cap, [it["start"] + d * f for f in (0.2, 0.5, 0.8)])
        it["face"] = cx is not None
        it["cx"] = round(cx if cx is not None else prev, 3)
        prev = it["cx"]
        if fr is not None:
            box = crop_box({"w": fr.shape[1], "h": fr.shape[0]}, it["cx"])
            if box:
                cw, ch, x = box
                fr = fr[:, x:x + cw]
            fr = cv2.resize(fr, (270, 480)) if box else cv2.resize(fr, (270, int(270 * fr.shape[0] / fr.shape[1])))
            cv2.imwrite(os.path.join(plan_dir, f"thumb_{k}.jpg"), fr, [cv2.IMWRITE_JPEG_QUALITY, 82])
            it["thumb"] = f"thumb_{k}.jpg"
    cap.release()


# ───────── 배경 음악
SYNTH = {  # bpm, 코드(근음 MIDI, 장/단), 드럼, 아르페지오
    "밝은": (112, [(60, 1), (67, 1), (69, 0), (65, 1)], True, True),
    "잔잔한": (78, [(65, 1), (62, 0), (58, 1), (60, 1)], False, True),
    "긴장감": (96, [(57, 0), (53, 1), (60, 1), (55, 1)], True, False),
    "감동": (70, [(64, 0), (60, 1), (67, 1), (62, 1)], False, True),
    "웅장한": (88, [(50, 0), (46, 1), (48, 1), (50, 0)], True, False),
    "코믹": (128, [(60, 1), (65, 1), (67, 1), (60, 1)], True, True),
}


def synth_track(mood):
    path = os.path.join(WORK, "music", f"{mood}.wav")
    if os.path.isfile(path):
        return path
    os.makedirs(os.path.dirname(path), exist_ok=True)
    bpm, chords, drums, arp = SYNTH[mood]
    sr, beat = 44100, 60 / bpm
    bar = beat * 4
    total = int(sr * bar * 2 * len(chords) * 2)  # 코드당 2마디, 진행 2번
    out = np.zeros(total)
    f = lambda m: 440 * 2 ** ((m - 69) / 12)  # noqa: E731
    for rep in range(2):
        for ci, (root, major) in enumerate(chords):
            t0 = int(((rep * len(chords) + ci) * 2 * bar) * sr)
            n = int(2 * bar * sr)
            t = np.arange(n) / sr
            notes = [root - 12, root, root + (4 if major else 3), root + 7]
            env = np.minimum(1, t / 0.4) * np.minimum(1, (2 * bar - t) / 0.4)
            pad = sum(np.sin(2 * np.pi * f(m) * t) + 0.5 * np.sin(2 * np.pi * f(m) * 1.003 * t) for m in notes)
            out[t0:t0 + n] += 0.06 * pad * env
            if arp:
                step = beat / 2
                seq = notes[1:] + [root + 12]
                for k in range(int(2 * bar / step)):
                    s0 = t0 + int(k * step * sr)
                    ln = int(step * sr * 1.5)
                    tt = np.arange(min(ln, total - s0)) / sr
                    fq = f(seq[k % len(seq)] + 12)
                    out[s0:s0 + len(tt)] += 0.10 * (np.sin(2 * np.pi * fq * tt) + 0.3 * np.sin(4 * np.pi * fq * tt)) * np.exp(-tt * 6)
            if drums:
                for k in range(int(2 * bar / beat)):
                    s0 = t0 + int(k * beat * sr)
                    tt = np.arange(int(0.25 * sr)) / sr
                    tt = tt[: total - s0]
                    out[s0:s0 + len(tt)] += 0.35 * np.sin(2 * np.pi * (50 + 70 * np.exp(-tt * 30)) * tt) * np.exp(-tt * 12)
                    h0 = s0 + int(beat / 2 * sr)
                    hl = min(int(0.05 * sr), total - h0)
                    if hl > 0:
                        nz = np.diff(np.random.default_rng(k).standard_normal(hl + 1))
                        out[h0:h0 + hl] += 0.03 * nz * np.exp(-np.arange(hl) / sr * 60)
    out = out / (np.abs(out).max() + 1e-9) * 0.7
    pcm = (out * 32767).astype(np.int16)
    with wave.open(path, "wb") as wv:
        wv.setnchannels(1)
        wv.setsampwidth(2)
        wv.setframerate(sr)
        wv.writeframes(pcm.tobytes())
    return path


def music_tracks(mood):
    tracks = []
    folder = os.path.join(MUSIC, mood)
    if os.path.isdir(folder):
        for fn in sorted(os.listdir(folder)):
            if os.path.splitext(fn)[1].lower() in AUDIO_EXT:
                tracks.append({"id": f"user:{mood}/{fn}", "name": fn})
    tracks.append({"id": f"synth:{mood}", "name": f"기본 {mood} 음악 (자동 생성)"})
    tracks.append({"id": "none", "name": "음악 없음"})
    return tracks


def music_path(track_id):
    if not track_id or track_id == "none":
        return None
    kind, _, rest = track_id.partition(":")
    if kind == "synth" and rest in MOODS:
        return synth_track(rest)
    if kind == "user":
        mood, _, fn = rest.partition("/")
        p = os.path.join(MUSIC, mood, os.path.basename(fn))
        if mood in MOODS and os.path.isfile(p):
            return p
    return None


# ───────── 계획 작업
def plan_dir(plan_id):
    if not re.fullmatch(r"[0-9a-f]{32}", str(plan_id)):
        raise AIError("편집안을 찾을 수 없어요.")
    return os.path.join(WORK, "plans", plan_id)


def run_plan(job, name, size):
    def progress(p, msg):
        job.update(progress=p, message=msg)

    try:
        path = input_path(name)
        if not shutil.which("ffmpeg"):
            raise AIError("ffmpeg 가 없어요. 설치한 뒤 다시 시도해 주세요.")
        src = probe(path)
        job["stage"] = "transcribe"
        tr = transcribe(path, size if size in WHISPER_MODELS else "small",
                        lambda p, m: progress(0.05 + 0.55 * p, m))
        words = tr["words"]
        sents = split_sentences(words)
        job["stage"] = "plan"
        progress(0.62, "AI가 편집안을 만드는 중... (1~2분)")
        warning = ""
        try:
            raw, heuristic = ask_claude(name, src["dur"], tr["lang"], words, sents), False
        except Exception as err:
            print("AI plan failed:", repr(err))
            raw, heuristic = heuristic_plan(name, words, sents)
            warning = (str(err) + " 기본 규칙으로 만들었어요.") if isinstance(err, AIError) else ai_failure_message(err)
            if tr["lang"] != "ko":
                warning += " 그래서 자막이 한국어로 번역되지 않았어요."
        plan = normalize_plan(raw, words, sents, heuristic)
        if not plan["items"]:
            raise AIError("쓸 만한 구간을 찾지 못했어요.")
        plan_id = uuid.uuid4().hex
        pdir = plan_dir(plan_id)
        os.makedirs(pdir)
        job["stage"] = "faces"
        progress(0.88, "얼굴 위치 찾는 중...")
        find_faces(path, src, plan["items"], pdir)
        plan.update(id=plan_id, file=name, src=src, lang=tr["lang"], warning=warning, ai=not heuristic,
                    music=f"synth:{plan['mood']}", moods=MOODS)
        with open(os.path.join(pdir, "words.json"), "w", encoding="utf-8") as f:
            json.dump(words, f)
        save_plan(plan)
        job.update(stage="done", progress=1, message="편집안이 준비됐어요.", plan=public_plan(plan))
    except AIError as err:
        job.update(stage="error", error=str(err))
    except Exception as err:
        print("plan failed:", repr(err))
        job.update(stage="error", error=f"편집안을 만들지 못했어요. ({err})")


def ai_failure_message(err):
    n = type(err).__name__
    if n in ("AuthenticationError", "PermissionDeniedError") or "api_key" in str(err).lower() or "credential" in str(err).lower() or "authentication" in str(err).lower():
        return "Claude API 키가 없어서 AI 대신 기본 규칙으로 편집안을 만들었어요."
    if n == "RateLimitError":
        return "AI 사용량 한도에 걸려서 기본 규칙으로 편집안을 만들었어요."
    if n in ("APIConnectionError", "APITimeoutError"):
        return "AI 서버에 연결하지 못해서 기본 규칙으로 편집안을 만들었어요."
    if n == "ModuleNotFoundError":
        return "anthropic 모듈이 없어서 기본 규칙으로 편집안을 만들었어요."
    return f"AI 편집안을 만들지 못해서 기본 규칙으로 만들었어요. ({n})"


def save_plan(plan):
    with open(os.path.join(plan_dir(plan["id"]), "plan.json"), "w", encoding="utf-8") as f:
        json.dump(plan, f, ensure_ascii=False)


def load_plan(plan_id):
    p = os.path.join(plan_dir(plan_id), "plan.json")
    if not os.path.isfile(p):
        raise AIError("편집안을 찾을 수 없어요. 다시 만들어 주세요.")
    with open(p, encoding="utf-8") as f:
        return json.load(f)


def public_plan(plan):
    p = dict(plan)
    p["tracks"] = {m: music_tracks(m) for m in MOODS}
    words = json.load(open(os.path.join(plan_dir(plan["id"]), "words.json"), encoding="utf-8"))
    p["duration"] = round(sum(e - s for it in plan["items"] if it.get("on", True)
                              for s, e in cut_intervals(words, it["a"], it["b"])), 1)
    return p


def apply_edits(plan, edits):
    """화면에서 고친 내용(제목, 분위기, 음악, 구간 켜고 끄기, 자막 글)만 반영한다. 시간 정보는 서버 것을 쓴다."""
    if isinstance(edits.get("title"), str):
        plan["title"] = re.sub(r"[{}\\]", "", edits["title"])[:40]
    if edits.get("mood") in MOODS:
        plan["mood"] = edits["mood"]
    if isinstance(edits.get("music"), str):
        plan["music"] = edits["music"]
    for k, e in enumerate(edits.get("items") or []):
        if k >= len(plan["items"]) or not isinstance(e, dict):
            continue
        it = plan["items"][k]
        if isinstance(e.get("on"), bool):
            it["on"] = e["on"]
        for j, t in enumerate(e.get("subs") or []):
            if j < len(it["subs"]) and isinstance(t, str):
                it["subs"][j]["text"] = re.sub(r"[{}\\]", "", t).strip()[:80]
    if not any(it.get("on", True) for it in plan["items"]):
        raise AIError("최소 한 구간은 켜 두어야 해요.")
    return plan


# ───────── 렌더링
def ass_time(t):
    cs = int(round(max(t, 0) * 100))
    return f"{cs // 360000}:{cs // 6000 % 60:02d}:{cs // 100 % 60:02d}.{cs % 100:02d}"


def font_setup(job_dir):
    """자막용 한글 글꼴 이름을 정하고, 가능하면 글꼴 파일을 작업 폴더로 복사한다."""
    sysname = platform.system()
    if sysname == "Windows":
        name, files = "Malgun Gothic", [r"C:\Windows\Fonts\malgunbd.ttf", r"C:\Windows\Fonts\malgun.ttf"]
    elif sysname == "Darwin":
        name, files = "Apple SD Gothic Neo", ["/System/Library/Fonts/AppleSDGothicNeo.ttc"]
    else:
        name, files = "Noto Sans CJK KR", glob.glob("/usr/share/fonts/**/NotoSansCJK-Bold.ttc", recursive=True)
    fdir = os.path.join(job_dir, "fonts")
    os.makedirs(fdir, exist_ok=True)
    for f in files:
        if os.path.isfile(f):
            shutil.copy(f, fdir)
    return name


def styled(text, big, color="&H0000E5FF&"):
    return re.sub(r"\[([^\]]+)\]", lambda m: f"{{\\fs{big}\\c{color}}}{m.group(1)}{{\\r}}", text)


def load_rms(path, hop=0.01):
    """10ms 단위 소리 크기. 받아쓰기 시각이 실제 말보다 길게 잡히는 걸 다듬는 데 쓴다."""
    pcm = subprocess.run(["ffmpeg", "-v", "error", "-i", path, "-vn", "-ac", "1", "-ar", "16000", "-f", "f32le", "-"],
                         capture_output=True).stdout
    a = np.frombuffer(pcm, np.float32)
    n = int(16000 * hop)
    a = a[: len(a) // n * n].reshape(-1, n)
    return np.sqrt((a ** 2).mean(axis=1) + 1e-12)


def tighten(ivs, rms, hop=0.01, max_gap=0.35, pad=0.08):
    """구간 앞뒤의 조용한 부분을 깎고, 구간 안의 긴 쉼(0.35초 넘게 조용한 곳)은 잘라 낸다."""
    if rms is None or not len(rms):
        return ivs
    loud = rms > max(np.percentile(rms, 95) * 0.04, 1e-3)
    out = []
    for s, e in ivs:
        a, b = int(s / hop), min(int(e / hop), len(loud))
        idx = np.flatnonzero(loud[a:b])
        if not len(idx):
            continue
        runs, start, last = [], idx[0], idx[0]
        for i in idx[1:]:
            if (i - last) * hop > max_gap:
                runs.append((start, last))
                start = i
            last = i
        runs.append((start, last))
        for r0, r1 in runs:
            out.append([max(s, (a + r0) * hop - pad), min(e, (a + r1 + 1) * hop + pad)])
    merged = []
    for s, e in out:
        if merged and s <= merged[-1][1]:
            merged[-1][1] = max(merged[-1][1], e)
        elif e - s > 0.08:
            merged.append([round(s, 3), round(e, 3)])
    return merged


def build_segments(plan, words, rms=None):
    segs, tl = [], 0.0
    word_out = {}
    for k, it in enumerate(plan["items"]):
        if not it.get("on", True):
            continue
        for s, e in tighten(cut_intervals(words, it["a"], it["b"]), rms):
            for i in range(it["a"], it["b"] + 1):
                w0, w1 = words[i][0], words[i][1]
                if w0 < e and w1 > s and (k, i) not in word_out and not is_filler(words[i][2]):
                    word_out[(k, i)] = (tl + max(w0, s) - s, tl + min(w1, e) - s)
            segs.append({"s": s, "e": e, "item": k, "cx": it["cx"], "t0": tl})
            tl += e - s
    return segs, word_out, tl


def write_ass(plan, segs, word_out, total, path, font):
    head = f"""[Script Info]
ScriptType: v4.00+
PlayResX: {OUT_W}
PlayResY: {OUT_H}
WrapStyle: 0
ScaledBorderAndShadow: yes

[V4+ Styles]
Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding
Style: Sub,{font},78,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,6,2,2,70,70,500,1
Style: Hook,{font},92,&H00FFFFFF,&H00FFFFFF,&H00000000,&H80000000,1,0,0,0,100,100,0,0,1,7,3,2,70,70,520,1
Style: Title,{font},62,&H00FFFFFF,&H00FFFFFF,&H50000000,&H50000000,1,0,0,0,100,100,0,0,3,16,0,8,90,90,170,1

[Events]
Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text
"""
    ev = []
    if plan.get("title"):
        ev.append(f"Dialogue: 1,{ass_time(0)},{ass_time(total)},Title,,0,0,0,,{plan['title']}")
    cues = []
    for k, it in enumerate(plan["items"]):
        if not it.get("on", True):
            continue
        for c in it["subs"]:
            ts = [word_out[(k, i)] for i in range(c["a"], c["b"] + 1) if (k, i) in word_out]
            if ts and c["text"]:
                cues.append([ts[0][0], ts[-1][1], c["text"], it["kind"] == "hook"])
    for n, cue in enumerate(cues):  # 다음 자막 전까지 조금 더 보이게, 겹치지는 않게
        nxt = cues[n + 1][0] if n + 1 < len(cues) else total
        cue[1] = min(nxt, max(cue[1] + 0.25, cue[0] + 0.7))
        style, big = ("Hook", 120) if cue[3] else ("Sub", 104)
        ev.append(f"Dialogue: 0,{ass_time(cue[0])},{ass_time(cue[1])},{style},,0,0,0,,{styled(cue[2], big)}")
    with open(path, "w", encoding="utf-8") as f:
        f.write(head + "\n".join(ev) + "\n")
    return cues


def run_render(job, plan_id, edits):
    try:
        plan = apply_edits(load_plan(plan_id), edits or {})
        save_plan(plan)
        pdir = plan_dir(plan_id)
        words = json.load(open(os.path.join(pdir, "words.json"), encoding="utf-8"))
        path = input_path(plan["file"])
        src = plan["src"]
        job.update(stage="render", progress=0.01, message="쉬는 구간 다듬는 중...")
        segs, word_out, total = build_segments(plan, words, load_rms(path))
        if not segs:
            raise AIError("렌더링할 구간이 없어요.")
        if crop_box(src, 0.5):
            import cv2
            job.update(stage="render", progress=0.01, message="얼굴 따라가는 중...")
            cap = cv2.VideoCapture(path)
            split = []
            for sg in segs:
                runs = face_runs(cap, sg["s"], sg["e"], sg["cx"])
                for n, (a, b, cx) in enumerate(runs):  # 이어지는 말 중간에서는 소리를 줄이지 않는다
                    split.append(dict(sg, s=a, e=b, cx=cx, fin=n == 0, fout=n == len(runs) - 1))
            cap.release()
            segs = split
        jdir = os.path.join(pdir, "render")
        shutil.rmtree(jdir, ignore_errors=True)
        os.makedirs(jdir)
        font = font_setup(jdir)
        write_ass(plan, segs, word_out, total, os.path.join(jdir, "subs.ass"), font)
        mus = music_path(plan.get("music"))
        cmd = ["ffmpeg", "-y", "-v", "error", "-nostats", "-progress", "pipe:1"]
        for sg in segs:
            cmd += ["-ss", f"{sg['s']:.3f}", "-t", f"{sg['e'] - sg['s']:.3f}", "-i", path]
        if mus:
            cmd += ["-stream_loop", "-1", "-i", mus]
        fc = []
        for i, sg in enumerate(segs):
            box = crop_box(src, sg["cx"])
            geo = (f"crop={box[0]}:{box[1]}:{box[2]}:0,scale={OUT_W}:{OUT_H}:flags=lanczos" if box else
                   f"scale={OUT_W}:{OUT_H}:force_original_aspect_ratio=decrease,pad={OUT_W}:{OUT_H}:(ow-iw)/2:(oh-ih)/2")
            d = sg["e"] - sg["s"]
            fc.append(f"[{i}:v]{geo},setsar=1,fps={FPS},format=yuv420p,setpts=PTS-STARTPTS[v{i}]")
            fades = ([",afade=t=in:d=0.015"] if sg.get("fin", True) else []) + \
                ([f",afade=t=out:st={max(d - 0.03, 0):.3f}:d=0.03"] if sg.get("fout", True) else [])
            fc.append(f"[{i}:a]aresample=48000,aformat=channel_layouts=stereo,asetpts=PTS-STARTPTS{''.join(fades)}[a{i}]")
        fc.append("".join(f"[v{i}][a{i}]" for i in range(len(segs))) + f"concat=n={len(segs)}:v=1:a=1[vc][ac]")
        fc.append("[vc]ass=subs.ass:fontsdir=fonts[vo]")
        if mus:
            m = len(segs)
            fc.append(f"[{m}:a]aresample=48000,aformat=channel_layouts=stereo,atrim=0:{total:.3f},volume=0.22,"
                      f"afade=t=in:d=1,afade=t=out:st={max(total - 1.5, 0):.3f}:d=1.5[mus]")
            fc.append("[ac]asplit=2[sp1][sp2]")
            fc.append("[mus][sp2]sidechaincompress=threshold=0.02:ratio=8:attack=15:release=400[duck]")
            fc.append("[sp1][duck]amix=inputs=2:duration=first:dropout_transition=0:normalize=0[ao]")
            aout = "[ao]"
        else:
            aout = "[ac]"
        stem = re.sub(r"[^\w가-힣-]+", "_", os.path.splitext(plan["file"])[0])[:40]
        out_name = f"{stem}_shorts_{time.strftime('%Y%m%d-%H%M%S')}.mp4"
        tmp = os.path.join(jdir, "out.mp4")
        cmd += ["-filter_complex", ";".join(fc), "-map", "[vo]", "-map", aout,
                "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-profile:v", "high", "-pix_fmt", "yuv420p",
                "-c:a", "aac", "-b:a", "192k", "-ar", "48000", "-movflags", "+faststart", "-t", f"{total:.3f}", tmp]
        job.update(stage="render", progress=0.02, message="렌더링 중...")
        proc = subprocess.Popen(cmd, cwd=jdir, stdout=subprocess.PIPE, stderr=subprocess.PIPE, text=True)
        err_lines = []
        threading.Thread(target=lambda: err_lines.extend(proc.stderr), daemon=True).start()
        for line in proc.stdout:
            if line.startswith("out_time_us=") and line[12:].strip().isdigit():
                p = int(line[12:]) / 1e6 / max(total, 0.1)
                job.update(progress=min(0.99, p), message=f"렌더링 중... {int(min(p, 1) * 100)}%")
        if proc.wait():
            print("ffmpeg failed:", "".join(err_lines)[-2000:])
            raise AIError("렌더링에 실패했어요. " + "".join(err_lines)[-300:])
        shutil.move(tmp, os.path.join(OUTPUT, out_name))
        job.update(stage="done", progress=1, message="완성!", output=out_name, duration=round(float(total), 1))
    except AIError as err:
        job.update(stage="error", error=str(err))
    except Exception as err:
        print("render failed:", repr(err))
        job.update(stage="error", error=f"렌더링에 실패했어요. ({err})")


def output_path(name):
    name = os.path.basename(str(name))
    p = os.path.join(OUTPUT, name)
    if not name.endswith(".mp4") or not os.path.isfile(p):
        raise AIError("파일을 찾을 수 없어요.")
    return p
