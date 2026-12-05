#!/usr/bin/env python3
"""숏츠 메이커 서버 — 유튜브 링크로 영상·많이 본 구간·자막을 가져온다.

    pip install -r requirements.txt   (ffmpeg 도 설치되어 있어야 함)
    python server.py                  → http://localhost:8000
"""
import argparse
import glob
import json
import os
import re
import shutil
import subprocess
import tempfile
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

import yt_dlp
from yt_dlp.networking import Request

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(ROOT, "cache")
MAX_DURATION = 3 * 60 * 60
CACHE_TTL = 24 * 60 * 60
YT_URL = re.compile(r"^https?://((www|m|music)\.)?(youtube\.com/(watch\?|shorts/|live/|embed/)|youtu\.be/)\S+$")
JOBS = {}


def base_opts():
    # yt-dlp needs a JS runtime for YouTube; deno is its default, node also works
    rt = {name: {} for name in ("deno", "node") if shutil.which(name)}
    return {"quiet": True, "no_warnings": True, "noprogress": True, "noplaylist": True, "js_runtimes": rt}


# yt-dlp 의 영어 오류를 사용자가 읽을 수 있는 한국어로 바꾼다
ERRORS = [
    (r"private video", "비공개 영상이라 가져올 수 없어요."),
    (r"sign in to confirm your age|age[- ]restricted|inappropriate for some users", "연령 제한 영상이라 가져올 수 없어요."),
    (r"members[- ]only|join this channel", "채널 멤버십 전용 영상이라 가져올 수 없어요."),
    (r"not a bot|too many requests|http error 429", "유튜브가 잠시 요청을 막았어요. 몇 분 뒤에 다시 시도해 주세요."),
    (r"available in your country|blocked it in your country|geo.?restrict", "이 지역에서는 볼 수 없는 영상이에요."),
    (r"premieres in|live event will begin|this live event", "아직 공개되지 않은 영상이에요."),
    (r"copyright", "저작권 문제로 삭제된 영상이에요."),
    (r"removed|terminated|deleted", "삭제된 영상이에요."),
    (r"video unavailable|is not available|does not exist|incomplete youtube id|invalid|unsupported url", "영상을 찾을 수 없어요. 링크가 맞는지 확인해 주세요."),
    (r"http error 403|forbidden", "유튜브가 영상 받기를 막았어요. 잠시 뒤 다시 시도해 주세요."),
    (r"unable to download|connection|timed out|network|urlopen", "유튜브에 연결하지 못했어요. 인터넷 연결을 확인하고 다시 시도해 주세요."),
]


def korean_error(msg):
    low = msg.lower()
    for pat, ko in ERRORS:
        if re.search(pat, low):
            return ko
    return "영상을 가져오지 못했어요. (" + msg[:200] + ")"


def pick_track(tracks, prefs):
    keys = list(tracks)
    for p in prefs:
        if not p:
            continue
        for k in keys:
            if k == p or k == p + "-orig" or k.split("-")[0] == p:
                if any(f.get("ext") == "json3" for f in tracks[k]):
                    return k
    return None


def parse_json3(raw, word_level=False):
    """json3 자막 → (줄 목록, 단어 목록). 자동 자막은 단어마다 시각이 있어 단어 목록도 만든다."""
    rows, words = [], []
    for e in json.loads(raw).get("events", []):
        segs = e.get("segs") or []
        text = "".join(s.get("utf8", "") for s in segs).replace("\n", " ").strip()
        if not text:
            continue
        st = e.get("tStartMs", 0) / 1000
        en = st + e.get("dDurationMs", 0) / 1000
        rows.append([st, en, re.sub(r"\s+", " ", text)])
        if word_level:
            ev = []
            for s in segs:
                w = s.get("utf8", "").strip()
                if w:
                    ev.append([st + s.get("tOffsetMs", 0) / 1000, w])
            for i, (t, w) in enumerate(ev):
                words.append([t, ev[i + 1][0] if i + 1 < len(ev) else en, w])
    rows.sort(key=lambda r: r[0])
    for a, b in zip(rows, rows[1:]):  # auto captions overlap while rolling
        if b[0] > a[0]:
            a[1] = min(a[1], b[0])
    words.sort(key=lambda w: w[0])
    for a, b in zip(words, words[1:]):
        a[1] = min(a[1], b[0]) if b[0] > a[0] else a[1]
    caps = [{"start": round(a, 2), "end": round(b, 2), "text": t} for a, b, t in rows if b > a]
    return caps, [[round(a, 2), round(b, 2), w] for a, b, w in words]


def fetch_captions(ydl, info):
    """(줄, 단어, 언어, 자동 여부, 오류) — 유튜브가 자막 요청을 자주 429 로 막아서 몇 번 다시 시도한다."""
    orig = (info.get("language") or "").split("-")[0]
    prefs = [orig, "ko", "en"]
    err = None
    for kind in ("subtitles", "automatic_captions"):
        tracks = info.get(kind) or {}
        key = pick_track(tracks, prefs)
        if not key:
            continue
        fmt = next(f for f in tracks[key] if f.get("ext") == "json3")
        ext = {}
        if fmt.get("impersonate"):  # 유튜브 자막 주소는 브라우저처럼 요청해야 429 를 덜 받는다 (curl_cffi 필요)
            target, _ = ydl._parse_impersonate_targets(fmt["impersonate"])
            if target:
                ext["impersonate"] = target
        req = Request(fmt["url"], headers=fmt.get("http_headers") or {}, extensions=ext)
        for wait in (0, 2, 5, 10):
            time.sleep(wait)
            try:
                caps, words = parse_json3(ydl.urlopen(req).read(), kind == "automatic_captions")
                if caps:
                    return caps, words, key, kind == "automatic_captions", None
                break
            except Exception as e:  # captions are optional
                err = str(e)
                print("captions failed:", kind, key, err)
                if "429" not in err:
                    break
    return [], [], None, False, err


VIDEO_ID = re.compile(r"(?:v=|youtu\.be/|shorts/|live/|embed/)([\w-]{11})")


def run_job(job, url, height, vp9):
    try:
        m = VIDEO_ID.search(url)
        if m:  # 24시간 안에 받은 영상이면 유튜브에 다시 묻지 않는다
            stem = f"{m.group(1)}_{height}_{'vp9' if vp9 else 'avc'}"
            meta = os.path.join(CACHE, stem + ".json")
            if os.path.isfile(meta) and os.path.isfile(os.path.join(CACHE, stem + ".mp4")):
                with open(meta, encoding="utf-8") as f:
                    result = json.load(f)
                if not result.get("captionError"):
                    return job.update(stage="done", progress=1, message="완료", result=result)
        job.update(stage="info", message="영상 정보 읽는 중...")
        with yt_dlp.YoutubeDL(base_opts()) as ydl:
            info = ydl.extract_info(url, download=False)
            if info.get("is_live"):
                raise RuntimeError("라이브 방송은 지원하지 않아요.")
            if (info.get("duration") or 0) > MAX_DURATION:
                raise RuntimeError("3시간보다 긴 영상은 지원하지 않아요.")
            job.update(stage="captions", message="자막 가져오는 중...", title=info.get("title"))
            captions, words, cap_lang, cap_auto, cap_err = fetch_captions(ydl, info)

        vid = info["id"]
        stem = f"{vid}_{height}_{'vp9' if vp9 else 'avc'}"
        found = glob.glob(os.path.join(CACHE, stem + ".mp4"))
        if not found:
            seen = []

            def hook(d):
                if d["status"] == "downloading":
                    if d["filename"] not in seen:
                        seen.append(d["filename"])
                    total = d.get("total_bytes") or d.get("total_bytes_estimate") or 0
                    pct = d.get("downloaded_bytes", 0) / total if total else 0
                    job.update(stage="download", progress=pct,
                               message=f"유튜브에서 영상 받는 중 ({len(seen)}번째 파일) {pct * 100:.0f}%")
                elif d["status"] == "finished":
                    job.update(message="영상과 소리 합치는 중...")

            # 크롬은 유튜브 H.264 스트림의 일부 구간에서 멈춘 채 seek 가 끝나지 않는 일이 있어
            # 브라우저가 VP9 을 재생할 수 있으면 VP9 을 먼저 받는다 (둘 다 mp4 로 합침)
            # m3u8(HLS) 스트림은 빈 파일로 끝나는 일이 있어 https 로 바로 받는 형식을 먼저 고른다
            h = f"[height<={height}][protocol^=http][protocol!*=m3u8]"
            vp9_first = f"bv*{h}[vcodec~='^vp0?9']+ba[ext=m4a][protocol^=http]/" if vp9 else ""
            fmt = (vp9_first +
                   f"bv*{h}[vcodec^=avc1]+ba[ext=m4a][protocol^=http]/"
                   f"bv*[height<={height}][ext=mp4]+ba[ext=m4a]/"
                   f"b[height<={height}][ext=mp4]/bv*[height<={height}]+ba/b")
            opts = {**base_opts(), "format": fmt, "format_sort": [f"res:{height}", "fps:30"], "merge_output_format": "mp4",
                    "outtmpl": os.path.join(CACHE, stem + ".%(ext)s"), "progress_hooks": [hook]}
            with yt_dlp.YoutubeDL(opts) as ydl:
                # 이미 받은 영상 정보를 다시 써서 유튜브에 한 번 더 묻지 않는다 (봇 확인·429 를 덜 만난다)
                try:
                    ydl.process_ie_result(info, download=True)
                except yt_dlp.utils.DownloadError as err:
                    if "403" not in str(err):
                        raise
                    # 영상 주소가 403 으로 거절되면 잠시 뒤 새 주소로 한 번 더 받는다
                    print("download 403, retrying with fresh info")
                    job.update(message="유튜브가 거절해서 다시 받는 중...")
                    time.sleep(3)
                    ydl.download([info.get("webpage_url") or url])
            found = glob.glob(os.path.join(CACHE, stem + ".mp4"))
            if not found:
                raise RuntimeError("영상 파일을 만들지 못했어요.")

        result = {
            "id": vid,
            "title": info.get("title"),
            "duration": info.get("duration"),
            "media": "/cache/" + os.path.basename(found[0]),
            "heatmap": info.get("heatmap") or [],
            "chapters": [{"start": c["start_time"], "end": c["end_time"], "title": c["title"]}
                         for c in info.get("chapters") or []],
            "captions": captions,
            "words": words,
            "captionError": bool(cap_err and not captions),
            "captionLang": cap_lang,
            "captionAuto": cap_auto,
        }
        with open(os.path.join(CACHE, stem + ".json"), "w", encoding="utf-8") as f:
            json.dump(result, f, ensure_ascii=False)
        job.update(stage="done", progress=1, message="완료", result=result)
    except Exception as err:
        msg = str(err)
        if isinstance(err, yt_dlp.utils.YoutubeDLError):
            msg = korean_error(re.sub(r"^ERROR:\s*(\[[^\]]+\]\s*)?(\S+:\s*)?", "", msg))
        print("job failed:", str(err)[:300])
        job.update(stage="error", message=msg[:300])


def finalize_video(src, dst):
    """브라우저 녹화본(MediaRecorder) → 어디서나 재생되는 mp4 (H.264 30fps + AAC, faststart).
    녹화본은 프레임 간격이 들쭉날쭉하고 타임스탬프가 겹치기도 해서 일정한 30fps 로 다시 인코딩한다."""
    cmd = ["ffmpeg", "-v", "error", "-y", "-i", src, "-map", "0:v:0", "-map", "0:a:0?",
           "-vf", "fps=30", "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p",
           "-profile:v", "high", "-c:a", "aac", "-b:a", "160k", "-ar", "48000", "-movflags", "+faststart", dst]
    r = subprocess.run(cmd, capture_output=True, text=True, timeout=900)
    if r.returncode != 0 or not os.path.getsize(dst):
        raise RuntimeError(r.stderr[-300:])


CAPTION = {"type": "object", "additionalProperties": False, "required": ["at", "dur", "text"],
           "properties": {"at": {"type": "number"}, "dur": {"type": "number"}, "text": {"type": "string"}}}
SHOT = {"type": "object", "additionalProperties": False, "required": ["scene", "act", "in", "out", "captions"],
        "properties": {"scene": {"type": "integer"}, "act": {"type": "string", "enum": ["기", "승", "전", "결"]},
                       "in": {"type": "number"}, "out": {"type": "number"},
                       "captions": {"type": "array", "items": CAPTION}}}
PLAN_SCHEMA = {"type": "object", "additionalProperties": False, "required": ["shorts"],
               "properties": {"shorts": {"type": "array", "items": {
                   "type": "object", "additionalProperties": False, "required": ["topic", "title", "logline", "shots"],
                   "properties": {"topic": {"type": "string"}, "title": {"type": "string"},
                                  "logline": {"type": "string"}, "shots": {"type": "array", "items": SHOT}}}}}}


def plan_story(prompt, images):
    """장면 목록·대사·장면 사진을 Claude 에게 보내 주제 → 기승전결 → 장면 → 자막 기획을 받는다."""
    import anthropic

    content = []
    for im in images[:80]:
        content.append({"type": "text", "text": f"Frame of scene #{int(im['scene'])}:"})
        content.append({"type": "image", "source": {"type": "base64", "media_type": "image/jpeg", "data": im["data"]}})
    content.append({"type": "text", "text": prompt})
    client = anthropic.Anthropic()
    with client.beta.messages.stream(
        model="claude-opus-5-5",
        max_tokens=32000,
        betas=["server-side-fallback-2026-07-01"],
        fallbacks="default",
        output_config={"effort": "high", "format": {"type": "json_schema", "schema": PLAN_SCHEMA}},
        messages=[{"role": "user", "content": content}],
    ) as stream:
        msg = stream.get_final_message()
    if msg.stop_reason == "refusal":
        raise RuntimeError("Claude 가 이 영상의 기획을 거절했어요.")
    if msg.stop_reason == "max_tokens":
        raise RuntimeError("기획이 너무 길어져서 끊겼어요. 개수를 줄여 다시 시도해 주세요.")
    return json.loads(next(b.text for b in msg.content if b.type == "text"))


def plan_error(err):
    import anthropic

    if isinstance(err, anthropic.AuthenticationError):
        return "Claude API 인증에 실패했어요. API 키를 확인해 주세요."
    if isinstance(err, anthropic.PermissionDeniedError):
        return "이 API 키로는 Claude Opus 5.5 를 쓸 수 없어요."
    if isinstance(err, anthropic.RateLimitError):
        return "Claude API 사용량 한도에 걸렸어요. 잠시 뒤 다시 시도해 주세요."
    if isinstance(err, anthropic.APIStatusError):
        return f"Claude API 오류 ({err.status_code}): {str(err.message)[:200]}"
    if isinstance(err, anthropic.APIConnectionError):
        return "Claude API 에 연결하지 못했어요. 인터넷 연결을 확인해 주세요."
    msg = str(err)
    if "api_key" in msg or "auth" in msg.lower() or "credential" in msg.lower():
        return "Claude API 로그인이 필요해요. 터미널에서 ant auth login 을 하거나 ANTHROPIC_API_KEY 를 설정한 뒤 서버를 다시 켜 주세요."
    return "AI 기획에 실패했어요: " + msg[:200]


class Handler(BaseHTTPRequestHandler):
    def send_json(self, obj, code=200):
        body = json.dumps(obj, ensure_ascii=False).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def send_file(self, path, ctype):
        size = os.path.getsize(path)
        self.send_response(200)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(size))
        self.end_headers()
        with open(path, "rb") as f:
            shutil.copyfileobj(f, self.wfile, 1 << 20)

    def do_GET(self):
        path = urlparse(self.path).path
        if path in ("/", "/shorts.html"):
            return self.send_file(os.path.join(ROOT, "shorts.html"), "text/html; charset=utf-8")
        if path == "/api/ping":
            return self.send_json({"ok": True})
        m = re.fullmatch(r"/api/job/([0-9a-f]{32})", path)
        if m:
            job = JOBS.get(m.group(1))
            return self.send_json(job) if job else self.send_json({"error": "not found"}, 404)
        m = re.fullmatch(r"/cache/([\w-]+\.mp4)", path)
        if m and os.path.isfile(os.path.join(CACHE, m.group(1))):
            return self.send_file(os.path.join(CACHE, m.group(1)), "video/mp4")
        self.send_json({"error": "not found"}, 404)

    def do_POST(self):
        path = urlparse(self.path).path
        if path == "/api/remux":
            return self.remux()
        if path not in ("/api/youtube", "/api/plan"):
            return self.send_json({"error": "not found"}, 404)
        size = int(self.headers.get("Content-Length", 0) or 0)
        if size > 64 << 20:
            return self.send_json({"error": "요청이 너무 커요."}, 413)
        try:
            body = json.loads(self.rfile.read(size) or b"{}")
        except ValueError:
            return self.send_json({"error": "잘못된 요청이에요."}, 400)
        if path == "/api/plan":
            try:
                return self.send_json(plan_story(str(body.get("prompt", "")), body.get("images") or []))
            except Exception as err:
                print("plan failed:", repr(err)[:300])
                return self.send_json({"error": plan_error(err)}, 502)
        url = str(body.get("url", "")).strip()
        if not YT_URL.match(url):
            return self.send_json({"error": "유튜브 영상 링크를 넣어 주세요."}, 400)
        height = 1080 if body.get("height") == 1080 else 720
        vp9 = body.get("vp9") is True
        job_id = uuid.uuid4().hex
        JOBS[job_id] = {"stage": "queued", "progress": 0, "message": "대기 중..."}
        threading.Thread(target=run_job, args=(JOBS[job_id], url, height, vp9), daemon=True).start()
        self.send_json({"job": job_id})

    def remux(self):
        size = int(self.headers.get("Content-Length", 0) or 0)
        if not shutil.which("ffmpeg") or not 0 < size < 1 << 30:
            return self.send_json({"error": "변환할 수 없어요."}, 400)
        with tempfile.TemporaryDirectory(dir=CACHE) as tmp:
            src, dst = os.path.join(tmp, "in"), os.path.join(tmp, "out.mp4")
            with open(src, "wb") as f:
                left = size
                while left:
                    chunk = self.rfile.read(min(left, 1 << 20))
                    if not chunk:
                        break
                    f.write(chunk)
                    left -= len(chunk)
            try:
                finalize_video(src, dst)
            except Exception as err:
                print("remux failed:", err)
                return self.send_json({"error": "변환에 실패했어요."}, 500)
            self.send_file(dst, "video/mp4")

    def log_message(self, fmt, *args):
        if "/api/job/" not in self.path:
            super().log_message(fmt, *args)


def clean_cache():
    os.makedirs(CACHE, exist_ok=True)
    for f in glob.glob(os.path.join(CACHE, "*")):
        if time.time() - os.path.getmtime(f) > CACHE_TTL:
            os.remove(f)


if __name__ == "__main__":
    ap = argparse.ArgumentParser()
    ap.add_argument("--host", default="127.0.0.1")
    ap.add_argument("--port", type=int, default=8000)
    a = ap.parse_args()
    if not shutil.which("ffmpeg"):
        print("경고: ffmpeg 가 없어요. 영상과 소리를 합치려면 설치해 주세요.")
    clean_cache()
    print(f"숏츠 메이커: http://{a.host}:{a.port}")
    ThreadingHTTPServer((a.host, a.port), Handler).serve_forever()
