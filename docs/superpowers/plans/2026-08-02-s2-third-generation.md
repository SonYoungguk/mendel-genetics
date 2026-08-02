# S2(3대) + 세대 라벨 + 대기실 설명 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 기존 2대(S1) 게임 위에 3대(S2, 자가수분) 스테이지를 얹고, 교사가 방 만들 때 세대를 고르며, 학생 대기실에 멘델 실험 설명과 게임 화면에 세대 라벨을 표시한다.

**Architecture:** `Stage = "S1" | "S2"` 타입을 도입해 순수 로직(`genetics.ts`)을 stage-aware로 확장하고, 방(meta)에 optional `stage`를 저장한다. 모든 세대 의존 값(콩 생성 확률·배당·통계 목표·라벨)은 `genetics.ts`의 `drawGenotype(stage)`·`payoutFor(pred,stage)`·`stageTargets(stage)` 한 곳에서 나온다. 기존 방(stage 없음)은 `?? "S1"`로 2대 처리(하위호환).

**Tech Stack:** React 19, Vite 8, TypeScript, Vitest 4, Firebase 12 (Realtime Database). 기존 프로젝트 확장(새 파일 없음).

## Global Constraints

- 작업 브랜치: `s2-third-generation` (이미 생성됨). 커밋은 여기서.
- `Stage = "S1" | "S2"` (S1=2대, S2=3대).
- 3대 콩 생성: 부모(2대 노란 콩) 유전자형 YY 1/3·Yy 2/3 확정 → 자가수분. 결과 유전자형 YY:Yy:yy = 3:2:1, 표현형 노랑 5/6·초록 1/6.
- 배당 `round(100/√p)`: 2대 노랑 115·초록 200 / 3대 노랑 **110**·초록 **245**. 틀리면 0.
- 통계 목표값: 2대 표현형 3:1·유전자형 1:2:1 / 3대 표현형 5:1·유전자형 3:2:1.
- 세대 라벨 문자열: 2대 = `"2대 (Yy×Yy)"`, 3대 = `"3대 (자가수분)"`.
- tally는 유전자형 `{YY,Yy,yy}` 그대로. 학생은 유전자형을 화면에서 보지 못한다(표현형만).
- 화면 표시 비율/퍼센트는 정수 또는 소수 1자리.
- 하위호환: `room.meta.stage`가 없으면 `"S1"`(2대)로 처리.
- 커밋 트레일러: `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.

---

## File Structure (모두 기존 파일 수정)

| 파일 | 변경 책임 |
|---|---|
| `src/genetics.ts` | `Stage` 타입 + `drawGenotype(stage)`·`payoutFor(pred,stage)`·`stageTargets(stage)` |
| `src/genetics.test.ts` | 기존 테스트를 stage 인자로 갱신 + S2 분포/배당/타깃 테스트 |
| `src/types.ts` | `RoomMeta`에 optional `stage?: Stage` |
| `src/firebase.ts` | `createRoom(nameMode, timeLimitSec, stage)` |
| `src/teacher/CreateRoom.tsx` | 세대 선택 버튼 |
| `src/student/StudentLobby.tsx` | 세대별 멘델 실험 설명 |
| `src/student/GameLoop.tsx` | 세대 라벨 + `drawGenotype(stage)`·`payoutFor(choice,stage)` |
| `src/teacher/Leaderboard.tsx` | 세대 라벨 |
| `src/teacher/ClassStats.tsx` | stage별 목표값·라벨 |
| `src/student/StageResult.tsx` | stage별 이론값 |
| `src/App.tsx` | `stage` 유도 + 하위 컴포넌트에 전달 |

---

## Task 1: `genetics.ts` stage-aware (TDD)

**Files:**
- Modify(전체 교체): `src/genetics.ts`
- Modify(전체 교체): `src/genetics.test.ts`

**Interfaces:**
- Produces:
  - `type Stage = "S1" | "S2"`
  - `drawGenotype(stage: Stage): Genotype`
  - `payoutFor(prediction: Phenotype, stage: Stage): number`
  - `interface StageTargets { label: string; phenoRatio: string; genoRatio: string }`
  - `stageTargets(stage: Stage): StageTargets`
  - (기존 `Genotype`, `Phenotype`, `phenotypeOf` 유지)

- [ ] **Step 1: 실패하는 테스트 작성 — `src/genetics.test.ts` 전체 교체**

```ts
import { describe, it, expect, vi } from "vitest";
import { drawGenotype, phenotypeOf, payoutFor, stageTargets } from "./genetics";
import type { Genotype } from "./genetics";

describe("phenotypeOf", () => {
  it("yy는 green, YY·Yy는 yellow", () => {
    expect(phenotypeOf("yy")).toBe("green");
    expect(phenotypeOf("YY")).toBe("yellow");
    expect(phenotypeOf("Yy")).toBe("yellow");
  });
});

describe("payoutFor", () => {
  it("2대(S1) 배당 (노랑 115, 초록 200)", () => {
    expect(payoutFor("yellow", "S1")).toBe(115);
    expect(payoutFor("green", "S1")).toBe(200);
  });
  it("3대(S2) 배당 (노랑 110, 초록 245)", () => {
    expect(payoutFor("yellow", "S2")).toBe(110);
    expect(payoutFor("green", "S2")).toBe(245);
  });
});

describe("stageTargets", () => {
  it("세대별 라벨·목표 비율", () => {
    expect(stageTargets("S1")).toEqual({ label: "2대 (Yy×Yy)", phenoRatio: "3:1", genoRatio: "1:2:1" });
    expect(stageTargets("S2")).toEqual({ label: "3대 (자가수분)", phenoRatio: "5:1", genoRatio: "3:2:1" });
  });
});

describe("drawGenotype S1 분포 (10만 회)", () => {
  const N = 100_000;
  const counts: Record<Genotype, number> = { YY: 0, Yy: 0, yy: 0 };
  for (let i = 0; i < N; i++) counts[drawGenotype("S1")]++;

  it("표현형 노랑:초록이 3:1에 수렴한다", () => {
    const green = counts.yy;
    const yellow = counts.YY + counts.Yy;
    expect(green / N).toBeGreaterThan(0.24);
    expect(green / N).toBeLessThan(0.26);
    expect(yellow / N).toBeGreaterThan(0.74);
    expect(yellow / N).toBeLessThan(0.76);
  });

  it("유전자형 YY:Yy:yy가 1:2:1에 수렴한다", () => {
    expect(counts.YY / N).toBeGreaterThan(0.24);
    expect(counts.YY / N).toBeLessThan(0.26);
    expect(counts.Yy / N).toBeGreaterThan(0.49);
    expect(counts.Yy / N).toBeLessThan(0.51);
    expect(counts.yy / N).toBeGreaterThan(0.24);
    expect(counts.yy / N).toBeLessThan(0.26);
  });
});

describe("drawGenotype S2 분포 (10만 회)", () => {
  const N = 100_000;
  const counts: Record<Genotype, number> = { YY: 0, Yy: 0, yy: 0 };
  for (let i = 0; i < N; i++) counts[drawGenotype("S2")]++;

  it("표현형 노랑:초록이 5:1에 수렴한다", () => {
    const green = counts.yy;            // 1/6 ≈ 0.1667
    const yellow = counts.YY + counts.Yy; // 5/6 ≈ 0.8333
    expect(green / N).toBeGreaterThan(0.156);
    expect(green / N).toBeLessThan(0.177);
    expect(yellow / N).toBeGreaterThan(0.823);
    expect(yellow / N).toBeLessThan(0.844);
  });

  it("유전자형 YY:Yy:yy가 3:2:1에 수렴한다", () => {
    expect(counts.YY / N).toBeGreaterThan(0.49);  // 1/2
    expect(counts.YY / N).toBeLessThan(0.51);
    expect(counts.Yy / N).toBeGreaterThan(0.323); // 1/3 ≈ 0.3333
    expect(counts.Yy / N).toBeLessThan(0.343);
    expect(counts.yy / N).toBeGreaterThan(0.156); // 1/6
    expect(counts.yy / N).toBeLessThan(0.177);
  });
});

describe("drawGenotype S1 캐노니컬라이즈 (결정적)", () => {
  it("두 대립유전자 추첨 결과를 Y-우선으로 캐노니컬라이즈한다", () => {
    const cases: Array<[number, number, Genotype]> = [
      [0.1, 0.1, "YY"],
      [0.1, 0.9, "Yy"],
      [0.9, 0.1, "Yy"],
      [0.9, 0.9, "yy"],
    ];
    for (const [first, second, expected] of cases) {
      vi.spyOn(Math, "random")
        .mockReturnValueOnce(first)
        .mockReturnValueOnce(second);
      expect(drawGenotype("S1")).toBe(expected);
      vi.restoreAllMocks();
    }
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run src/genetics.test.ts`
Expected: FAIL — `payoutFor`/`drawGenotype`가 인자 개수 불일치, `stageTargets` 미존재.

- [ ] **Step 3: `src/genetics.ts` 전체 교체**

```ts
export type Allele = "Y" | "y";
export type Genotype = "YY" | "Yy" | "yy";
export type Phenotype = "yellow" | "green";
export type Stage = "S1" | "S2";

function randomAllele(): Allele {
  return Math.random() < 0.5 ? "Y" : "y";
}

/** Yy × Yy 자손 1개 (2대). 부모 각각에서 공정한 대립유전자 1개씩 뽑아 조합. */
function drawS1(): Genotype {
  const a = randomAllele();
  const b = randomAllele();
  if (a === "Y" && b === "Y") return "YY";
  if (a === "y" && b === "y") return "yy";
  return "Yy";
}

/**
 * 3대 자손 1개. 2대에서 나온 "노란" 콩(YY 1/3, Yy 2/3)을 자가수분한 결과.
 * 결과 분포: 유전자형 YY:Yy:yy = 3:2:1, 표현형 노랑 5/6 · 초록 1/6.
 */
function drawS2(): Genotype {
  const parentIsYY = Math.random() < 1 / 3;
  if (parentIsYY) return "YY"; // YY 자가수분 → 자손 전부 YY
  return drawS1();             // Yy 자가수분 = Yy × Yy
}

export function drawGenotype(stage: Stage): Genotype {
  return stage === "S2" ? drawS2() : drawS1();
}

export function phenotypeOf(g: Genotype): Phenotype {
  return g === "yy" ? "green" : "yellow";
}

/** stage별 노랑(우성) 표현형 확률. */
function yellowProb(stage: Stage): number {
  return stage === "S2" ? 5 / 6 : 3 / 4;
}

/**
 * 배당 = round(100 / √p).
 * 2대: 노랑 p=3/4→115, 초록 p=1/4→200.
 * 3대: 노랑 p=5/6→110, 초록 p=1/6→245.
 */
export function payoutFor(prediction: Phenotype, stage: Stage): number {
  const py = yellowProb(stage);
  const p = prediction === "yellow" ? py : 1 - py;
  return Math.round(100 / Math.sqrt(p));
}

export interface StageTargets {
  /** 게임/통계 화면에 표시할 세대 라벨. */
  label: string;
  /** 표현형 목표 비율 (노랑:초록). */
  phenoRatio: string;
  /** 유전자형 목표 비율 (YY:Yy:yy). */
  genoRatio: string;
}

export function stageTargets(stage: Stage): StageTargets {
  return stage === "S2"
    ? { label: "3대 (자가수분)", phenoRatio: "5:1", genoRatio: "3:2:1" }
    : { label: "2대 (Yy×Yy)", phenoRatio: "3:1", genoRatio: "1:2:1" };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run src/genetics.test.ts`
Expected: PASS — 6개 describe 전부 통과.

- [ ] **Step 5: 커밋**

```bash
git add src/genetics.ts src/genetics.test.ts
git commit -m "feat: genetics를 stage-aware로 확장 (S2 3대 콩 생성·배당·목표값)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 2: `RoomMeta.stage` + `createRoom` 확장

**Files:**
- Modify: `src/types.ts`
- Modify: `src/firebase.ts:60-76` (`createRoom`)

**Interfaces:**
- Consumes: `Stage` from `./genetics`.
- Produces:
  - `RoomMeta`에 `stage?: Stage` (optional, 없으면 2대)
  - `createRoom(nameMode: NameMode, timeLimitSec: number, stage: Stage): Promise<string>`

- [ ] **Step 1: `src/types.ts` — RoomMeta에 stage 추가**

파일 상단 import를 추가하고 `RoomMeta`를 수정한다. 최종 `src/types.ts`:

```ts
import type { Stage } from "./genetics";

export type RoomStatus = "waiting" | "playing" | "ended";
export type NameMode = "number" | "nickname";

export interface RoomMeta {
  status: RoomStatus;
  timeLimitSec: number;
  nameMode: NameMode;
  stage?: Stage; // 없으면 2대(S1)로 처리 (하위호환)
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

- [ ] **Step 2: `src/firebase.ts` — createRoom에 stage 파라미터**

파일 상단 genetics import에 `Stage`를 추가한다. 현재:
```ts
import type { Genotype } from "./genetics";
```
로 바꾼다:
```ts
import type { Genotype, Stage } from "./genetics";
```

그리고 `createRoom`(현재 `src/firebase.ts:60-76`)을 아래로 교체한다:

```ts
export async function createRoom(
  nameMode: NameMode,
  timeLimitSec: number,
  stage: Stage,
): Promise<string> {
  let code = newCode();
  let found = false;
  for (let i = 0; i < 10; i++) {
    const snap = await get(ref(db, `rooms/${code}/meta`));
    if (!snap.exists()) { found = true; break; }
    code = newCode();
  }
  if (!found) {
    throw new Error("사용 가능한 방 코드를 찾지 못했습니다. 다시 시도하세요.");
  }
  const meta: RoomMeta = {
    status: "waiting", timeLimitSec, nameMode, stage, startedAt: null, endsAt: null,
  };
  await set(ref(db, `rooms/${code}/meta`), meta);
  return code;
}
```

- [ ] **Step 3: 타입체크 확인 (일부러 실패 확인)**

Run: `npx tsc -b`
Expected: FAIL — `CreateRoom.tsx`가 아직 `createRoom(nameMode, timeLimitSec)`로 2개 인자만 넘겨 인자 개수 불일치. (다음 태스크에서 수정) 이 실패는 예상된 것이며, 이 태스크 커밋 시점엔 아래 Step 4로 임시 확인만 한다.

- [ ] **Step 4: 이 태스크 범위만 타입 확인**

`git stash` 없이 진행하되, 타입 오류가 `CreateRoom.tsx`의 createRoom 호출 1곳뿐인지 확인한다:

Run: `npx tsc -b 2>&1 | grep -c "error TS"`
Expected: `1` (CreateRoom.tsx의 createRoom 호출 인자 부족 1건). 다른 오류가 있으면 이 태스크에서 도입한 회귀이므로 고친다.

- [ ] **Step 5: 커밋**

```bash
git add src/types.ts src/firebase.ts
git commit -m "feat: RoomMeta.stage(optional) + createRoom에 stage 파라미터

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 3: 교사 세대 선택 (`CreateRoom`)

**Files:**
- Modify(전체 교체): `src/teacher/CreateRoom.tsx`

**Interfaces:**
- Consumes: `createRoom(nameMode, timeLimitSec, stage)` from `../firebase`; `Stage` from `../genetics`.
- Produces: 세대 선택 UI, `createRoom`에 stage 전달. (props `onCreated`는 그대로)

- [ ] **Step 1: `src/teacher/CreateRoom.tsx` 전체 교체**

```tsx
import { useState } from "react";
import { createRoom } from "../firebase";
import type { NameMode } from "../types";
import type { Stage } from "../genetics";

export default function CreateRoom({ onCreated }: { onCreated: (code: string) => void }) {
  const [stage, setStage] = useState<Stage>("S1");
  const [nameMode, setNameMode] = useState<NameMode>("number");
  const [timeLimitSec, setTimeLimitSec] = useState(90);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    setBusy(true);
    setError("");
    try {
      const code = await createRoom(nameMode, timeLimitSec, stage);
      onCreated(code);
    } catch (err) {
      console.error(err);
      setError("방을 만들지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>방 만들기</h2>
      <p>세대</p>
      <div className="row">
        <button className={`btn ${stage === "S1" ? "btn-primary" : ""}`}
          onClick={() => setStage("S1")}>2대 (Yy×Yy)</button>
        <button className={`btn ${stage === "S2" ? "btn-primary" : ""}`}
          onClick={() => setStage("S2")}>3대 (자가수분)</button>
      </div>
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
      {error && <p style={{ color: "#f87171" }}>{error}</p>}
      <div style={{ marginTop: 20 }}>
        <button className="btn btn-primary" disabled={busy} onClick={create}>
          {busy ? "생성 중…" : "방 만들기"}
        </button>
      </div>
    </div>
  );
}
```

- [ ] **Step 2: 타입체크 + 빌드**

Run: `npx tsc -b && npm run build`
Expected: 오류 0 (Task 2에서 남았던 인자 불일치 해소).

- [ ] **Step 3: 브라우저 렌더 확인**

`.env`에 실제 Firebase 값이 있으므로 실제 방 생성이 가능하다. `npm run dev`로 띄우고 교사 모드 → 방 만들기 화면에서:
- `[2대 (Yy×Yy)]` / `[3대 (자가수분)]` 버튼이 보이고 선택 시 하이라이트 전환되는지
- 콘솔 에러 없는지 (read_console_messages)

- [ ] **Step 4: 커밋**

```bash
git add src/teacher/CreateRoom.tsx
git commit -m "feat: 교사 방 만들기에 세대(2대/3대) 선택 추가

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 4: 학생 — 대기실 설명 + 게임 세대 라벨/로직

**Files:**
- Modify(전체 교체): `src/student/StudentLobby.tsx`
- Modify(전체 교체): `src/student/GameLoop.tsx`
- Modify: `src/App.tsx` (stage 유도 + StudentLobby/GameLoop에 전달)

**Interfaces:**
- Consumes: `drawGenotype(stage)`, `payoutFor(pred, stage)`, `stageTargets(stage)` from `../genetics`; `Stage` from `../genetics`.
- Produces:
  - `StudentLobby({ name, stage }: { name: string; stage: Stage })`
  - `GameLoop({ code, playerId, endsAt, me, stage }: { code: string; playerId: string; endsAt: number | null; me: Player | undefined; stage: Stage })`

- [ ] **Step 1: `src/student/StudentLobby.tsx` 전체 교체**

```tsx
import type { Stage } from "../genetics";

const EXPLANATIONS: Record<Stage, string> = {
  S1: "멘델은 순종 노랑(YY)과 순종 초록(yy)을 교배해 잡종 1대(Yy)를 얻고, 그 잡종끼리 다시 교배했어요. 노랑이 우성이라 초록이 숨어 있다가 다시 나타나요. 다음에 나올 콩의 색을 예측해 보세요! 이론값 노랑:초록 = 3:1",
  S2: "2대에서 나온 노란 콩을 자가수분했어요. 그 노란 콩은 유전자형이 YY일 수도, Yy일 수도 있어요. 그래서 초록이 더 드물게 나와요. 다음에 나올 콩의 색을 예측해 보세요! 이론값 노랑:초록 = 5:1",
};

export default function StudentLobby({ name, stage }: { name: string; stage: Stage }) {
  return (
    <div className="card">
      <h2>대기실</h2>
      <p><strong>{name}</strong> 님, 준비 완료!</p>
      <div style={{ background: "#0f172a", borderRadius: 12, padding: 16, marginTop: 12 }}>
        <p style={{ margin: 0, lineHeight: 1.7 }}>{EXPLANATIONS[stage]}</p>
      </div>
      <p style={{ marginTop: 12 }}>교사가 게임을 시작할 때까지 기다리세요…</p>
    </div>
  );
}
```

- [ ] **Step 2: `src/student/GameLoop.tsx` 전체 교체**

```tsx
import { useEffect, useRef, useState } from "react";
import { drawGenotype, phenotypeOf, payoutFor, stageTargets } from "../genetics";
import type { Genotype, Phenotype, Stage } from "../genetics";
import { recordDraw } from "../firebase";
import { useCountdown } from "../hooks/useCountdown";
import BeanCard from "./BeanCard";
import type { Player } from "../types";

export default function GameLoop(
  { code, playerId, endsAt, me, stage }:
  { code: string; playerId: string; endsAt: number | null; me: Player | undefined; stage: Stage },
) {
  const remaining = useCountdown(endsAt);
  const [genotype, setGenotype] = useState<Genotype>(() => drawGenotype(stage));
  const [revealed, setRevealed] = useState(false);
  const [gain, setGain] = useState<number | null>(null);
  const lockRef = useRef(false);
  const timerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timerRef.current) clearTimeout(timerRef.current);
  }, []);

  const timeUp = remaining <= 0;

  function predict(choice: Phenotype) {
    if (revealed || timeUp || lockRef.current) return;
    lockRef.current = true;
    const actual = phenotypeOf(genotype);
    const correct = actual === choice;
    const payout = correct ? payoutFor(choice, stage) : 0;
    setRevealed(true);
    setGain(payout);
    void recordDraw(code, playerId, genotype, correct, payout);
    timerRef.current = setTimeout(() => {
      setGenotype(drawGenotype(stage));
      setRevealed(false);
      setGain(null);
      lockRef.current = false;
    }, 700);
  }

  if (timeUp) return null; // 상위(App)가 status/시간에 따라 StageResult로 전환

  return (
    <div className="card" style={{ textAlign: "center" }}>
      <div className="row" style={{ justifyContent: "space-between" }}>
        <span>⏱ {remaining}s</span>
        <strong>{stageTargets(stage).label}</strong>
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

- [ ] **Step 3: `src/App.tsx` — stage 유도 + 전달**

`const remaining = useCountdown(room?.meta.endsAt ?? null);` (현재 `src/App.tsx:37`) 바로 다음 줄에 stage 유도를 추가한다:

```tsx
  const remaining = useCountdown(room?.meta.endsAt ?? null);
  const stage = room?.meta.stage ?? "S1";
```

그리고 student 브랜치의 `StudentLobby`·`GameLoop` 사용처(현재 `src/App.tsx:132-143`)에 `stage`를 넘긴다:

```tsx
      {role === "student" && code && playerId && room?.meta.status === "waiting" && (
        <StudentLobby name={room.players[playerId]?.name ?? ""} stage={stage} />
      )}
      {role === "student" && code && playerId && room?.meta.status === "playing" &&
        !(room.meta.endsAt !== null && remaining <= 0) && (
        <GameLoop
          code={code}
          playerId={playerId}
          endsAt={room.meta.endsAt}
          me={room.players[playerId]}
          stage={stage}
        />
      )}
```

- [ ] **Step 4: 타입체크 + 빌드**

Run: `npx tsc -b && npm run build`
Expected: 오류 0. (`stage`는 StudentLobby/GameLoop가 사용하므로 noUnusedLocals 통과.)

- [ ] **Step 5: 브라우저 확인**

`npm run dev`로, 교사 탭에서 3대 방을 만들고(다른 브라우저/포트로 학생 접속), 학생 대기실에 3대 설명이, 게임 시작 후 화면 상단에 "3대 (자가수분)" 라벨이 보이는지 확인. (localStorage 공유 회피 위해 학생은 다른 포트/브라우저.) 콘솔 에러 없는지 확인.

- [ ] **Step 6: 커밋**

```bash
git add src/student/StudentLobby.tsx src/student/GameLoop.tsx src/App.tsx
git commit -m "feat: 학생 대기실 멘델 설명 + 게임 세대 라벨/stage 로직

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 5: 교사 라벨 + stage별 통계 + 학생 결과

**Files:**
- Modify(전체 교체): `src/teacher/Leaderboard.tsx`
- Modify(전체 교체): `src/teacher/ClassStats.tsx`
- Modify(전체 교체): `src/student/StageResult.tsx`
- Modify: `src/App.tsx` (Leaderboard/ClassStats/StageResult에 stage 전달)

**Interfaces:**
- Consumes: `stageTargets(stage)` from `../genetics`; `Stage` from `../genetics`; App의 `stage` (Task 4에서 유도됨).
- Produces:
  - `Leaderboard({ code, players, endsAt, timeLimitSec, stage })`
  - `ClassStats({ players, stage })`
  - `StageResult({ me, stage })`

- [ ] **Step 1: `src/teacher/Leaderboard.tsx` 전체 교체**

```tsx
import { useEffect } from "react";
import { useCountdown } from "../hooks/useCountdown";
import { endGame } from "../firebase";
import { stageTargets } from "../genetics";
import type { Stage } from "../genetics";
import TimerBar from "./TimerBar";
import type { Player } from "../types";

export default function Leaderboard(
  { code, players, endsAt, timeLimitSec, stage }:
  { code: string; players: Record<string, Player>; endsAt: number | null; timeLimitSec: number; stage: Stage },
) {
  const remaining = useCountdown(endsAt);

  useEffect(() => {
    if (endsAt !== null && remaining <= 0) {
      void endGame(code);
    }
  }, [remaining, endsAt, code]);

  const ranked = Object.entries(players)
    .sort((a, b) => b[1].score - a[1].score);

  return (
    <div className="card">
      <div className="row" style={{ justifyContent: "space-between" }}>
        <strong>방 {code}</strong>
        <span>{stageTargets(stage).label}</span>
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

- [ ] **Step 2: `src/teacher/ClassStats.tsx` 전체 교체**

```tsx
import { useState } from "react";
import { stageTargets } from "../genetics";
import type { Stage } from "../genetics";
import type { Player } from "../types";

export default function ClassStats({ players, stage }: { players: Record<string, Player>; stage: Stage }) {
  const t = stageTargets(stage);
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
  const ratio = green ? (yellow / green).toFixed(1) : "-";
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
      <h2>학급 통계 — {t.label}</h2>
      <p>학급 전체가 깐 콩: <strong>{total}</strong>개</p>
      <h3>표현형 (목표 {t.phenoRatio})</h3>
      <Bar label="노랑" value={yellow} color="#fbbf24" />
      <Bar label="초록" value={green} color="#22c55e" />
      <p>실측 노랑:초록 = <strong>{ratio} : 1</strong> (이론값 {t.phenoRatio})</p>
      <p style={{ opacity: .85 }}>
        혼자서는 삐뚤빼뚤했지만 {total}개를 모으니 {t.phenoRatio}에 수렴 = 분리의 법칙!
      </p>

      <button className="btn" onClick={() => setShowGeno((v) => !v)}>
        {showGeno ? "유전자형 접기" : `유전자형 펼치기 (YY:Yy:yy = ${t.genoRatio})`}
      </button>
      {showGeno && (
        <div style={{ marginTop: 12 }}>
          <Bar label="YY" value={sum.YY} color="#f59e0b" />
          <Bar label="Yy" value={sum.Yy} color="#fbbf24" />
          <Bar label="yy" value={sum.yy} color="#22c55e" />
          <p>이론값 YY:Yy:yy = {t.genoRatio}</p>
        </div>
      )}
    </div>
  );
}
```

- [ ] **Step 3: `src/student/StageResult.tsx` 전체 교체**

```tsx
import { stageTargets } from "../genetics";
import type { Stage } from "../genetics";
import type { Player } from "../types";

export default function StageResult({ me, stage }: { me: Player | undefined; stage: Stage }) {
  const t = stageTargets(stage);
  const yellow = (me?.tally.YY ?? 0) + (me?.tally.Yy ?? 0);
  const green = me?.tally.yy ?? 0;
  const total = yellow + green;
  const yPct = total ? Math.round((yellow / total) * 100) : 0;
  const gPct = total ? 100 - yPct : 0;
  return (
    <div className="card">
      <h2>내 결과 — {t.label}</h2>
      <p>최종 점수: <strong>{me?.score ?? 0}</strong></p>
      <p>나는 노랑 <strong>{yellow}</strong> : 초록 <strong>{green}</strong></p>
      <div className="row"><div className="bar" style={{ width: `${yPct * 2}px`, background: "#fbbf24" }} /> <span>{yPct}%</span></div>
      <div className="row"><div className="bar" style={{ width: `${gPct * 2}px`, background: "#22c55e" }} /> <span>{gPct}%</span></div>
      <p style={{ opacity: .8 }}>혼자서는 {t.phenoRatio}이 아닐 수 있어요. 학급 전체를 모으면 {t.phenoRatio}에 가까워집니다!</p>
    </div>
  );
}
```

- [ ] **Step 4: `src/App.tsx` — Leaderboard/ClassStats/StageResult에 stage 전달**

teacher `Leaderboard`(현재 `src/App.tsx:108-115`), `ClassStats`(현재 `119-121`), student `StageResult`(현재 `144-148`)에 `stage`를 추가한다. `stage`는 Task 4에서 이미 App에 유도돼 있다.

```tsx
      {role === "teacher" && code && room?.meta.status === "playing" && (
        <Leaderboard
          code={code}
          players={room.players}
          endsAt={room.meta.endsAt}
          timeLimitSec={room.meta.timeLimitSec}
          stage={stage}
        />
      )}
```
```tsx
      {role === "teacher" && code && room?.meta.status === "ended" && showStats && (
        <ClassStats players={room.players} stage={stage} />
      )}
```
```tsx
      {role === "student" && code && playerId &&
        (room?.meta.status === "ended" ||
         (room?.meta.status === "playing" && room.meta.endsAt !== null && remaining <= 0)) && (
        <StageResult me={room.players[playerId]} stage={stage} />
      )}
```

- [ ] **Step 5: 타입체크 + 빌드 + 전체 테스트**

Run: `npx tsc -b && npm run build && npx vitest run`
Expected: 오류 0, 테스트 전부 통과.

- [ ] **Step 6: 브라우저 확인**

3대 방으로 한 게임을 끝까지 진행해 (교사/학생 다른 포트):
- 리더보드 상단 "3대 (자가수분)" 라벨
- 학급 통계 "표현형 (목표 5:1)", "이론값 5:1", 유전자형 펼치기 "YY:Yy:yy = 3:2:1"
- 학생 결과 "내 결과 — 3대 (자가수분)", 이론값 5:1
- 콘솔 에러 없음

- [ ] **Step 7: 커밋**

```bash
git add src/teacher/Leaderboard.tsx src/teacher/ClassStats.tsx src/student/StageResult.tsx src/App.tsx
git commit -m "feat: 교사 라벨 + stage별 학급통계(5:1·3:2:1) + 학생 결과 세대 반영

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review 결과

**Spec coverage:**
- §2 방별 세대 선택 → Task 2(meta.stage)·Task 3(CreateRoom) ✓
- §3 3대 콩 생성(3:2:1, 5/6·1/6)·배당(110/245) → Task 1 ✓
- §4 아키텍처(Stage 타입, stage-aware, 하위호환 `?? "S1"`) → Task 1·2·4(App stage 유도) ✓
- §5.1 교사 세대 선택·라벨·stage별 통계(5:1·3:2:1) → Task 3·5 ✓
- §5.2 학생 대기실 설명·게임 라벨·결과 이론값 → Task 4·5 ✓
- §6 테스트(S2 분포·배당·타깃) → Task 1 ✓

**Placeholder scan:** 코드 스텝에 미완성 placeholder 없음. `RoomMeta.stage`는 하위호환 위해 의도적 optional. ✓

**Type consistency:** `Stage`(genetics)를 types·firebase·모든 컴포넌트가 동일 import. `drawGenotype(stage)`·`payoutFor(pred,stage)`·`stageTargets(stage)` 시그니처가 Task 1 정의와 Task 4·5 호출에서 일치. `stageTargets` 반환 `{label,phenoRatio,genoRatio}`가 ClassStats·StageResult·Leaderboard·GameLoop에서 동일 사용. App의 `stage = room?.meta.stage ?? "S1"`가 Task 4에서 도입돼 Task 5가 재사용. ✓
