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
import threading
import time
import uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse

import yt_dlp

ROOT = os.path.dirname(os.path.abspath(__file__))
CACHE = os.path.join(ROOT, "cache")
MAX_DURATION = 3 * 60 * 60
CACHE_TTL = 24 * 60 * 60
YT_URL = re.compile(r"^https?://((www|m|music)\.)?(youtube\.com/(watch\?|shorts/|live/|embed/)|youtu\.be/)\S+$")
JOBS = {}


def base_opts():
    # yt-dlp needs a JS runtime for YouTube; deno is its default, node also works
    rt = {name: {} for name in ("deno", "node") if shutil.which(name)}
    return {"quiet": True, "no_warnings": True, "noplaylist": True, "js_runtimes": rt}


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


def parse_json3(raw):
    rows = []
    for e in json.loads(raw).get("events", []):
        text = "".join(s.get("utf8", "") for s in e.get("segs") or []).replace("\n", " ").strip()
        if not text:
            continue
        st = e.get("tStartMs", 0) / 1000
        rows.append([st, st + e.get("dDurationMs", 0) / 1000, re.sub(r"\s+", " ", text)])
    rows.sort(key=lambda r: r[0])
    for a, b in zip(rows, rows[1:]):  # auto captions overlap while rolling
        if b[0] > a[0]:
            a[1] = min(a[1], b[0])
    return [{"start": round(a, 2), "end": round(b, 2), "text": t} for a, b, t in rows if b > a]


def fetch_captions(ydl, info):
    orig = (info.get("language") or "").split("-")[0]
    prefs = [orig, "ko", "en"]
    for kind in ("subtitles", "automatic_captions"):
        tracks = info.get(kind) or {}
        key = pick_track(tracks, prefs)
        if key:
            url = next(f["url"] for f in tracks[key] if f.get("ext") == "json3")
            try:
                caps = parse_json3(ydl.urlopen(url).read())
            except Exception as err:  # captions are optional
                print("captions failed:", err)
                continue
            if caps:
                return caps, key, kind == "automatic_captions"
    return [], None, False


def run_job(job, url, height):
    try:
        job.update(stage="info", message="영상 정보 읽는 중...")
        with yt_dlp.YoutubeDL(base_opts()) as ydl:
            info = ydl.extract_info(url, download=False)
            if info.get("is_live"):
                raise RuntimeError("라이브 방송은 지원하지 않아요.")
            if (info.get("duration") or 0) > MAX_DURATION:
                raise RuntimeError("3시간보다 긴 영상은 지원하지 않아요.")
            job.update(stage="captions", message="자막 가져오는 중...", title=info.get("title"))
            captions, cap_lang, cap_auto = fetch_captions(ydl, info)

        vid = info["id"]
        stem = f"{vid}_{height}"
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

            fmt = (f"bv*[height<={height}][vcodec^=avc1]+ba[ext=m4a]/"
                   f"bv*[height<={height}][ext=mp4]+ba[ext=m4a]/"
                   f"b[height<={height}][ext=mp4]/bv*[height<={height}]+ba/b")
            opts = {**base_opts(), "format": fmt, "merge_output_format": "mp4",
                    "outtmpl": os.path.join(CACHE, stem + ".%(ext)s"), "progress_hooks": [hook]}
            with yt_dlp.YoutubeDL(opts) as ydl:
                ydl.download([info.get("webpage_url") or url])
            found = glob.glob(os.path.join(CACHE, stem + ".mp4"))
            if not found:
                raise RuntimeError("영상 파일을 만들지 못했어요.")

        job.update(stage="done", progress=1, message="완료", result={
            "id": vid,
            "title": info.get("title"),
            "duration": info.get("duration"),
            "media": "/cache/" + os.path.basename(found[0]),
            "heatmap": info.get("heatmap") or [],
            "chapters": [{"start": c["start_time"], "end": c["end_time"], "title": c["title"]}
                         for c in info.get("chapters") or []],
            "captions": captions,
            "captionLang": cap_lang,
            "captionAuto": cap_auto,
        })
    except Exception as err:
        msg = str(err)
        if isinstance(err, yt_dlp.utils.DownloadError):
            msg = re.sub(r"^ERROR:\s*(\[[^\]]+\]\s*)?(\S+:\s*)?", "", msg)
        job.update(stage="error", message=msg[:300])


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
        if urlparse(self.path).path != "/api/youtube":
            return self.send_json({"error": "not found"}, 404)
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0)) or 0) or b"{}")
        except ValueError:
            return self.send_json({"error": "잘못된 요청이에요."}, 400)
        url = str(body.get("url", "")).strip()
        if not YT_URL.match(url):
            return self.send_json({"error": "유튜브 영상 링크를 넣어 주세요."}, 400)
        height = 1080 if body.get("height") == 1080 else 720
        job_id = uuid.uuid4().hex
        JOBS[job_id] = {"stage": "queued", "progress": 0, "message": "대기 중..."}
        threading.Thread(target=run_job, args=(JOBS[job_id], url, height), daemon=True).start()
        self.send_json({"job": job_id})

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
