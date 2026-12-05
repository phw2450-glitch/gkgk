# 숏츠 메이커

유튜브 링크나 영상 파일을 넣으면 AI가 숏츠를 기획하고 편집해 9:16 영상으로 만들어 줍니다.

- **AI 스토리**: 롱폼의 대사·장면 사진·많이 본 구간을 보고 주제를 정하고, 기승전결을 짠 뒤, 흐름에 맞는 장면을 영상 곳곳에서 골라 이어 붙이고, 장면마다 자막을 씁니다 (Claude Opus 5.5)
- **하이라이트**: 유튜브 "많이 다시 본 구간" + 소리 크기 + 장면 전환 점수로 연속 구간을 잘라 냄
- 블러 배경 / 꽉 채우기 / 검은 여백, 제목, 자막, 진행 바
- 선택한 숏츠를 소리 포함 MP4로 한 번에 생성 (Chrome·Edge 권장)

## 실행

Python 3.9+ 와 [ffmpeg](https://ffmpeg.org/download.html) 가 필요합니다. 유튜브 영상을 받으려면 yt-dlp 가 쓰는 JS 런타임으로 [Deno](https://deno.com) 또는 Node.js 도 설치되어 있어야 합니다.

AI 스토리 기획은 Claude API 를 씁니다. 서버를 켜기 전에 `ant auth login` 으로 로그인하거나 `ANTHROPIC_API_KEY` 를 설정하세요 (사용한 만큼 API 요금이 나옵니다). 로그인이 없으면 하이라이트 방식으로 만들어집니다.

```bash
pip install -r requirements.txt
ant auth login        # 또는 export ANTHROPIC_API_KEY=...
python server.py
```

브라우저에서 http://localhost:8000 을 엽니다.

- 받은 영상은 `cache/` 에 하루 동안 보관됩니다.
- 유튜브가 영상 받기를 막으면 `pip install -U "yt-dlp[default]"` 로 최신 버전을 설치하세요.
- 본인 영상이나 사용 허락을 받은 영상에만 사용하세요.

`shorts.html` 만 브라우저로 열어도 파일 업로드 방식은 그대로 쓸 수 있습니다 (유튜브 링크는 서버가 있어야 동작).
