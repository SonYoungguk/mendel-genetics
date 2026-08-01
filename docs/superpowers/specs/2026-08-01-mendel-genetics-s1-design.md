# 멘델 유전 예측 게임 (S1) — 설계 문서

- 작성일: 2026-08-01
- 상태: 승인됨 (브레인스토밍 완료)
- 범위: **S1 완전판** (1형질 2대, 교실용 실시간 멀티플레이 전체 루프)
- 원본 기획서: 중학교 3학년 과학 "유전" 단원 멘델 유전 예측 게임 명세

---

## 1. 목적과 교육 목표

교사가 방을 열고 코드를 띄우면, 학생들이 크롬북으로 접속해 **"콩(자손)을 까기 전에 색을 예측 → 확인 → √배당 점수 획득"**을 제한 시간 동안 반복하는 실시간 경쟁 게임. 개인 실측은 표본이 적어 이론값(3:1)에서 벗어나지만, 학급 전체로 합치면 3:1에 수렴한다(큰수의 법칙 → 분리의 법칙).

이번 범위(S1)의 목표:

- **분리의 법칙**: Yy × Yy 교배에서 표현형 노랑:초록 = 3:1, 유전자형 YY:Yy:yy = 1:2:1
- **큰수의 법칙 체감**: 개인 표본(적음)은 흔들리지만 학급 전체(많음)로 합치면 이론값에 수렴
- **확률 이해가 이득이 되는 점수 설계**: 자주 나오는 형질을 잘 예측하는 것이 기댓값상 유리

S2(3대)·2형질 모드(S3~S5)는 **이번 범위 밖**이며, 이후 별도 스펙으로 확장한다.

## 2. 설계 철학

이 앱은 게임 형태지만 멘델의 실험을 그대로 재현한 것이다. 학생은 어느 콩을 깔지 고르지 않는다. 콩은 이미 이론 확률대로 무작위 생성되어 있고, 학생은 무작위로 제시된 콩을 **까기 전에 예측**할 뿐이다.

- 학생에게 "어떤 콩을 깔지" 선택권을 주지 않는다 (무작위 제시)
- 점수는 개별 판을 "이기는" 것이 아니라 예측 정확도의 누적
- 반복이 많을수록 요행이 사라지고 성실한 반복 + 확률 이해가 드러난다

---

## 3. 확정된 결정 사항

| 항목 | 결정 | 비고 |
|---|---|---|
| 백엔드 | **Firebase Realtime Database** | 서버 코드 없음, 클라이언트 SDK만 |
| 첫 범위 | **S1 완전판** | 1형질 2대, 교실 사용 가능한 전체 루프 |
| 제한 시간 | 기본 **90초**, 교사가 60/90/120 선택 | 방 생성 시 지정 |
| 속도 보너스 | **없음** | 순수 √배당 (§5.3 미채택) |
| 학생 식별 | **번호제 / 닉네임 둘 다** | 교사가 방 생성 시 모드 선택 |
| 유전자형 그래프 | **접어두기** (펼치기 버튼) | 통계창 기본은 표현형 3:1만 |
| 프로젝트 형태 | **신규 React+Vite+TS 독립 저장소** | `mendel-genetics/` |
| 배포 | **Firebase Hosting** | RTDB와 동일 프로젝트 |
| 허브 연동 | ScienceLab `index.html`에 **배포 URL 링크 카드** 추가 | 별도 PR |

---

## 4. 아키텍처 개요

`/Users/son-young-guk/Claude Code/mendel-genetics/` — 새 git 저장소. React + Vite + TypeScript. 게임 로직을 UI와 독립적으로 떼어내 순수 함수로 테스트한다.

```
mendel-genetics/
  .env.example            # VITE_FIREBASE_* 자리표시자
  firebase.rules.json     # RTDB 보안 규칙 예시
  src/
    genetics.ts           # 순수 로직: drawGenotype() · phenotypeOf() · payoutFor()  ← 유닛테스트 대상
    genetics.test.ts       # Vitest
    firebase.ts           # 초기화 + 타입드 헬퍼: createRoom · joinRoom · subscribeRoom · recordDraw · startGame · endGame
    types.ts              # Room · Player · Genotype · Phenotype · Prediction 타입
    hooks/
      useRoom.ts          # 방(meta + players) 실시간 구독
      useCountdown.ts     # endsAt 기반 카운트다운 (serverTimeOffset 보정)
    App.tsx               # 역할 선택 + 화면 상태 머신 (라우터 없이 경량)
    teacher/
      CreateRoom.tsx · Lobby.tsx · Leaderboard.tsx · Podium.tsx · ClassStats.tsx
    student/
      JoinRoom.tsx · EnterName.tsx · StudentLobby.tsx · GameLoop.tsx · StageResult.tsx
    shared/
      BeanCard.tsx · TimerBar.tsx
  docs/superpowers/specs/2026-08-01-mendel-genetics-s1-design.md
```

**모듈 경계**

- `genetics.ts`: 순수 함수. 입력만 받아 콩(유전자형)·표현형·배당을 계산. Firebase·React를 모른다. 단독 테스트 가능.
- `firebase.ts`: Firebase 접근을 한 곳으로 격리. 나머지 코드는 이 헬퍼만 호출하고 SDK를 직접 만지지 않는다.
- `hooks/`: Firebase 구독을 React 상태로 변환. 컴포넌트는 데이터만 받는다.
- `teacher/`·`student/`·`shared/`: 표현(UI)만 담당. 화면 하나 = 컴포넌트 하나.

라우터는 도입하지 않는다. `App.tsx`가 (역할, 방 상태)에 따라 어떤 화면을 그릴지 결정하는 경량 상태 머신을 가진다. 새로고침 복원을 위해 방 코드·역할·playerId는 `localStorage`에 저장한다.

---

## 5. 데이터 모델 (Firebase RTDB)

```
rooms/{code}/
  meta:
    status         : "waiting" | "playing" | "ended"
    timeLimitSec   : number          # 60 | 90 | 120
    nameMode       : "number" | "nickname"
    startedAt      : number | null   # 서버 시각(ms)
    endsAt         : number | null   # 절대 종료 시각(ms) = startedAt + timeLimitSec*1000
  players/{playerId}:
    name           : string
    score          : number
    connected      : boolean
    tally          : { YY: number, Yy: number, yy: number }   # 숨은 유전자형 카운트
    predictions    : { total: number, correct: number }
```

**tally를 유전자형(YY/Yy/yy)으로 저장하는 이유**: 여기서 표현형(노랑 = YY+Yy, 초록 = yy → 3:1)과 유전자형(1:2:1)을 **둘 다** 유도할 수 있어, 통계창의 두 그래프를 한 세트 데이터로 그린다. 학생은 유전자형을 화면에서 절대 보지 못한다(내부 카운트 전용).

- `code`: 4자리 숫자 문자열. 방 생성 시 중복이 아닌 값이 나올 때까지 재시도.
- 학급 합산: 교사 화면이 `players`를 구독해 모든 tally를 합산한다. 서버 집계 노드는 두지 않는다(교사가 클라이언트에서 합산).

---

## 6. 게임 로직 (`genetics.ts`, 순수 함수)

### 6.1 콩 생성 (S1, Yy × Yy)

부모 각각에서 대립유전자를 Y/y로 1/2 확률로 뽑아 조합:

- 유전자형: YY(1/4) · Yy(2/4) · yy(1/4)
- 표현형: 노랑(3/4, YY 또는 Yy) · 초록(1/4, yy)

```
type Genotype = "YY" | "Yy" | "yy"
type Phenotype = "yellow" | "green"

drawGenotype(): Genotype        // 두 번의 공정한 동전 → 정렬해 YY/Yy/yy
phenotypeOf(g: Genotype): Phenotype   // yy → green, 그 외 → yellow
```

`hiddenGenotype`은 학생에게 숨기고, 학생은 표현형(노랑/초록)만 예측한다.

### 6.2 채점

```
payoutFor(prediction: Phenotype): number
```

맞으면 `round(100 / √p)`, 틀리면 0. 페널티 없음. 속도 보너스 없음.

| 예측 | 확률 p | 배당 = round(100/√p) |
|---|---|---|
| 노랑 (우성) | 3/4 | **115** |
| 초록 (열성) | 1/4 | **200** |

기댓값: 노랑 0.75×115 = 86, 초록 0.25×200 = 50 → 흔한 형질 예측이 유리(확률 이해가 이득).

### 6.3 반올림

화면에 표시되는 모든 점수·비율은 정수 또는 소수 1자리로 반올림한다. 부동소수점 잔여값을 노출하지 않는다.

---

## 7. 실시간 동기화 & 안정성

### 7.1 매 판 기록 (`recordDraw`)

학생이 콩을 확인하면 **자기 player 노드에만** `update()` + `increment()`:

- `tally/{YY|Yy|yy}` += 1 (뽑힌 유전자형)
- `predictions/total` += 1, 맞았으면 `predictions/correct` += 1
- 맞았으면 `score` += 배당

각 학생은 **자기 노드만** 쓰므로 쓰기 충돌이 없다. `increment()`를 쓰는 이유는 오프라인 복원(아래) 때문이다.

### 7.2 오프라인 복원 (§8.3 대응)

Firebase SDK의 오프라인 큐가 연결 끊김 동안의 `increment` 연산을 쌓았다가 재연결 시 자동 병합한다 → 별도 in-memory 큐를 직접 구현하지 않는다. `onDisconnect()`로 `connected=false`를 예약하고, 재연결 시 `connected=true`.

### 7.3 타이머 동기화

`meta.endsAt`(절대 시각, ms) 하나로 교사·모든 학생이 동일 시점까지 카운트다운한다. 클라이언트 시계 오차는 `.info/serverTimeOffset`으로 보정한다. 남은 시간 = `endsAt - (Date.now() + serverTimeOffset)`.

### 7.4 방 수명 주기

`waiting`(대기실) → `playing`(교사 시작) → `ended`(시간 종료 또는 교사 종료). 시작 시 교사가 `startedAt`(서버 시각)·`endsAt`를 쓴다. 학생 클라이언트는 `endsAt` 경과를 감지하면 스스로 게임 루프를 멈춘다(교사가 status를 ended로 바꾸지 않아도 안전).

---

## 8. 화면 흐름

### 8.1 학생 (크롬북, 세로/가로)

1. **참여**: 방 코드 입력 → (교사 설정에 따라) 번호 또는 닉네임 입력 → 대기실
2. **게임 루프(반복, 제한 시간 동안)**:
   - 화면 중앙 뒷면 콩 카드
   - 예측 버튼 [노랑] / [초록]
   - 선택 → 카드 뒤집기 애니메이션 → 실제 표현형 공개
   - 맞으면 배당 점수가 +숫자로 튀며 총점 가산, 틀리면 0
   - 즉시 다음 무작위 콩 제시
   - 상단: 남은 시간 · 내 점수 · 내 순위(간략)
3. **종료**: 내 실측 미니 그래프 ("나는 노랑 17 : 초록 3")

### 8.2 교사 (칠판 투사)

1. **방 만들기**: 이름 모드(번호/닉네임)·제한 시간(60/90/120) 선택 → 방 생성
2. **대기실**: 방 코드 크게 표시, 접속 인원 실시간 증가
3. **게임 시작**: 카운트다운 타이머 시작
4. **실시간 리더보드**: 이름·점수, 맞힐 때마다 순위 위아래 이동(keyed 재정렬), 상위권 강조
5. **종료 → 시상대**: 1·2·3등 포디움과 최종 점수, `[학급 통계 보기]` 버튼
6. **학급 통계 모달**:
   - 표현형 비율 막대그래프 노랑:초록, 목표 3:1, 실측 수치·이론값 병기
   - 유전자형 YY:Yy:yy = 1:2:1은 **접힘**, "펼치기"로 표시
   - 수렴 요약 문구: "혼자서는 삐뚤빼뚤했지만 N개를 모으니 3:1에 수렴 = 분리의 법칙"

---

## 9. 채점 신뢰 (알려진 트레이드오프)

점수·tally는 학생 클라이언트가 계산해 자기 노드에 쓴다. 서버 검증이 없어 이론상 조작이 가능하나, 수업용·익명·일회성 방이라 신뢰 기반으로 둔다(교육 목표에 무해). 서버 검증을 하려면 Firebase Functions(빌드·유료·복잡도)가 필요해 이번 범위에서는 **채택하지 않는다.**

---

## 10. 테스트 전략

- **Vitest** 도입. `genetics.ts`를 TDD로 먼저 작성한다:
  1. `drawGenotype` 10만 회 → 표현형 노랑:초록이 3:1(허용 오차 내), 유전자형 YY:Yy:yy가 1:2:1(허용 오차 내)에 수렴
  2. `payoutFor` 배당표 일치: 노랑 115, 초록 200
  3. `phenotypeOf` 매핑: yy→green, YY/Yy→yellow
- **실시간 다중접속**: 브라우저 프리뷰로 교사 탭 + 학생 탭 여러 개를 띄워 방 코드 접속·리더보드 갱신·타이머 동기화·통계 합산을 수동 확인한다.

---

## 11. 배포 & 셋업

- **Firebase 프로젝트(사용자 작업 필요)**: Firebase 콘솔에서 프로젝트 + Realtime Database 생성. 설정값을 `.env`(Vite `VITE_FIREBASE_*` 접두사)에 넣는다. 저장소에는 `.env.example`만 커밋(실제 키 커밋 금지).
- **RTDB 보안 규칙**: `firebase.rules.json` 예시 동봉. 익명·수업용이라 `/rooms` 하위에 읽기/쓰기를 허용하되, 가능한 범위에서 구조 검증 규칙을 둔다. (인증 없음은 알려진 한계로 문서화.)
- **호스팅**: `firebase deploy` (Hosting). RTDB와 동일 프로젝트라 배포가 한 번에 끝난다.
- **ScienceLab 허브 연동(별도 PR)**: `sciencelab/index.html`의 `SIMS` 배열에 배포 URL로 **링크되는 카드**를 추가한다(파일 임베드 아님). 허브 발견성 유지.
- **학교망 사전 점검(§8.4)**: 방화벽이 Firebase 도메인 접속을 허용하는지, 30~40명 동시 접속 와이파이 대역폭을 배포 전 확인. 체크리스트로 문서화.

---

## 12. 범위 밖 (이후 확장)

- S2 (1형질 3대, 자가수분 → 노랑 5/6·초록 1/6, 유전자형 확정 로직)
- 2형질 모드 S3~S5 (색+모양, 독립의 법칙, 9:3:3:1)
- 속도 보너스(§5.3)
- 사운드·고급 애니메이션 폴리시
