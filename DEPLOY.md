# 배포 가이드

## 1. Gemini API 키 발급

1. [Google AI Studio](https://aistudio.google.com)에서 API 키 발급
2. 무료 등급 사용 (Flash 모델)

## 2. Cloudflare Workers 배포 (추천)

### 설치
```bash
npm install -g wrangler
```

### 로그인
```bash
wrangler login
```

### 환경변수 설정
```bash
wrangler secret put GEMINI_API_KEY
# 프롬프트에서 발급받은 API 키를 붙여넣기
```

### 배포
```bash
wrangler deploy grader-worker.js --name math-grader
```

배포 완료 후 URL을 받습니다. 예: `https://math-grader.yourname.workers.dev`

### app.js에서 엔드포인트 수정
```javascript
// app.js의 GRADER_API_URL을 배포된 URL로 변경
const GRADER_API_URL = 'https://math-grader.yourname.workers.dev/grade';
```

## 3. 프런트엔드 배포 (GitHub Pages)

### 저장소 설정
```bash
git init
git add .
git commit -m "Initial commit"
git branch -M main
git remote add origin https://github.com/yourusername/math-grader.git
git push -u origin main
```

### GitHub Pages 활성화
1. Repository Settings → Pages
2. Source: Deploy from a branch
3. Branch: main, folder: / (root)
4. Save

## 4. 로컬 테스트 (개발 중)

### Cloudflare Workers 로컬 환경
```bash
wrangler dev grader-worker.js
# 별도 터미널에서 app.js의 GRADER_API_URL을 http://localhost:8787/grade로 변경
```

### 프런트엔드 로컬 서버
```bash
# Python 3
python -m http.server 8000

# 또는 Node.js
npx http-server
```

브라우저에서 `http://localhost:8000` 접속

## 5. 학생 배포 URL 공유

최종 URL (GitHub Pages): `https://yourusername.github.io/math-grader/`

QR 코드로 생성해서 선생님이 배포하면, 학생들이 스캔해서 접속 가능.

## 문제 해결

### "손글씨를 읽지 못했습니다" 에러
- 사진이 너무 어둡거나 흐릿한 경우
- 손글씨가 작거나 기울어진 경우
- Gemini API 할당량 초과 (무료 등급 제한)

### 채점이 틀린 경우
- `grader-worker.js`의 `getExpectedAnswer()` 함수에서 키워드 추가/수정
- CLAUDE.md의 정답표와 일치하는지 확인

### CORS 에러
- Cloudflare Workers는 CORS 헤더 자동 처리
- 프론트엔드 도메인을 Cloudflare에 등록했는지 확인

## 무료 등급 제한

- Gemini 2.0 Flash: 일일 1,500 요청
- 약 40명의 학생이 하루 전에 최대 37회씩 제출 가능 (2라운드 포함)

이상이 필요하면 유료 전환 필요.
