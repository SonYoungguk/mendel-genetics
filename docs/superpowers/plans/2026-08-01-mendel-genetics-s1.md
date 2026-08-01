# 멘델 유전 예측 게임 (S1) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 교사가 방을 열고 학생들이 크롬북으로 접속해 "콩 색 예측 → 확인 → √배당 점수"를 90초간 반복하는 실시간 멀티플레이 웹앱(1형질 2대 S1)을 만들고, 학급 전체 데이터로 3:1(분리의 법칙) 수렴을 보여준다.

**Architecture:** React+Vite+TS 단일 페이지 앱. 게임 규칙은 순수 함수 모듈(`genetics.ts`)로 분리해 Vitest로 단위 테스트한다. 실시간 동기화·학급 합산은 Firebase Realtime Database(클라이언트 SDK만, 서버 코드 없음)로 처리한다. 라우터 없이 (역할 × 방 상태)로 화면을 결정하는 경량 상태 머신을 둔다.

**Tech Stack:** React 19, Vite 8, TypeScript, Vitest 4, Firebase 12 (Realtime Database), 순수 CSS.

## Global Constraints

- Node ≥ 24, npm ≥ 11 (개발 환경 기준).
- 의존성 고정: `react@^19`, `react-dom@^19`, `firebase@^12`; devDeps `vite@^8`, `vitest@^4`, `@vitejs/plugin-react`, `typescript`, `@types/react`, `@types/react-dom`, `jsdom`.
- Firebase 설정값은 반드시 `.env`(Vite `VITE_FIREBASE_*` 접두사)에서 읽는다. 실제 키를 저장소에 커밋하지 않는다 — `.env.example`만 커밋.
- 화면에 표시되는 모든 점수·비율은 정수 또는 소수 1자리로 반올림한다(부동소수점 잔여값 노출 금지).
- 배당 공식은 `round(100/√p)`: 노랑(p=3/4)=115, 초록(p=1/4)=200. 틀리면 0. 속도 보너스 없음.
- 유전자형 저장 형식은 항상 `"YY" | "Yy" | "yy"`(Y를 앞에). 표현형은 `"yellow" | "green"`(yy만 green).
- 학생은 유전자형을 화면에서 절대 보지 못한다(내부 카운트 전용).
- 각 학생 클라이언트는 **자기 player 노드에만** 쓴다. tally·score·predictions 갱신은 Firebase `increment()`로 한다(오프라인 재연결 시 자동 병합).
- 커밋 메시지 말미에 `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>` 를 넣는다.

---

## File Structure

| 파일 | 책임 |
|---|---|
| `src/genetics.ts` | 순수 게임 규칙: `drawGenotype` · `phenotypeOf` · `payoutFor` |
| `src/genetics.test.ts` | 위 순수 함수 Vitest 단위 테스트 |
| `src/types.ts` | `RoomMeta` · `Player` · `Room` 등 공유 타입 |
| `src/firebase.ts` | Firebase 초기화 + 헬퍼(`createRoom`·`joinRoom`·`subscribeRoom`·`recordDraw`·`startGame`·`endGame` 등). SDK 접근을 한 곳으로 격리 |
| `src/env.d.ts` | `import.meta.env`의 `VITE_FIREBASE_*` 타입 선언 |
| `src/hooks/useRoom.ts` | 방(meta+players) 실시간 구독 → React 상태 |
| `src/hooks/useCountdown.ts` | `endsAt` 기반 카운트다운(serverTimeOffset 보정) |
| `src/App.tsx` | 역할 선택 + (역할×방상태) 화면 상태 머신 + localStorage 복원 |
| `src/main.tsx` | 엔트리(Vite 스캐폴드) |
| `src/styles.css` | 전역 스타일 |
| `src/teacher/CreateRoom.tsx` | 방 만들기(이름 모드·제한 시간 선택) |
| `src/teacher/Lobby.tsx` | 교사 대기실(코드·인원·시작 버튼) |
| `src/teacher/TimerBar.tsx` | 남은 시간 막대(교사·학생 공용) |
| `src/teacher/Leaderboard.tsx` | 실시간 순위표(keyed 재정렬) |
| `src/teacher/Podium.tsx` | 시상대 1·2·3등 |
| `src/teacher/ClassStats.tsx` | 학급 통계(표현형 3:1 + 유전자형 접기) |
| `src/student/JoinRoom.tsx` | 방 코드 입력 |
| `src/student/EnterName.tsx` | 번호/닉네임 입력(교사 모드에 따라) |
| `src/student/StudentLobby.tsx` | 학생 대기실 |
| `src/student/GameLoop.tsx` | 예측→확인 반복 루프 |
| `src/student/BeanCard.tsx` | 콩 카드(뒷면/뒤집기/공개) |
| `src/student/StageResult.tsx` | 내 실측 미니 그래프 |
| `firebase.json` · `.firebaserc` | Firebase Hosting 배포 설정 |
| `database.rules.json` | RTDB 보안 규칙 |
| `README.md` | 셋업(Firebase 프로젝트)·배포·학교망 체크리스트 |

---

## Task 1: 프로젝트 스캐폴드

**Files:**
- Create: `package.json`, `vite.config.ts`, `tsconfig.json`, `index.html`, `src/main.tsx`, `.gitignore`, `.env.example`
- Create: `src/styles.css`

**Interfaces:**
- Produces: `npm run dev`(개발 서버), `npm test`(Vitest), `npm run build`(타입체크+빌드) 스크립트.

- [ ] **Step 1: Vite React-TS 스캐폴드 생성**

현재 폴더(`mendel-genetics/`)에 스캐폴드한다(폴더에 이미 `docs/`, `.git`이 있으므로 `.` 대상).

```bash
npm create vite@latest . -- --template react-ts
```

프롬프트에서 기존 파일 유지 여부를 물으면 "Ignore files and continue"를 택한다(`docs/`·`.git`은 건드리지 않음).

- [ ] **Step 2: 의존성 설치 및 버전 고정**

```bash
npm install firebase@^12
npm install -D vitest@^4 jsdom
```

- [ ] **Step 3: `package.json` 스크립트 확인/수정**

`scripts`에 test를 추가한다(다른 스크립트는 스캐폴드 기본값 유지):

```json
{
  "scripts": {
    "dev": "vite",
    "build": "tsc -b && vite build",
    "preview": "vite preview",
    "test": "vitest run",
    "test:watch": "vitest"
  }
}
```

- [ ] **Step 4: `vite.config.ts`에 Vitest 설정 추가**

```ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    globals: true,
  },
});
```

`test` 키에서 타입 에러가 나면 파일 상단에 `/// <reference types="vitest/config" />` 를 추가한다.

- [ ] **Step 5: `.gitignore`에 env·빌드 산출물 확인**

`.gitignore`에 아래가 포함되는지 확인하고 없으면 추가한다(Vite 기본에 `node_modules`, `dist`는 이미 있음):

```
node_modules
dist
.env
.env.local
.firebase
```

- [ ] **Step 6: `.env.example` 생성**

```
VITE_FIREBASE_API_KEY=your-api-key
VITE_FIREBASE_AUTH_DOMAIN=your-project.firebaseapp.com
VITE_FIREBASE_DATABASE_URL=https://your-project-default-rtdb.firebaseio.com
VITE_FIREBASE_PROJECT_ID=your-project
VITE_FIREBASE_APP_ID=your-app-id
```

- [ ] **Step 7: `src/styles.css` 생성(전역 기본 스타일)**

스캐폴드가 만든 `src/App.css`, `src/index.css`는 삭제하고 아래로 대체한다.

```css
:root { font-family: system-ui, -apple-system, "Apple SD Gothic Neo", sans-serif; }
* { box-sizing: border-box; }
body { margin: 0; background: #0f172a; color: #e2e8f0; }
button { font: inherit; cursor: pointer; }
.screen { max-width: 900px; margin: 0 auto; padding: 24px; }
.big-code { font-size: 72px; font-weight: 800; letter-spacing: 8px; color: #fbbf24; }
.btn { padding: 14px 20px; border: none; border-radius: 12px; font-weight: 700; }
.btn-yellow { background: #fbbf24; color: #1f2937; }
.btn-green { background: #22c55e; color: #052e16; }
.btn-primary { background: #6366f1; color: white; }
.btn:disabled { opacity: .5; cursor: default; }
.row { display: flex; gap: 12px; align-items: center; }
.bar { height: 28px; border-radius: 6px; }
.card { background: #1e293b; border-radius: 16px; padding: 20px; }
```

- [ ] **Step 8: `src/main.tsx`가 styles.css를 import 하도록 수정**

```tsx
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import App from "./App";
import "./styles.css";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>
);
```

- [ ] **Step 9: 개발 서버·테스트 러너 동작 확인**

```bash
npm run dev
```
Expected: Vite가 `http://localhost:5173` 에서 뜨고 스캐폴드 기본 화면이 렌더된다(콘솔 에러 없음).

```bash
npm test
```
Expected: "No test files found" 또는 0 테스트로 정상 종료(러너 자체는 동작).

- [ ] **Step 10: 커밋**

```bash
git add -A
git commit -m "chore: Vite React-TS 스캐폴드 + Vitest/Firebase 셋업

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 2: 게임 규칙 순수 모듈 `genetics.ts` (TDD)

**Files:**
- Create: `src/genetics.ts`
- Test: `src/genetics.test.ts`

**Interfaces:**
- Produces:
  - `type Genotype = "YY" | "Yy" | "yy"`
  - `type Phenotype = "yellow" | "green"`
  - `drawGenotype(): Genotype` — Yy×Yy 자손 1개를 이론 확률(YY 1/4, Yy 1/2, yy 1/4)로 생성
  - `phenotypeOf(g: Genotype): Phenotype` — yy→green, 그 외→yellow
  - `payoutFor(prediction: Phenotype): number` — round(100/√p)

- [ ] **Step 1: 실패하는 테스트 작성**

`src/genetics.test.ts`:

```ts
import { describe, it, expect } from "vitest";
import { drawGenotype, phenotypeOf, payoutFor } from "./genetics";
import type { Genotype } from "./genetics";

describe("phenotypeOf", () => {
  it("yy는 green, YY·Yy는 yellow", () => {
    expect(phenotypeOf("yy")).toBe("green");
    expect(phenotypeOf("YY")).toBe("yellow");
    expect(phenotypeOf("Yy")).toBe("yellow");
  });
});

describe("payoutFor", () => {
  it("배당표와 일치한다 (노랑 115, 초록 200)", () => {
    expect(payoutFor("yellow")).toBe(115);
    expect(payoutFor("green")).toBe(200);
  });
});

describe("drawGenotype 분포 (10만 회)", () => {
  const N = 100_000;
  const counts: Record<Genotype, number> = { YY: 0, Yy: 0, yy: 0 };
  for (let i = 0; i < N; i++) counts[drawGenotype()]++;

  it("표현형 노랑:초록이 3:1에 수렴한다", () => {
    const green = counts.yy;
    const yellow = counts.YY + counts.Yy;
    expect(green / N).toBeGreaterThan(0.23);
    expect(green / N).toBeLessThan(0.27);
    expect(yellow / N).toBeGreaterThan(0.73);
    expect(yellow / N).toBeLessThan(0.77);
  });

  it("유전자형 YY:Yy:yy가 1:2:1에 수렴한다", () => {
    expect(counts.YY / N).toBeGreaterThan(0.22);
    expect(counts.YY / N).toBeLessThan(0.28);
    expect(counts.Yy / N).toBeGreaterThan(0.47);
    expect(counts.Yy / N).toBeLessThan(0.53);
    expect(counts.yy / N).toBeGreaterThan(0.22);
    expect(counts.yy / N).toBeLessThan(0.28);
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npm test`
Expected: FAIL — `genetics.ts`가 없어 import 해석 실패.

- [ ] **Step 3: `src/genetics.ts` 최소 구현**

```ts
export type Allele = "Y" | "y";
export type Genotype = "YY" | "Yy" | "yy";
export type Phenotype = "yellow" | "green";

function randomAllele(): Allele {
  return Math.random() < 0.5 ? "Y" : "y";
}

/** Yy × Yy 자손 1개. 부모 각각에서 공정한 대립유전자 1개씩 뽑아 조합. */
export function drawGenotype(): Genotype {
  const a = randomAllele();
  const b = randomAllele();
  if (a === "Y" && b === "Y") return "YY";
  if (a === "y" && b === "y") return "yy";
  return "Yy";
}

export function phenotypeOf(g: Genotype): Phenotype {
  return g === "yy" ? "green" : "yellow";
}

/** 배당 = round(100 / √p). 노랑 p=3/4→115, 초록 p=1/4→200. */
export function payoutFor(prediction: Phenotype): number {
  const p = prediction === "yellow" ? 3 / 4 : 1 / 4;
  return Math.round(100 / Math.sqrt(p));
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npm test`
Expected: PASS — 3개 describe 모두 통과.

- [ ] **Step 5: 커밋**

```bash
git add src/genetics.ts src/genetics.test.ts
git commit -m "feat: 콩 생성·표현형·√배당 순수 로직 + 분포 테스트

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 3: 공유 타입 + Firebase 헬퍼

**Files:**
- Create: `src/types.ts`, `src/firebase.ts`, `src/env.d.ts`

**Interfaces:**
- Consumes: `Genotype`, `Phenotype` from `./genetics`.
- Produces:
  - 타입: `RoomStatus`, `NameMode`, `RoomMeta`, `Tally`, `Predictions`, `Player`, `Room`.
  - 함수(모두 `firebase.ts`):
    - `createRoom(nameMode: NameMode, timeLimitSec: number): Promise<string>` — 미사용 4자리 코드로 방 생성, 코드 반환
    - `roomExists(code: string): Promise<RoomMeta | null>`
    - `joinRoom(code: string, name: string): Promise<string>` — playerId 반환, onDisconnect 등록
    - `startGame(code: string, timeLimitSec: number): Promise<void>` — status=playing, startedAt/endsAt(서버시각) 기록
    - `endGame(code: string): Promise<void>` — status=ended
    - `recordDraw(code: string, playerId: string, genotype: Genotype, correct: boolean, payout: number): Promise<void>`
    - `subscribeRoom(code: string, cb: (room: Room | null) => void): () => void`
    - `subscribeServerOffset(cb: (offsetMs: number) => void): () => void`

- [ ] **Step 1: `src/env.d.ts` — 환경변수 타입 선언**

```ts
/// <reference types="vite/client" />

interface ImportMetaEnv {
  readonly VITE_FIREBASE_API_KEY: string;
  readonly VITE_FIREBASE_AUTH_DOMAIN: string;
  readonly VITE_FIREBASE_DATABASE_URL: string;
  readonly VITE_FIREBASE_PROJECT_ID: string;
  readonly VITE_FIREBASE_APP_ID: string;
}
interface ImportMeta {
  readonly env: ImportMetaEnv;
}
```

- [ ] **Step 2: `src/types.ts` 작성**

```ts
export type RoomStatus = "waiting" | "playing" | "ended";
export type NameMode = "number" | "nickname";

export interface RoomMeta {
  status: RoomStatus;
  timeLimitSec: number;
  nameMode: NameMode;
  startedAt: number | null;
  endsAt: number | null;
}

export interface Tally { YY: number; Yy: number; yy: number; }
export interface Predictions { total: number; correct: number; }

export interface Player {
  name: string;
  score: number;
  connected: boolean;
  tally: Tally;
  predictions: Predictions;
}

export interface Room {
  meta: RoomMeta;
  players: Record<string, Player>;
}
```

- [ ] **Step 3: `src/firebase.ts` 작성**

```ts
import { initializeApp } from "firebase/app";
import {
  getDatabase, ref, get, set, update, push, onValue, off,
  onDisconnect, increment,
} from "firebase/database";
import type { NameMode, RoomMeta, Player, Room } from "./types";
import type { Genotype } from "./genetics";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  databaseURL: import.meta.env.VITE_FIREBASE_DATABASE_URL,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
};

const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

function newCode(): string {
  return String(Math.floor(1000 + Math.random() * 9000));
}

async function serverNow(): Promise<number> {
  const snap = await get(ref(db, ".info/serverTimeOffset"));
  const offset = (snap.val() as number) || 0;
  return Date.now() + offset;
}

export async function createRoom(nameMode: NameMode, timeLimitSec: number): Promise<string> {
  let code = newCode();
  for (let i = 0; i < 10; i++) {
    const snap = await get(ref(db, `rooms/${code}/meta`));
    if (!snap.exists()) break;
    code = newCode();
  }
  const meta: RoomMeta = {
    status: "waiting", timeLimitSec, nameMode, startedAt: null, endsAt: null,
  };
  await set(ref(db, `rooms/${code}/meta`), meta);
  return code;
}

export async function roomExists(code: string): Promise<RoomMeta | null> {
  const snap = await get(ref(db, `rooms/${code}/meta`));
  return snap.exists() ? (snap.val() as RoomMeta) : null;
}

export async function joinRoom(code: string, name: string): Promise<string> {
  const playerRef = push(ref(db, `rooms/${code}/players`));
  const player: Player = {
    name, score: 0, connected: true,
    tally: { YY: 0, Yy: 0, yy: 0 },
    predictions: { total: 0, correct: 0 },
  };
  await set(playerRef, player);
  const connRef = ref(db, `rooms/${code}/players/${playerRef.key}/connected`);
  onDisconnect(connRef).set(false);
  return playerRef.key as string;
}

export async function startGame(code: string, timeLimitSec: number): Promise<void> {
  const now = await serverNow();
  await update(ref(db, `rooms/${code}/meta`), {
    status: "playing",
    startedAt: now,
    endsAt: now + timeLimitSec * 1000,
  });
}

export async function endGame(code: string): Promise<void> {
  await update(ref(db, `rooms/${code}/meta`), { status: "ended" });
}

export function recordDraw(
  code: string, playerId: string, genotype: Genotype,
  correct: boolean, payout: number,
): Promise<void> {
  const updates: Record<string, unknown> = {
    [`tally/${genotype}`]: increment(1),
    "predictions/total": increment(1),
  };
  if (correct) {
    updates["predictions/correct"] = increment(1);
    updates["score"] = increment(payout);
  }
  return update(ref(db, `rooms/${code}/players/${playerId}`), updates);
}

export function subscribeRoom(code: string, cb: (room: Room | null) => void): () => void {
  const roomRef = ref(db, `rooms/${code}`);
  const handler = onValue(roomRef, (snap) => {
    if (!snap.exists()) { cb(null); return; }
    const val = snap.val() as { meta: RoomMeta; players?: Record<string, Player> };
    cb({ meta: val.meta, players: val.players ?? {} });
  });
  return () => off(roomRef, "value", handler);
}

export function subscribeServerOffset(cb: (offsetMs: number) => void): () => void {
  const r = ref(db, ".info/serverTimeOffset");
  const handler = onValue(r, (snap) => cb((snap.val() as number) || 0));
  return () => off(r, "value", handler);
}
```

- [ ] **Step 4: 타입체크(빌드) 통과 확인**

`.env`가 없어도 타입체크는 통과해야 한다(값 접근은 런타임). 임시로 `.env`를 `.env.example`에서 복사해 두면 이후 태스크의 프리뷰 검증에 쓸 수 있다.

```bash
cp .env.example .env   # 실제 Firebase 값은 README 셋업 후 채운다
npx tsc -b
```
Expected: 타입 에러 없이 종료.

- [ ] **Step 5: 커밋**

```bash
git add src/types.ts src/firebase.ts src/env.d.ts
git commit -m "feat: 공유 타입 + Firebase RTDB 헬퍼 (방·플레이어·tally increment)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 4: 훅 + 앱 상태 머신(역할 선택)

**Files:**
- Create: `src/hooks/useRoom.ts`, `src/hooks/useCountdown.ts`
- Modify(전체 교체): `src/App.tsx`

**Interfaces:**
- Consumes: `subscribeRoom`, `subscribeServerOffset` from `../firebase`; `Room` from `../types`.
- Produces:
  - `useRoom(code: string | null): Room | null`
  - `useCountdown(endsAt: number | null): number` — 남은 초(정수, 0 이상)
  - `App` 컴포넌트: 역할 미선택 시 `[교사 방 열기]`/`[학생 참여]` 선택 화면. 선택·방코드·playerId를 localStorage에 저장/복원. 실제 교사/학생 화면은 다음 태스크에서 채우되, 이 태스크에서는 자리표시 텍스트로 분기만 완성.

- [ ] **Step 1: `src/hooks/useRoom.ts` 작성**

```ts
import { useEffect, useState } from "react";
import { subscribeRoom } from "../firebase";
import type { Room } from "../types";

export function useRoom(code: string | null): Room | null {
  const [room, setRoom] = useState<Room | null>(null);
  useEffect(() => {
    if (!code) { setRoom(null); return; }
    const unsub = subscribeRoom(code, setRoom);
    return unsub;
  }, [code]);
  return room;
}
```

- [ ] **Step 2: `src/hooks/useCountdown.ts` 작성**

```ts
import { useEffect, useRef, useState } from "react";
import { subscribeServerOffset } from "../firebase";

/** endsAt(서버 절대시각, ms)까지 남은 초. serverTimeOffset으로 시계 보정. */
export function useCountdown(endsAt: number | null): number {
  const [remaining, setRemaining] = useState(0);
  const offsetRef = useRef(0);

  useEffect(() => subscribeServerOffset((o) => { offsetRef.current = o; }), []);

  useEffect(() => {
    if (!endsAt) { setRemaining(0); return; }
    const tick = () => {
      const now = Date.now() + offsetRef.current;
      setRemaining(Math.max(0, Math.ceil((endsAt - now) / 1000)));
    };
    tick();
    const id = setInterval(tick, 250);
    return () => clearInterval(id);
  }, [endsAt]);

  return remaining;
}
```

- [ ] **Step 3: `src/App.tsx` 전체 교체(역할 선택 + 분기 자리표시)**

```tsx
import { useState } from "react";

type Role = "teacher" | "student";

const LS_ROLE = "mendel.role";
const LS_CODE = "mendel.code";
const LS_PID = "mendel.playerId";

export default function App() {
  const [role, setRole] = useState<Role | null>(
    () => (localStorage.getItem(LS_ROLE) as Role | null),
  );
  const [code, setCode] = useState<string | null>(
    () => localStorage.getItem(LS_CODE),
  );
  const [playerId, setPlayerId] = useState<string | null>(
    () => localStorage.getItem(LS_PID),
  );

  function chooseRole(r: Role) {
    localStorage.setItem(LS_ROLE, r);
    setRole(r);
  }
  function reset() {
    localStorage.removeItem(LS_ROLE);
    localStorage.removeItem(LS_CODE);
    localStorage.removeItem(LS_PID);
    setRole(null); setCode(null); setPlayerId(null);
  }
  // 다음 태스크에서 실제 화면이 이 setter들을 호출한다.
  function saveCode(c: string) { localStorage.setItem(LS_CODE, c); setCode(c); }
  function savePlayerId(id: string) { localStorage.setItem(LS_PID, id); setPlayerId(id); }

  if (!role) {
    return (
      <div className="screen">
        <h1>🧬 멘델 유전 예측 게임</h1>
        <div className="row" style={{ marginTop: 24 }}>
          <button className="btn btn-primary" onClick={() => chooseRole("teacher")}>
            교사 — 방 열기
          </button>
          <button className="btn btn-primary" onClick={() => chooseRole("student")}>
            학생 — 참여하기
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="screen">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>{role === "teacher" ? "교사" : "학생"} 모드</strong>
        <button className="btn" onClick={reset}>처음으로</button>
      </div>
      <p>role={role} code={code ?? "-"} playerId={playerId ?? "-"}</p>
      {/* Task 5~9에서 여기에 실제 화면을 채운다.
          saveCode / savePlayerId 를 하위 화면에 내려준다. */}
    </div>
  );
}
```

- [ ] **Step 4: 프리뷰로 역할 선택 동작 확인**

브라우저 프리뷰(dev 서버)에서 `http://localhost:5173` 을 연다.
- `[교사 — 방 열기]` 클릭 → "교사 모드" 표시 확인
- `[처음으로]` 클릭 → 선택 화면 복귀 확인
- `[학생 — 참여하기]` 클릭 후 새로고침 → localStorage 복원으로 "학생 모드" 유지 확인
- read_console_messages로 에러 없음 확인

- [ ] **Step 5: 커밋**

```bash
git add src/hooks/useRoom.ts src/hooks/useCountdown.ts src/App.tsx
git commit -m "feat: useRoom/useCountdown 훅 + 역할 선택 상태 머신

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 5: 교사 — 방 만들기 + 대기실

**Files:**
- Create: `src/teacher/CreateRoom.tsx`, `src/teacher/Lobby.tsx`
- Modify: `src/App.tsx` (교사 분기 연결)

**Interfaces:**
- Consumes: `createRoom`, `startGame` from `../firebase`; `useRoom` from `../hooks/useRoom`; `NameMode` from `../types`.
- Produces:
  - `CreateRoom({ onCreated }: { onCreated: (code: string) => void })`
  - `Lobby({ code, onStart }: { code: string; onStart: () => void })` — 접속 인원 표시, 시작 버튼(→ `startGame`)

- [ ] **Step 1: `src/teacher/CreateRoom.tsx` 작성**

```tsx
import { useState } from "react";
import { createRoom } from "../firebase";
import type { NameMode } from "../types";

export default function CreateRoom({ onCreated }: { onCreated: (code: string) => void }) {
  const [nameMode, setNameMode] = useState<NameMode>("number");
  const [timeLimitSec, setTimeLimitSec] = useState(90);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const code = await createRoom(nameMode, timeLimitSec);
      onCreated(code);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>방 만들기</h2>
      <p>학생 식별</p>
      <div className="row">
        <button className={`btn ${nameMode === "number" ? "btn-primary" : ""}`}
          onClick={() => setNameMode("number")}>번호제</button>
        <button className={`btn ${nameMode === "nickname" ? "btn-primary" : ""}`}
          onClick={() => setNameMode("nickname")}>닉네임</button>
      </div>
      <p>제한 시간</p>
      <div className="row">
        {[60, 90, 120].map((s) => (
          <button key={s} className={`btn ${timeLimitSec === s ? "btn-primary" : ""}`}
            onClick={() => setTimeLimitSec(s)}>{s}초</button>
        ))}
      </div>
      <div style={{ marginTop: 20 }}>
        <button className="btn btn-primary" disabled={busy} onClick={create}>
          {busy ? "생성 중…" : "방 만들기"}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: `src/teacher/Lobby.tsx` 작성**

```tsx
import { useState } from "react";
import { useRoom } from "../hooks/useRoom";
import { startGame } from "../firebase";

export default function Lobby({ code, onStart }: { code: string; onStart: () => void }) {
  const room = useRoom(code);
  const [busy, setBusy] = useState(false);
  const players = room ? Object.values(room.players) : [];

  async function begin() {
    if (!room) return;
    setBusy(true);
    try {
      await startGame(code, room.meta.timeLimitSec);
      onStart();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <p>방 코드</p>
      <div className="big-code">{code}</div>
      <p style={{ marginTop: 16 }}>접속 인원: <strong>{players.length}</strong>명</p>
      <ul>
        {players.map((p, i) => <li key={i}>{p.name}</li>)}
      </ul>
      <button className="btn btn-primary" disabled={busy || players.length === 0} onClick={begin}>
        게임 시작
      </button>
    </div>
  );
}
```

- [ ] **Step 3: `src/App.tsx`의 교사 분기 연결**

교사 모드일 때 방 코드 유무로 CreateRoom↔Lobby를 전환한다. App.tsx의 교사 렌더 부분을 아래로 교체한다(역할 선택·reset·localStorage 코드는 Task 4 그대로 유지, 하단 자리표시 블록만 교체).

```tsx
// import 추가 (파일 상단)
import CreateRoom from "./teacher/CreateRoom";
import Lobby from "./teacher/Lobby";
import { useRoom } from "./hooks/useRoom";

// ... App 컴포넌트 내부, role !== null 인 return 블록을 아래로 교체:
const room = useRoom(code);

return (
  <div className="screen">
    <div className="row" style={{ justifyContent: "space-between" }}>
      <strong>{role === "teacher" ? "교사" : "학생"} 모드</strong>
      <button className="btn" onClick={reset}>처음으로</button>
    </div>

    {role === "teacher" && !code && (
      <CreateRoom onCreated={saveCode} />
    )}
    {role === "teacher" && code && room?.meta.status === "waiting" && (
      <Lobby code={code} onStart={() => { /* status 구독으로 자동 전환 */ }} />
    )}
    {role === "teacher" && code && room?.meta.status === "playing" && (
      <p>게임 진행 중… (Task 8에서 리더보드로 교체)</p>
    )}
    {role === "teacher" && code && room?.meta.status === "ended" && (
      <p>게임 종료 (Task 9에서 시상대로 교체)</p>
    )}

    {role === "student" && (
      <p>학생 화면 (Task 6~7에서 채움) code={code ?? "-"}</p>
    )}
  </div>
);
```

> 주의: `useRoom(code)`는 App 최상단(early return 이전)에서 호출해야 훅 규칙을 지킨다. Task 4의 App에서 `if (!role) return ...` 보다 위로 `const room = useRoom(code);` 를 올린다.

- [ ] **Step 4: 프리뷰로 방 생성·대기실 확인**

`.env`에 실제 Firebase 값이 채워져 있어야 한다(README Task 10 셋업). 채워졌다는 전제 하에:
- 교사 모드 → "방 만들기" → 4자리 코드가 큰 글씨로 표시되는지
- 다른 탭에서 RTDB 콘솔 또는 Task 6 학생 접속으로 인원이 실시간 증가하는지
- read_console_messages로 에러 없음 확인

`.env`가 아직 없으면 이 단계는 Task 10 이후로 미루고, 최소한 `npx tsc -b`로 타입만 통과시킨다.

- [ ] **Step 5: 커밋**

```bash
git add src/teacher/CreateRoom.tsx src/teacher/Lobby.tsx src/App.tsx
git commit -m "feat: 교사 방 만들기 + 대기실(실시간 인원)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 6: 학생 — 참여 + 이름 입력 + 대기실

**Files:**
- Create: `src/student/JoinRoom.tsx`, `src/student/EnterName.tsx`, `src/student/StudentLobby.tsx`
- Modify: `src/App.tsx` (학생 분기 연결)

**Interfaces:**
- Consumes: `roomExists`, `joinRoom` from `../firebase`; `useRoom`; `RoomMeta`, `NameMode` from `../types`.
- Produces:
  - `JoinRoom({ onFound }: { onFound: (code: string, meta: RoomMeta) => void })`
  - `EnterName({ nameMode, onJoined }: { nameMode: NameMode; onJoined: (playerId: string) => void })` — 실제 join은 부모가 code를 알아야 하므로 아래 App 연결에서 처리(props로 code 전달)
  - `StudentLobby({ name }: { name: string })`

- [ ] **Step 1: `src/student/JoinRoom.tsx` 작성**

```tsx
import { useState } from "react";
import { roomExists } from "../firebase";
import type { RoomMeta } from "../types";

export default function JoinRoom({ onFound }: { onFound: (code: string, meta: RoomMeta) => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true); setError("");
    try {
      const meta = await roomExists(code.trim());
      if (!meta) { setError("방을 찾을 수 없어요. 코드를 확인하세요."); return; }
      if (meta.status !== "waiting") { setError("이미 시작했거나 끝난 방이에요."); return; }
      onFound(code.trim(), meta);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>방 참여</h2>
      <input value={code} onChange={(e) => setCode(e.target.value)}
        placeholder="4자리 코드" inputMode="numeric" maxLength={4}
        style={{ fontSize: 32, padding: 8, width: 160, letterSpacing: 6 }} />
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" disabled={busy || code.length < 4} onClick={check}>
          입장
        </button>
      </div>
      {error && <p style={{ color: "#f87171" }}>{error}</p>}
    </div>
  );
}
```

- [ ] **Step 2: `src/student/EnterName.tsx` 작성**

```tsx
import { useState } from "react";
import type { NameMode } from "../types";

export default function EnterName(
  { nameMode, onSubmit }: { nameMode: NameMode; onSubmit: (name: string) => void },
) {
  const [group, setGroup] = useState("");
  const [num, setNum] = useState("");
  const [nick, setNick] = useState("");

  const label = nameMode === "number" ? "모둠·번호" : "닉네임";

  function submit() {
    const name = nameMode === "number"
      ? `${group.trim()}모둠 ${num.trim()}번`.trim()
      : nick.trim();
    if (!name) return;
    onSubmit(name);
  }

  return (
    <div className="card">
      <h2>{label} 입력</h2>
      {nameMode === "number" ? (
        <div className="row">
          <input value={group} onChange={(e) => setGroup(e.target.value)}
            placeholder="모둠" inputMode="numeric" style={{ width: 80, fontSize: 24, padding: 6 }} />
          <input value={num} onChange={(e) => setNum(e.target.value)}
            placeholder="번호" inputMode="numeric" style={{ width: 80, fontSize: 24, padding: 6 }} />
        </div>
      ) : (
        <input value={nick} onChange={(e) => setNick(e.target.value)}
          placeholder="닉네임" maxLength={12} style={{ fontSize: 24, padding: 6, width: 220 }} />
      )}
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" onClick={submit}>대기실 입장</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: `src/student/StudentLobby.tsx` 작성**

```tsx
export default function StudentLobby({ name }: { name: string }) {
  return (
    <div className="card">
      <h2>대기실</h2>
      <p><strong>{name}</strong> 님, 준비 완료!</p>
      <p>교사가 게임을 시작할 때까지 기다리세요…</p>
    </div>
  );
}
```

- [ ] **Step 4: `src/App.tsx`의 학생 분기 연결**

학생 흐름: JoinRoom(코드 확인) → EnterName(이름) → joinRoom 호출로 playerId 저장 → 방 status에 따라 StudentLobby / (Task 7 게임) / (종료). App 상단에 학생용 로컬 상태와 import를 추가한다.

```tsx
// import 추가
import JoinRoom from "./student/JoinRoom";
import EnterName from "./student/EnterName";
import StudentLobby from "./student/StudentLobby";
import { joinRoom } from "./firebase";
import type { RoomMeta } from "./types";

// App 내부 상태 추가
const [joinMeta, setJoinMeta] = useState<RoomMeta | null>(null);

// 학생이 코드 확인에 성공하면 code 저장 + meta 기억(이름 모드 알기 위해)
function onFound(c: string, meta: RoomMeta) { saveCode(c); setJoinMeta(meta); }

// 이름 제출 → 방 참여 → playerId 저장
async function submitName(name: string) {
  if (!code) return;
  const id = await joinRoom(code, name);
  savePlayerId(id);
}
```

학생 렌더 분기(Task 5에서 둔 `role === "student"` 자리표시를 교체):

```tsx
{role === "student" && !code && (
  <JoinRoom onFound={onFound} />
)}
{role === "student" && code && !playerId && (
  <EnterName
    nameMode={(joinMeta ?? room?.meta)?.nameMode ?? "number"}
    onSubmit={submitName}
  />
)}
{role === "student" && code && playerId && room?.meta.status === "waiting" && (
  <StudentLobby name={room.players[playerId]?.name ?? ""} />
)}
{role === "student" && code && playerId && room?.meta.status === "playing" && (
  <p>게임 시작! (Task 7에서 게임 루프로 교체)</p>
)}
{role === "student" && code && playerId && room?.meta.status === "ended" && (
  <p>게임 종료 (Task 7에서 내 결과로 교체)</p>
)}
```

- [ ] **Step 5: 프리뷰로 교사+학생 왕복 확인**

두 탭(또는 창)을 띄운다:
- 탭A 교사: 방 만들기 → 코드 확인
- 탭B 학생: 코드 입력 → 입장 → 이름 입력 → 대기실
- 탭A 대기실 인원이 1로 증가하는지 확인
- read_console_messages로 양쪽 에러 없음 확인

- [ ] **Step 6: 커밋**

```bash
git add src/student/ src/App.tsx
git commit -m "feat: 학생 참여·이름입력·대기실 + 교사-학생 왕복

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 7: 학생 — 게임 루프 + 콩 카드 + 결과

**Files:**
- Create: `src/student/BeanCard.tsx`, `src/student/GameLoop.tsx`, `src/student/StageResult.tsx`
- Modify: `src/App.tsx` (학생 playing/ended 분기 교체)

**Interfaces:**
- Consumes: `drawGenotype`, `phenotypeOf`, `payoutFor` from `../genetics`; `recordDraw` from `../firebase`; `useCountdown`; `Player`, `Genotype`, `Phenotype`.
- Produces:
  - `BeanCard({ revealed, phenotype }: { revealed: boolean; phenotype: Phenotype | null })`
  - `GameLoop({ code, playerId, endsAt, me }: { code: string; playerId: string; endsAt: number | null; me: Player | undefined })`
  - `StageResult({ me }: { me: Player | undefined })`

- [ ] **Step 1: `src/student/BeanCard.tsx` 작성**

```tsx
import type { Phenotype } from "../genetics";

export default function BeanCard(
  { revealed, phenotype }: { revealed: boolean; phenotype: Phenotype | null },
) {
  const bg = !revealed ? "#334155" : phenotype === "green" ? "#22c55e" : "#fbbf24";
  const label = !revealed ? "?" : phenotype === "green" ? "초록" : "노랑";
  return (
    <div style={{
      width: 160, height: 200, margin: "16px auto", borderRadius: 20,
      background: bg, display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 40, fontWeight: 800, color: "#1f2937",
      transition: "background .25s ease",
    }}>
      {label}
    </div>
  );
}
```

- [ ] **Step 2: `src/student/GameLoop.tsx` 작성**

```tsx
import { useEffect, useRef, useState } from "react";
import { drawGenotype, phenotypeOf, payoutFor } from "../genetics";
import type { Genotype, Phenotype } from "../genetics";
import { recordDraw } from "../firebase";
import { useCountdown } from "../hooks/useCountdown";
import BeanCard from "./BeanCard";
import type { Player } from "../types";

export default function GameLoop(
  { code, playerId, endsAt, me }:
  { code: string; playerId: string; endsAt: number | null; me: Player | undefined },
) {
  const remaining = useCountdown(endsAt);
  const [genotype, setGenotype] = useState<Genotype>(() => drawGenotype());
  const [revealed, setRevealed] = useState(false);
  const [gain, setGain] = useState<number | null>(null);
  const lockRef = useRef(false);

  const timeUp = remaining <= 0;

  function predict(choice: Phenotype) {
    if (revealed || timeUp || lockRef.current) return;
    lockRef.current = true;
    const actual = phenotypeOf(genotype);
    const correct = actual === choice;
    const payout = correct ? payoutFor(choice) : 0;
    setRevealed(true);
    setGain(payout);
    void recordDraw(code, playerId, genotype, correct, payout);
    setTimeout(() => {
      setGenotype(drawGenotype());
      setRevealed(false);
      setGain(null);
      lockRef.current = false;
    }, 700);
  }

  useEffect(() => { /* endsAt 바뀌면 첫 콩 유지 */ }, [endsAt]);

  if (timeUp) return null; // 상위(App)가 status/시간에 따라 StageResult로 전환

  return (
    <div className="card" style={{ textAlign: "center" }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span>⏱ {remaining}s</span>
        <span>내 점수: <strong>{me?.score ?? 0}</strong></span>
      </div>
      <BeanCard revealed={revealed} phenotype={revealed ? phenotypeOf(genotype) : null} />
      {gain !== null && (
        <div style={{ height: 28, fontWeight: 800, color: gain > 0 ? "#22c55e" : "#f87171" }}>
          {gain > 0 ? `+${gain}` : "0"}
        </div>
      )}
      <div className="row" style={{ justifyContent: "center", marginTop: 8 }}>
        <button className="btn btn-yellow" disabled={revealed} onClick={() => predict("yellow")}>노랑</button>
        <button className="btn btn-green" disabled={revealed} onClick={() => predict("green")}>초록</button>
      </div>
    </div>
  );
}
```

- [ ] **Step 3: `src/student/StageResult.tsx` 작성**

```tsx
import type { Player } from "../types";

export default function StageResult({ me }: { me: Player | undefined }) {
  const yellow = (me?.tally.YY ?? 0) + (me?.tally.Yy ?? 0);
  const green = me?.tally.yy ?? 0;
  const total = yellow + green;
  const yPct = total ? Math.round((yellow / total) * 100) : 0;
  const gPct = total ? 100 - yPct : 0;
  return (
    <div className="card">
      <h2>내 결과</h2>
      <p>최종 점수: <strong>{me?.score ?? 0}</strong></p>
      <p>나는 노랑 <strong>{yellow}</strong> : 초록 <strong>{green}</strong></p>
      <div className="row"><div className="bar" style={{ width: `${yPct * 2}px`, background: "#fbbf24" }} /> <span>{yPct}%</span></div>
      <div className="row"><div className="bar" style={{ width: `${gPct * 2}px`, background: "#22c55e" }} /> <span>{gPct}%</span></div>
      <p style={{ opacity: .8 }}>혼자서는 3:1이 아닐 수 있어요. 학급 전체를 모으면 3:1에 가까워집니다!</p>
    </div>
  );
}
```

- [ ] **Step 4: `src/App.tsx`의 학생 playing/ended 분기 교체**

```tsx
// import 추가
import GameLoop from "./student/GameLoop";
import StageResult from "./student/StageResult";

// 기존 학생 playing/ended 자리표시 두 블록을 교체:
{role === "student" && code && playerId && room?.meta.status === "playing" && (
  <GameLoop
    code={code}
    playerId={playerId}
    endsAt={room.meta.endsAt}
    me={room.players[playerId]}
  />
)}
{role === "student" && code && playerId &&
  (room?.meta.status === "ended" ||
   (room?.meta.status === "playing" && room.meta.endsAt !== null && Date.now() >= room.meta.endsAt)) && (
  <StageResult me={room.players[playerId]} />
)}
```

> 시간이 다 됐지만 교사가 아직 status를 ended로 바꾸지 않은 경우에도 학생은 스스로 결과 화면으로 넘어간다.

- [ ] **Step 5: 프리뷰로 게임 루프 검증**

교사 탭에서 게임 시작 후 학생 탭에서:
- 콩 카드에 [노랑]/[초록] 예측 → 카드 색 공개 → 맞으면 +115/+200, 틀리면 0
- 즉시 다음 콩 제시, 타이머 감소
- 여러 판 반복 후 점수 누적 확인
- 시간 종료 시 "내 결과" 그래프로 전환 확인
- read_console_messages로 에러 없음 확인

- [ ] **Step 6: 커밋**

```bash
git add src/student/ src/App.tsx
git commit -m "feat: 학생 게임 루프(예측→확인→√배당) + 콩 카드 + 결과 그래프

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 8: 교사 — 타이머 + 실시간 리더보드

**Files:**
- Create: `src/teacher/TimerBar.tsx`, `src/teacher/Leaderboard.tsx`
- Modify: `src/App.tsx` (교사 playing 분기 교체)

**Interfaces:**
- Consumes: `useCountdown`; `endGame` from `../firebase`; `Player`.
- Produces:
  - `TimerBar({ remaining, total }: { remaining: number; total: number })`
  - `Leaderboard({ code, players, endsAt, timeLimitSec }: { code: string; players: Record<string, Player>; endsAt: number | null; timeLimitSec: number })` — 점수 내림차순 정렬, keyed 재정렬, 시간 종료 시 `endGame(code)` 호출

- [ ] **Step 1: `src/teacher/TimerBar.tsx` 작성**

```tsx
export default function TimerBar({ remaining, total }: { remaining: number; total: number }) {
  const pct = total ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
  return (
    <div>
      <div style={{ textAlign: "center", fontSize: 28, fontWeight: 800 }}>⏱ {remaining}s</div>
      <div style={{ height: 10, background: "#334155", borderRadius: 6, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: "#6366f1", transition: "width .25s linear" }} />
      </div>
    </div>
  );
}
```

- [ ] **Step 2: `src/teacher/Leaderboard.tsx` 작성**

```tsx
import { useEffect } from "react";
import { useCountdown } from "../hooks/useCountdown";
import { endGame } from "../firebase";
import TimerBar from "./TimerBar";
import type { Player } from "../types";

export default function Leaderboard(
  { code, players, endsAt, timeLimitSec }:
  { code: string; players: Record<string, Player>; endsAt: number | null; timeLimitSec: number },
) {
  const remaining = useCountdown(endsAt);

  useEffect(() => {
    if (endsAt !== null && remaining <= 0) { void endGame(code); }
  }, [remaining, endsAt, code]);

  const ranked = Object.entries(players)
    .sort((a, b) => b[1].score - a[1].score);

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>방 {code}</strong>
        <span>{ranked.length}명</span>
      </div>
      <TimerBar remaining={remaining} total={timeLimitSec} />
      <ol style={{ marginTop: 16, listStyle: "none", padding: 0 }}>
        {ranked.map(([id, p], i) => (
          <li key={id} style={{
            display: "flex", justifyContent: "space-between",
            padding: "10px 14px", marginBottom: 6, borderRadius: 10,
            background: i < 3 ? "#3730a3" : "#1e293b",
            fontWeight: i < 3 ? 800 : 500,
            transition: "background .2s",
          }}>
            <span>{i + 1}. {p.name}</span>
            <span>{p.score}</span>
          </li>
        ))}
      </ol>
    </div>
  );
}
```

> keyed 재정렬: `key={id}`(playerId)를 쓰므로 React가 DOM 노드를 재사용하고 순위만 이동한다.

- [ ] **Step 3: `src/App.tsx`의 교사 playing 분기 교체**

```tsx
// import 추가
import Leaderboard from "./teacher/Leaderboard";

// 기존 교사 playing 자리표시를 교체:
{role === "teacher" && code && room?.meta.status === "playing" && (
  <Leaderboard
    code={code}
    players={room.players}
    endsAt={room.meta.endsAt}
    timeLimitSec={room.meta.timeLimitSec}
  />
)}
```

- [ ] **Step 4: 프리뷰로 리더보드 검증**

교사 탭 + 학생 탭 2~3개로:
- 학생들이 정답을 낼 때마다 교사 리더보드 점수·순위가 실시간 갱신되는지
- 타이머가 0에 도달하면 자동으로 `ended`(→ Task 9 시상대로 넘어갈 준비)가 되는지
- 상위 3명이 강조되는지
- read_console_messages로 에러 없음 확인

- [ ] **Step 5: 커밋**

```bash
git add src/teacher/TimerBar.tsx src/teacher/Leaderboard.tsx src/App.tsx
git commit -m "feat: 교사 타이머 + 실시간 리더보드(자동 종료)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 9: 교사 — 시상대 + 학급 통계

**Files:**
- Create: `src/teacher/Podium.tsx`, `src/teacher/ClassStats.tsx`
- Modify: `src/App.tsx` (교사 ended 분기 교체)

**Interfaces:**
- Consumes: `Player`, `Room`.
- Produces:
  - `Podium({ players, onShowStats }: { players: Record<string, Player>; onShowStats: () => void })`
  - `ClassStats({ players }: { players: Record<string, Player> })` — 표현형 3:1 막대 + 유전자형 1:2:1 접기

- [ ] **Step 1: `src/teacher/Podium.tsx` 작성**

```tsx
import type { Player } from "../types";

export default function Podium(
  { players, onShowStats }: { players: Record<string, Player>; onShowStats: () => void },
) {
  const top = Object.values(players).sort((a, b) => b.score - a.score).slice(0, 3);
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <div className="card" style={{ textAlign: "center" }}>
      <h2>🏆 시상대</h2>
      {top.map((p, i) => (
        <div key={i} style={{ fontSize: 24, margin: "8px 0" }}>
          {medals[i]} <strong>{p.name}</strong> — {p.score}점
        </div>
      ))}
      {top.length === 0 && <p>참여자가 없습니다.</p>}
      <button className="btn btn-primary" style={{ marginTop: 16 }} onClick={onShowStats}>
        학급 통계 보기
      </button>
    </div>
  );
}
```

- [ ] **Step 2: `src/teacher/ClassStats.tsx` 작성**

```tsx
import { useState } from "react";
import type { Player } from "../types";

export default function ClassStats({ players }: { players: Record<string, Player> }) {
  const [showGeno, setShowGeno] = useState(false);
  const sum = Object.values(players).reduce(
    (acc, p) => {
      acc.YY += p.tally.YY; acc.Yy += p.tally.Yy; acc.yy += p.tally.yy;
      return acc;
    },
    { YY: 0, Yy: 0, yy: 0 },
  );
  const yellow = sum.YY + sum.Yy;
  const green = sum.yy;
  const total = yellow + green;
  const ratio = green ? (yellow / green).toFixed(2) : "-";
  const pct = (n: number) => (total ? Math.round((n / total) * 100) : 0);

  const Bar = ({ label, value, color }: { label: string; value: number; color: string }) => (
    <div className="row" style={{ marginBottom: 8 }}>
      <span style={{ width: 60 }}>{label}</span>
      <div className="bar" style={{ width: `${pct(value) * 3}px`, background: color, minWidth: 2 }} />
      <span>{value} ({pct(value)}%)</span>
    </div>
  );

  return (
    <div className="card">
      <h2>학급 통계</h2>
      <p>학급 전체가 깐 콩: <strong>{total}</strong>개</p>
      <h3>표현형 (목표 3:1)</h3>
      <Bar label="노랑" value={yellow} color="#fbbf24" />
      <Bar label="초록" value={green} color="#22c55e" />
      <p>실측 노랑:초록 = <strong>{ratio} : 1</strong> (이론값 3 : 1)</p>
      <p style={{ opacity: .85 }}>
        혼자서는 삐뚤빼뚤했지만 {total}개를 모으니 3:1에 수렴 = 분리의 법칙!
      </p>

      <button className="btn" onClick={() => setShowGeno((v) => !v)}>
        {showGeno ? "유전자형 접기" : "유전자형 펼치기 (YY:Yy:yy = 1:2:1)"}
      </button>
      {showGeno && (
        <div style={{ marginTop: 12 }}>
          <Bar label="YY" value={sum.YY} color="#f59e0b" />
          <Bar label="Yy" value={sum.Yy} color="#fbbf24" />
          <Bar label="yy" value={sum.yy} color="#22c55e" />
          <p>이론값 YY:Yy:yy = 1:2:1</p>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: `src/App.tsx`의 교사 ended 분기 교체**

```tsx
// import 추가
import Podium from "./teacher/Podium";
import ClassStats from "./teacher/ClassStats";
// App 상태에 통계 토글 추가
const [showStats, setShowStats] = useState(false);

// 기존 교사 ended 자리표시를 교체:
{role === "teacher" && code && room?.meta.status === "ended" && !showStats && (
  <Podium players={room.players} onShowStats={() => setShowStats(true)} />
)}
{role === "teacher" && code && room?.meta.status === "ended" && showStats && (
  <ClassStats players={room.players} />
)}
```

- [ ] **Step 4: 프리뷰로 시상대·통계 검증**

교사 탭 + 학생 탭 여러 개로 한 판을 끝까지 진행:
- 종료 시 1·2·3등 시상대 표시
- "학급 통계 보기" → 표현형 노랑:초록 막대와 실측 비율(3에 가까운 값) 표시
- "유전자형 펼치기" → YY:Yy:yy 막대 표시/접기
- read_console_messages로 에러 없음 확인

- [ ] **Step 5: 커밋**

```bash
git add src/teacher/Podium.tsx src/teacher/ClassStats.tsx src/App.tsx
git commit -m "feat: 교사 시상대 + 학급 통계(3:1 + 유전자형 접기)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 10: 배포 설정 + 보안 규칙 + README

**Files:**
- Create: `firebase.json`, `.firebaserc`, `database.rules.json`, `README.md`

**Interfaces:**
- Produces: Firebase Hosting 배포 설정, RTDB 보안 규칙, 셋업·배포·학교망 체크리스트 문서.

- [ ] **Step 1: `database.rules.json` 작성(RTDB 보안 규칙)**

```json
{
  "rules": {
    "rooms": {
      "$code": {
        ".read": true,
        ".write": true,
        "meta": {
          "status": { ".validate": "newData.isString()" },
          "timeLimitSec": { ".validate": "newData.isNumber()" }
        },
        "players": {
          "$pid": {
            "score": { ".validate": "newData.isNumber()" },
            "name": { ".validate": "newData.isString() && newData.val().length <= 20" }
          }
        }
      }
    }
  }
}
```

> 인증 없이 `/rooms` 하위 읽기/쓰기를 허용한다(익명·수업용 일회성 방). 이는 알려진 한계이며 README에 명시한다. 구조 검증만 최소로 둔다.

- [ ] **Step 2: `firebase.json` 작성**

```json
{
  "database": { "rules": "database.rules.json" },
  "hosting": {
    "public": "dist",
    "ignore": ["firebase.json", "**/.*", "**/node_modules/**"],
    "rewrites": [{ "source": "**", "destination": "/index.html" }]
  }
}
```

- [ ] **Step 3: `.firebaserc` 작성(프로젝트 별칭 자리표시)**

```json
{
  "projects": { "default": "your-firebase-project-id" }
}
```

> 실제 프로젝트 ID로 교체한다(README 셋업 단계).

- [ ] **Step 4: `README.md` 작성**

```markdown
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
```

- [ ] **Step 5: 프로덕션 빌드 확인**

```bash
npm run build
```
Expected: 타입 에러 없이 `dist/` 생성.

- [ ] **Step 6: 커밋**

```bash
git add firebase.json .firebaserc database.rules.json README.md
git commit -m "chore: Firebase Hosting 배포 설정 + RTDB 규칙 + README(셋업·학교망 체크리스트)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review 결과

**Spec coverage:**
- §1 교육목표(3:1, 1:2:1, 큰수의 법칙) → Task 2(로직) + Task 9(통계) ✓
- §3 결정사항(Firebase·90초·속도보너스 없음·번호/닉네임·유전자형 접기) → Task 1·3·5·6·9 ✓
- §4 모듈 구조(genetics/firebase/hooks/teacher/student 분리) → Task 2~9 ✓
- §5 데이터 모델(tally=유전자형) → Task 3 types + Task 7 recordDraw ✓
- §6 콩 생성·√배당 → Task 2 ✓
- §7 실시간·increment·오프라인·타이머 동기화 → Task 3(recordDraw/serverNow) + Task 4(useCountdown) ✓
- §8 화면 흐름(학생/교사 전체) → Task 5~9 ✓
- §9 채점 신뢰 트레이드오프 → Task 10 README·규칙 ✓
- §10 테스트(Vitest 분포/배당) → Task 2 ✓
- §11 배포(Hosting·규칙·허브 링크·학교망) → Task 10 ✓

**Placeholder scan:** `.firebaserc`·`.env.example`·README의 "your-…"는 사용자가 채우는 실제 자리표시자(플랜 결함 아님). 코드 스텝에 미완성 placeholder 없음. ✓

**Type consistency:** `Genotype`/`Phenotype`(genetics.ts) → firebase/GameLoop에서 일관. `recordDraw(code, playerId, genotype, correct, payout)` 시그니처가 Task 3 정의와 Task 7 호출에서 일치. `useCountdown(endsAt)`·`useRoom(code)` 반환 타입 일관. `Player.tally={YY,Yy,yy}`가 recordDraw·StageResult·ClassStats에서 동일. ✓
