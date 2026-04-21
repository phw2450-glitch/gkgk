# 미국 주식 단타 차트 패턴 분석기

토스증권 차트 스크린샷을 업로드하면 Gemini 비전 + 규칙 엔진으로
- 방향 우세
- 행동 권고
- 매수존 / 손절 무효화
- 지지 / 저항
- 차트 오버레이
- 유사한 과거 reference case
를 보여주는 Cloudflare Workers 기반 모바일 우선 웹앱입니다.

## 구성
- `src/worker.ts`: API와 정적 자산을 함께 제공하는 Worker
- `public/`: 업로드, 결과 확인, reference case 관리용 웹 UI
- `src/lib/analysis/`: 이미지 분류, 비전 분석, 규칙 엔진, 유사도 계산
- `migrations/`: D1 스키마 마이그레이션

## 필요한 것
- Node.js 20+
- Gemini API key
- Cloudflare R2 버킷
- Cloudflare D1 데이터베이스

## 빠른 시작
### 1) 설치
```bash
npm install
```

### 2) 환경변수 입력
- `.dev.vars` 파일이 이미 만들어져 있습니다.
- `GEMINI_API_KEY=replace-me` 부분만 네 키로 바꾸세요.
- 기본 모델은 무료 티어 여유가 큰 `gemini-2.0-flash-lite`로 맞춰져 있습니다.
- 로컬 개발 기준으로는 추가 R2 액세스 키가 필요 없습니다.
- `UPLOAD_BUCKET_NAME`은 바인딩 이름과 맞는 버킷명으로 유지하면 됩니다.

### 3) Wrangler 설정 확인
- `wrangler.jsonc`의 `database_id`를 실제 D1 ID로 변경
- R2 버킷 이름이 다르면 같이 변경

### 4) D1 마이그레이션 적용
로컬 개발 DB:
```bash
npx wrangler d1 migrations apply DB --local
```

원격 D1:
```bash
npx wrangler d1 migrations apply DB --remote
```

### 5) 실행
```bash
npm run dev
```

Wrangler가 보여주는 로컬 주소로 접속하면 됩니다.

## 사용 흐름
1. 토스증권 1분봉 / 10분봉 스크린샷 업로드
2. 미국 주식 티커, 현재가, 유통주식수, 거래량 입력
3. `분석 시작` 실행
4. 차트 위 오버레이, 방향 우세, 행동 권고, 유사사례 확인
5. 10~30분 뒤 사후 결과 기록 저장

## 참고
- Gemini 키가 없으면 fallback 분석으로는 동작하지만 정확도가 크게 낮아집니다.
- `GEMINI_EMBEDDING_MODEL`은 선택 사항입니다.
- 임베딩을 비워두면 유사사례 검색은 내부 feature vector 기반으로 계속 동작합니다.
- 로컬 `wrangler dev`에서는 업로드가 Worker를 거쳐 R2 바인딩에 저장되므로 별도 S3 스타일 R2 키를 넣지 않아도 됩니다.
