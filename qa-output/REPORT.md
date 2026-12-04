# QA report (interim, Korean-video test still pending)

The full report will replace this file. So far:
- dQw4w9WgXcQ: export-all at 1080x1920 produced 4 clips, all H.264 High 1080x1920 at 30 fps with AAC, 30.0 s each.
  None had ffmpeg decode errors, black or frozen stretches, or silence. Audio lags the source by a constant 49-51 ms, with no drift.
- Korean video 3opFbsYdQho: not done yet. YouTube keeps answering this test server's IP with a bot check, 429 or 403, so retries are running.
