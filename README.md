# 🧬 멘델 유전 예측 게임 (S1)

교사가 방을 열고 학생들이 크롬북으로 접속해 콩 색을 예측하며 멘델의 분리의 법칙(3:1)을 체감하는 실시간 수업용 웹앱.

## 개발

```bash
npm install
cp .env.example .env   # 아래 Firebase 값 채우기
npm run dev
npm test               # genetics 순수 로직 테스트
```

## Firebase 셋업 (최초 1회, 직접)

1. https://console.firebase.google.com 에서 프로젝트 생성.
2. **Realtime Database** 생성(테스트 모드로 시작 가능, 규칙은 배포 시 덮어씀).
3. 프로젝트 설정 → 웹 앱 추가 → 설정값을 `.env`에 붙여넣기(`VITE_FIREBASE_*`).
4. `.firebaserc`의 `default`를 프로젝트 ID로 교체.

## 배포 (Firebase Hosting)

```bash
npm install -g firebase-tools   # 최초 1회
firebase login
npm run build
firebase deploy                 # hosting + database 규칙 함께 배포
```

## ScienceLab 허브 연동

배포 URL을 얻은 뒤, `sciencelab/index.html`의 `SIMS` 배열에 이 게임으로 **링크되는 카드**를 추가하는 PR을 올린다(파일 임베드 아님).

## 학교망 사전 점검 (배포 전)

- [ ] 학교 방화벽이 Firebase 도메인(`*.firebaseio.com`, `*.firebaseapp.com`, `*.googleapis.com`) 접속을 허용하는가
- [ ] 30~40명 동시 접속 시 교실 와이파이가 견디는가(트래픽 자체는 가벼움)
- [ ] 크롬북 브라우저에서 배포 URL이 정상 로드되는가

## 알려진 한계

- 점수·tally는 학생 클라이언트가 계산해 쓴다(서버 검증 없음). 익명·일회성 수업용이라 신뢰 기반으로 둔다.
- RTDB 규칙은 인증 없이 `/rooms` 읽기/쓰기를 허용한다(수업용).

## 범위

이번 버전은 **S1(1형질 2대, Yy×Yy)**. S2(3대)·2형질(S3~S5)은 이후 확장.
