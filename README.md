# 숏츠 메이커

유튜브 링크나 영상 파일을 넣으면 볼만한 구간을 자동으로 골라 9:16 숏츠로 만들어 줍니다.

- 하이라이트 추천: 유튜브 "많이 다시 본 구간" + 소리 크기 + 장면 전환
- 유튜브 자막을 각 클립에 자동으로 넣음 (구간을 옮기면 자막도 따라감)
- 블러 배경 / 꽉 채우기 / 검은 여백, 제목, 자막, 진행 바
- 선택한 클립을 소리 포함 MP4로 한 번에 생성 (Chrome·Edge 권장)

## 실행

Python 3.9+ 와 [ffmpeg](https://ffmpeg.org/download.html) 가 필요합니다. 유튜브 영상을 받으려면 yt-dlp 가 쓰는 JS 런타임으로 [Deno](https://deno.com) 또는 Node.js 도 설치되어 있어야 합니다.

```bash
pip install -r requirements.txt
python server.py
```

브라우저에서 http://localhost:8000 을 엽니다.

- 받은 영상은 `cache/` 에 하루 동안 보관됩니다.
- 유튜브가 영상 받기를 막으면 `pip install -U "yt-dlp[default]"` 로 최신 버전을 설치하세요.
- 본인 영상이나 사용 허락을 받은 영상에만 사용하세요.

`shorts.html` 만 브라우저로 열어도 파일 업로드 방식은 그대로 쓸 수 있습니다 (유튜브 링크는 서버가 있어야 동작).
