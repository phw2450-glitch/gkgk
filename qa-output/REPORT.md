# QA report: YouTube link → Shorts

Setup:
- Real Google Chrome 158 stable, driven by Playwright.
- `python server.py --port 8000`, yt-dlp 2026.11.23 with a node JS runtime, ffmpeg.
- Every test went through the UI: fill `#ytUrl`, click `#ytGo`, then `#btnExportOne` or `#btnExportAll`. Result blobs were taken from `results`.

## Videos used

| Video | Result |
|---|---|
| `dQw4w9WgXcQ` (Rick Astley, 3:33, has heatmap) | **Tested end to end.** |
| `3opFbsYdQho` ("내무반에 꼭 있는 이상한 놈" type Korean talk video, 16:26, heatmap with 100 points, Korean auto captions) | **Could not be tested.** About 10 attempts over roughly 3 hours all failed. YouTube answered this datacenter IP with "Sign in to confirm you're not a bot", HTTP 429 or HTTP 403 before any clip could be made. The app showed the matching Korean toast every time. Metadata was fetched once, so the format choice and caption parsing were checked offline. |
| Local-file stand-in for Korean subtitles | The Rick video file was uploaded through the app's upload box, with a Korean title and 6 typed Korean subtitle lines. This checks Korean **rendering and wrapping** only. It does **not** check Korean caption timing against real speech. |

## Clip lists

**Rick, final build, 1080×1920, export-all.**
- The editor opened after 49.5 s; export-all took 156.6 s.
- YouTube blocked captions on this run, so the app showed the Korean "자막 없이 만들었어요" notice.

| # | Range (s) | Label |
|---|---|---|
| 1 | 33.3–63.3 | 많이 본 구간 #1 (title "QA 1080 테스트") |
| 2 | 76.0–106.0 | 많이 본 구간 #2 |
| 3 | 106.0–136.0 | 많이 본 구간 #3 |
| 4 | 162.0–192.0 | 많이 본 구간 #4 |

- The clip count was set to 5. Only 4 non-overlapping 30 s windows remain once the intro is skipped.
- The top heatmap points are the intro, 0–9 s (value 1.0 down to 0.28). That is replay-from-start noise, so it is now skipped.
- The next real peak is 41–45 s (0.26–0.27), which clip 1 covers.

**Rick, earlier 720 run (before the constant-frame-rate fix).** Clip 1 had 25 subtitles from the manual English captions.

## Results per criterion

| Criterion | Result | Numbers / evidence |
|---|---|---|
| MP4, H.264, with an audio track | **PASS** | Every final file is H.264 High plus AAC-LC 48 kHz stereo in MP4 with faststart. |
| 720×1280 | **PASS** | `rick_720_clip1_with_subs_earlybuild.mp4`: H.264 + AAC, 30.000 s. It was made before the CFR fix: variable frame rate, one dts warning. |
| 1080×1920 (`#segRes data-v=1080`) | **PASS** | 4 of 4 Rick clips, plus the Korean-subtitle clip, are 1080×1920 at 30/1 fps. |
| Duration within 0.5 s | **PASS** | Rick: 30.000 / 30.033 / 30.000 / 30.000 s. Korean-subtitle clip: 29.999 s. |
| No black or frozen stretches | **PASS** | ffmpeg `blackdetect` (d=0.5) and `freezedetect` (d=1.5) found nothing in any clip. |
| Audio not silent | **PASS** | Mean −14.9 to −16.7 dB, max −0.6 to −1.2 dB. `silencedetect` (−45 dB, 1.5 s) found nothing. |
| Audio in sync | **PASS** | Cross-correlated against the source segment in 5 windows per clip. Lag is a constant 49–51 ms (correlation 0.89–0.99) with no drift, well under what anyone could notice. |
| ffmpeg decodes without errors | **PASS** (final build) | `ffmpeg -v error -f null` printed nothing for any final clip. The early-build 720 file had one dts warning, which the finalize step fixed. |
| Vertical, ≤ 60 s | **PASS** | 9:16, 30 s. |
| Frames: blurred background, centred video, progress bar | **PASS** | `rick/frame1080_clip1_*.png` and `korean_subs_local/frame_*.png` |
| Title | **PASS** | Clip 1 shows it. Titles are set per clip, and only clip 1 was given one. |
| English subtitles readable and in time | **PASS** (720 run) | `rick/frame720_subs_*.png`. The frame at 3.0 s shows "♪ I just wanna", which falls inside its 1.86–3.43 s cue. |
| Korean subtitles readable and correctly wrapped | **PASS (rendering only)** | `korean_subs_local/frame_50.png`: a long line breaks between words over 2 lines, with no clipping and no lone syllables. The title wraps the same way. |
| Korean captions from a real Korean video, in sync with speech | **NOT VERIFIED** | YouTube blocked every download of `3opFbsYdQho` from this server. |
| Clips on heatmap peaks, not the first seconds | **PASS** | Rick clips start at 33 s or later and avoid the intro spike (see above). |
| No console errors | **PASS** | The Rick export-all run and the Korean-subtitle run logged 0 console errors or warnings. The favicon 404 was fixed. |
| Progress messages | **PASS** | 유튜브에 요청하는 중 → 영상 정보 읽는 중 → 자막 가져오는 중 → 영상 메타데이터 읽는 중 → 오디오 디코딩 중 → 화면 변화 분석 n/m → 완료! |
| Korean toast for an invalid URL | **PASS** | "hello world" or empty input: "유튜브 영상 링크를 붙여 넣어 주세요…". A naver.com link or a bare `https://youtu.be/`: "유튜브 영상 링크를 넣어 주세요." See `errors/*.png`. |
| Korean toast for a private or unavailable video | **PARTIAL** | Seen live in the UI: the bot check gives "유튜브가 잠시 요청을 막았어요…" and a 403 gives "유튜브가 영상 받기를 막았어요…". A private or deleted video could not be fetched from this IP, so the private, removed, age, members-only and region messages were only checked as unit tests of `korean_error()` against yt-dlp's real error text. |

## Bugs fixed

| File | Bug | Cause |
|---|---|---|
| `shorts.html` + `server.py` | Analysis hung for about 10 minutes on YouTube videos. | Chrome never finishes a paused seek into some GOPs of YouTube's H.264 DASH stream. The fix prefers VP9 when the browser can play it, and gives up on scene-detection seeks after a timeout. |
| `server.py` (+ `/api/remux`) | Exported MP4s had VP9 or H.264 video with Opus audio at a variable frame rate, and remuxing gave non-monotonic dts errors. | MediaRecorder output is now re-encoded on the server to H.264 at a constant 30 fps with AAC and faststart. |
| `server.py` | Captions often came back empty (HTTP 429). | Caption requests went out without yt-dlp's browser impersonation and were never retried. They now use curl_cffi impersonation and retry with backoff. |
| `shorts.html` | Subtitles started mid-sentence or ran over the speech. | Whole auto-caption cues were used as subtitles. Subtitles now use word timings, and a cue that crosses the clip edge must overlap it enough to be kept. |
| `shorts.html` | A clip started at 0–3 s. | The heatmap's replay-from-start spike was scored as the best part. The intro is now skipped. |
| `server.py` | The Korean video downloaded as an empty file. | The format selector picked an HLS (m3u8) format. It is now limited to https non-m3u8 streams. |
| `server.py` | A random HTTP 403 on the video download failed the job. | The download is retried once with fresh info, with a Korean message if it still fails. |
| `server.py` | Raw English yt-dlp errors were shown to the user. | Added `korean_error()`, which maps private, age, members-only, region, removed, bot-check, 429 and 403 errors to Korean. |
| `shorts.html` | A non-URL input showed Chrome's English validation bubble. | Added `novalidate` and a Korean toast. |
| `shorts.html` | A favicon 404 appeared in the console. | Added a data-URI icon. |
| `requirements.txt` | Impersonation was unavailable. | Added `yt-dlp[default,curl-cffi]`. |

## Files here

| Path | Contents |
|---|---|
| `rick/rick_1080_clip1_titled.mp4`, `rick_1080_clip2.mp4` | Full-quality clips from export-all at 1080. |
| `rick/rick_1080_clip3_*`, `rick_1080_clip4_*` | Downscaled to 540 px wide to stay under 80 MB. |
| `rick/rick_720_clip1_with_subs_earlybuild.mp4` and `rick/frame720_subs_*.png` | 720 export with subtitles. |
| `rick/frame1080_clip1_{10,50,90}.png` | Frames at 10/50/90%. |
| `rick/editor_screenshot.png` | The editor with the clip list. |
| `korean_subs_local/kr_subs_1080.mp4` and `frame_{10,50,90}.png` | Korean title and subtitle rendering. |
| `errors/*.png` | Invalid-URL toasts. |

## Honest bottom line

- A pasted YouTube link produces vertical 1080×1920 H.264/AAC MP4s you can post, on heatmap peaks, with clean audio and video. Proven on one real video.
- The Korean-video run could not be done from this server because YouTube blocks its IP. On a home connection this block is unlikely, but that is untested.
- When the block does happen, users see a clear Korean message.
- Korean text renders and wraps correctly.
- How auto-caption timing works on Korean speech is still unverified.
