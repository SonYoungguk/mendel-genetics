# 3대(F₃) → 잡종 1대(F₁) 교체 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 현재 브랜치의 3대(F₃, 자가수분, 5:1) 스테이지를 **잡종 1대(F₁, 항상 노랑, 우열의 원리)** 로 교체해, 잡종 1대(F₁)와 잡종 2대(F₂, 3:1) 두 스테이지로 만든다.

**Architecture:** 내부 `Stage = "S1"|"S2"`는 그대로 두되 의미를 재정의한다 — **S1 = 잡종 2대(F₂, 3:1)**(하위호환 기본), **S2 = 잡종 1대(F₁, 항상 노랑)**. `genetics.ts`의 `drawGenotype("S2")`를 항상 `Yy` 반환으로 바꾸고, `payoutFor`/`stageTargets`를 F₁에 맞게 갱신하며 `lawName`을 추가한다. 라벨·설명·통계 문구는 컴포넌트에서 stage별로 표시한다.

**Tech Stack:** React 19, Vite 8, TypeScript, Vitest 4, Firebase 12. 기존 파일 수정만(새 파일 없음).

## Global Constraints

- 작업 브랜치: `s2-third-generation` (이미 생성·PR #2 열림). 커밋은 여기서.
- 내부 id 의미: **S1 = 잡종 2대(F₂)**, **S2 = 잡종 1대(F₁)**. 무 stage → S1(하위호환). 사람이 보는 건 `stageTargets(stage).label`뿐.
- 잡종 1대(F₁, S2): `drawGenotype("S2")`는 항상 `"Yy"`(순종 YY×yy 자손은 반드시 Yy). 표현형 항상 노랑.
- 배당 `round(100/√p)`: F₂(S1) 노랑 115·초록 200 (불변). F₁(S2) 노랑 p=1→**100**, 초록 p=0 → 가드로 **0**(초록은 정답이 될 수 없음).
- `stageTargets` 정확한 값:
  - S1(F₂) = `{ label:"잡종 2대 (F₂)", phenoRatio:"3:1", genoRatio:"1:2:1", lawName:"분리의 법칙" }`
  - S2(F₁) = `{ label:"잡종 1대 (F₁)", phenoRatio:"전부 노랑", genoRatio:"0:1:0", lawName:"우열의 원리" }`
- 화면 표기·교사 버튼 순서: "잡종 1대 → 잡종 2대". CreateRoom 기본 선택 = 잡종 1대(S2).
- tally는 유전자형 `{YY,Yy,yy}` 그대로. 학생은 유전자형을 화면에서 보지 못한다(표현형만).
- 표시 비율/퍼센트는 정수 또는 소수 1자리. 0 나눗셈 가드 유지.
- 커밋 트레일러: `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.

---

## File Structure (모두 기존 파일 수정)

| 파일 | 변경 |
|---|---|
| `src/genetics.ts` | `drawGenotype("S2")`→항상 Yy; `yellowProb("S2")`=1 + p≤0 가드; `stageTargets`에 `lawName` + F₁/F₂ 값 갱신 |
| `src/genetics.test.ts` | S2 분포 테스트를 F₁(항상 Yy·노랑)로 교체; payout/stageTargets 갱신 |
| `src/teacher/CreateRoom.tsx` | 버튼 라벨/순서(잡종1대→잡종2대), 기본 선택 S2 |
| `src/student/StudentLobby.tsx` | S2 설명을 F₁(우열의 원리) 문구로 교체 |
| `src/student/StageResult.tsx` | 세대별 요약 문구 (F₁/F₂) |
| `src/teacher/ClassStats.tsx` | 세대별 측정 표시·요약(lawName), F₁ "전부 노랑" |
| (변경 없음) `Leaderboard`/`Podium`/`GameLoop`/`App` | 라벨은 `stageTargets`에서 오므로 코드 변경 없이 문자열만 바뀜 |

---

## Task 1: `genetics.ts` — F₁ 로직 + 테스트 (TDD)

**Files:**
- Modify(전체 교체): `src/genetics.ts`
- Modify(전체 교체): `src/genetics.test.ts`

**Interfaces:**
- Produces:
  - `drawGenotype("S2")` → 항상 `"Yy"` (S1은 기존 3:1 유지)
  - `payoutFor("yellow","S2")` = 100, `payoutFor("green","S2")` = 0
  - `stageTargets`가 `{ label, phenoRatio, genoRatio, lawName }` 반환 (위 Global Constraints 값)
  - (기존 `Genotype`, `Phenotype`, `Stage`, `phenotypeOf` 유지)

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
  it("잡종 2대(S1) 배당 (노랑 115, 초록 200)", () => {
    expect(payoutFor("yellow", "S1")).toBe(115);
    expect(payoutFor("green", "S1")).toBe(200);
  });
  it("잡종 1대(S2)는 노랑 100 고정, 초록은 0 (불가능한 예측)", () => {
    expect(payoutFor("yellow", "S2")).toBe(100);
    expect(payoutFor("green", "S2")).toBe(0);
  });
});

describe("stageTargets", () => {
  it("세대별 라벨·목표·법칙", () => {
    expect(stageTargets("S1")).toEqual({
      label: "잡종 2대 (F₂)", phenoRatio: "3:1", genoRatio: "1:2:1", lawName: "분리의 법칙",
    });
    expect(stageTargets("S2")).toEqual({
      label: "잡종 1대 (F₁)", phenoRatio: "전부 노랑", genoRatio: "0:1:0", lawName: "우열의 원리",
    });
  });
});

describe("drawGenotype S2 (잡종 1대) — 항상 Yy·전부 노랑", () => {
  it("항상 Yy를 반환하고 표현형은 전부 노랑이다", () => {
    for (let i = 0; i < 1000; i++) {
      const g = drawGenotype("S2");
      expect(g).toBe("Yy");
      expect(phenotypeOf(g)).toBe("yellow");
    }
  });
});

describe("drawGenotype S1 (잡종 2대) 분포 (10만 회)", () => {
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
Expected: FAIL — S2가 아직 3:2:1/5:1을 생성하고, `payoutFor("yellow","S2")`가 110, `stageTargets`에 `lawName` 없음.

- [ ] **Step 3: `src/genetics.ts` 전체 교체**

```ts
export type Allele = "Y" | "y";
export type Genotype = "YY" | "Yy" | "yy";
export type Phenotype = "yellow" | "green";
export type Stage = "S1" | "S2";
// 내부 id: S1 = 잡종 2대(F₂, 3:1), S2 = 잡종 1대(F₁, 항상 노랑).
// 하위호환(무 stage → S1)을 위해 S1이 기본 의미를 유지한다. 사람이 보는 건 stageTargets.label뿐.

function randomAllele(): Allele {
  return Math.random() < 0.5 ? "Y" : "y";
}

/** 잡종 2대(F₂) 자손 1개: Yy × Yy. 부모 각각에서 공정한 대립유전자 1개씩 뽑아 조합. */
function drawS1(): Genotype {
  const a = randomAllele();
  const b = randomAllele();
  if (a === "Y" && b === "Y") return "YY";
  if (a === "y" && b === "y") return "yy";
  return "Yy";
}

export function drawGenotype(stage: Stage): Genotype {
  // 잡종 1대(F₁): 순종 노랑(YY) × 순종 초록(yy) → 자손은 반드시 Yy(전부 노랑).
  if (stage === "S2") return "Yy";
  return drawS1();
}

export function phenotypeOf(g: Genotype): Phenotype {
  return g === "yy" ? "green" : "yellow";
}

/** stage별 노랑(우성) 표현형 확률. 잡종 1대(F₁)는 항상 노랑 → 1. */
function yellowProb(stage: Stage): number {
  return stage === "S2" ? 1 : 3 / 4;
}

/**
 * 배당 = round(100 / √p).
 * 잡종 2대(F₂): 노랑 p=3/4→115, 초록 p=1/4→200.
 * 잡종 1대(F₁): 노랑 p=1→100. 초록은 절대 나오지 않음(p=0) → 가드로 0.
 */
export function payoutFor(prediction: Phenotype, stage: Stage): number {
  const py = yellowProb(stage);
  const p = prediction === "yellow" ? py : 1 - py;
  if (p <= 0) return 0; // 불가능한 예측(F₁의 초록)에는 배당 없음
  return Math.round(100 / Math.sqrt(p));
}

export interface StageTargets {
  /** 게임/통계 화면에 표시할 세대 라벨. */
  label: string;
  /** 표현형 목표 (노랑:초록). */
  phenoRatio: string;
  /** 유전자형 목표 (YY:Yy:yy). */
  genoRatio: string;
  /** 이 스테이지가 보여주는 법칙. */
  lawName: string;
}

export function stageTargets(stage: Stage): StageTargets {
  return stage === "S2"
    ? { label: "잡종 1대 (F₁)", phenoRatio: "전부 노랑", genoRatio: "0:1:0", lawName: "우열의 원리" }
    : { label: "잡종 2대 (F₂)", phenoRatio: "3:1", genoRatio: "1:2:1", lawName: "분리의 법칙" };
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run src/genetics.test.ts`
Expected: PASS — 6개 describe 전부 통과.

- [ ] **Step 5: 커밋**

```bash
git add src/genetics.ts src/genetics.test.ts
git commit -m "feat: S2를 잡종 1대(F₁, 항상 노랑)로 전환 + lawName 추가

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 2: UI 문구·라벨 F₁ 반영

**Files:**
- Modify(전체 교체): `src/teacher/CreateRoom.tsx`
- Modify(전체 교체): `src/student/StudentLobby.tsx`
- Modify(전체 교체): `src/student/StageResult.tsx`
- Modify(전체 교체): `src/teacher/ClassStats.tsx`

**Interfaces:**
- Consumes: `stageTargets(stage)` (이제 `{label, phenoRatio, genoRatio, lawName}`), `createRoom(nameMode, timeLimitSec, stage)`, `Stage`.
- Produces: 교사/학생 화면이 F₁(잡종 1대)·F₂(잡종 2대) 문구를 표시.

- [ ] **Step 1: `src/teacher/CreateRoom.tsx` 전체 교체** (버튼 라벨/순서, 기본 선택 S2)

```tsx
import { useState } from "react";
import { createRoom } from "../firebase";
import type { NameMode } from "../types";
import type { Stage } from "../genetics";

export default function CreateRoom({ onCreated }: { onCreated: (code: string) => void }) {
  const [stage, setStage] = useState<Stage>("S2"); // 기본: 잡종 1대(F₁)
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
        <button className={`btn ${stage === "S2" ? "btn-primary" : ""}`}
          onClick={() => setStage("S2")}>잡종 1대 (F₁)</button>
        <button className={`btn ${stage === "S1" ? "btn-primary" : ""}`}
          onClick={() => setStage("S1")}>잡종 2대 (F₂)</button>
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

- [ ] **Step 2: `src/student/StudentLobby.tsx` 전체 교체** (S2 = F₁ 설명)

```tsx
import type { Stage } from "../genetics";

const EXPLANATIONS: Record<Stage, string> = {
  S1: "멘델은 순종 노랑(YY)과 순종 초록(yy)을 교배해 잡종 1대(Yy)를 얻고, 그 잡종끼리 다시 교배했어요. 노랑이 우성이라 초록이 숨어 있다가 다시 나타나요. 다음에 나올 콩의 색을 예측해 보세요! 이론값 노랑:초록 = 3:1",
  S2: "순종 노랑(YY)과 순종 초록(yy)을 교배했어요. 자손(잡종 1대)은 전부 노랑! 초록이 사라졌죠 = 우열의 원리. 다음에 나올 콩의 색을 예측해 보세요! 이론값: 전부 노랑 (초록 없음)",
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

- [ ] **Step 3: `src/student/StageResult.tsx` 전체 교체** (세대별 요약)

```tsx
import { stageTargets } from "../genetics";
import type { Stage } from "../genetics";
import type { Player } from "../types";

const RESULT_NOTES: Record<Stage, string> = {
  S1: "혼자서는 3:1이 아닐 수 있어요. 학급 전체를 모으면 3:1에 가까워집니다!",
  S2: "잡종 1대는 전부 노랑! 초록(열성)이 숨었어요 = 우열의 원리",
};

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
      <p style={{ opacity: .8 }}>{RESULT_NOTES[stage]}</p>
    </div>
  );
}
```

- [ ] **Step 4: `src/teacher/ClassStats.tsx` 전체 교체** (세대별 측정·요약)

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
      {green > 0 ? (
        <p>실측 노랑:초록 = <strong>{ratio} : 1</strong> (이론값 {t.phenoRatio})</p>
      ) : (
        <p>실측: <strong>전부 노랑</strong> (초록 0개) — 이론값 {t.phenoRatio}</p>
      )}
      <p style={{ opacity: .85 }}>
        {stage === "S2"
          ? `${total}개를 모아도 전부 노랑! 초록(열성)이 숨었어요 = ${t.lawName}`
          : `혼자서는 삐뚤빼뚤했지만 ${total}개를 모으니 ${t.phenoRatio}에 수렴 = ${t.lawName}`}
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

- [ ] **Step 5: 타입체크 + 빌드 + 테스트**

Run: `npx tsc -b && npm run build && npx vitest run`
Expected: 오류 0, 테스트 전부 통과.

- [ ] **Step 6: 브라우저 라이브 확인**

`.env`에 실제 Firebase 있음. 교사/학생을 **다른 포트**로 띄운다(localStorage가 origin별이므로, 예: 학생은 `npm run dev -- --port 5201`). 확인:
- 교사 방 만들기: `[잡종 1대 (F₁)]`/`[잡종 2대 (F₂)]` 버튼, 기본 선택 = 잡종 1대.
- 잡종 1대 게임: 학생 대기실 "…전부 노랑! …우열의 원리…" 설명; 게임 상단 라벨 "잡종 1대 (F₁)"; 예측하면 **항상 노랑** 공개; 결과 "잡종 1대는 전부 노랑! …우열의 원리"; 교사 통계 "표현형 (목표 전부 노랑)", "실측: 전부 노랑 (초록 0개)", 요약 "…우열의 원리", 유전자형 "YY:Yy:yy = 0:1:0".
- 회귀: 잡종 2대(F₂) 게임은 여전히 3:1 예측·"분리의 법칙" 표시.
- 콘솔 에러 없음.

- [ ] **Step 7: 커밋**

```bash
git add src/teacher/CreateRoom.tsx src/student/StudentLobby.tsx src/student/StageResult.tsx src/teacher/ClassStats.tsx
git commit -m "feat: UI를 잡종 1대(F₁)/잡종 2대(F₂) 문구로 갱신

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review 결과

**Spec coverage:**
- §2 결정(3대 제거, F₁+F₂, 내부 id S1=F₂/S2=F₁, F₁ 배당 100, 기본 F₁, lawName) → Task 1(로직·stageTargets·배당)·Task 2(CreateRoom 기본/라벨) ✓
- §3 유전 로직(항상 Yy, yellowProb=1+가드, stageTargets 값) → Task 1 ✓
- §4.1 교사(버튼 라벨/순서/기본), 4.2 학생(대기실 F₁ 설명·결과 문구), 4.3 통계(전부 노랑·lawName·유전자형) → Task 2 ✓
- §6 테스트(F₁ 항상 Yy, payout 100, stageTargets) → Task 1 ✓
- Leaderboard/Podium/GameLoop/App은 stageTargets.label만 소비 → 코드 변경 불필요(문자열 자동 반영), 계획에 명시 ✓

**Placeholder scan:** 코드 스텝에 미완성 placeholder 없음. ✓

**Type consistency:** `stageTargets` 반환에 `lawName` 추가 — Task 1에서 인터페이스·구현·테스트 모두 반영, Task 2의 ClassStats가 `t.lawName` 사용. `payoutFor("green","S2")`=0(가드)은 Task 1 구현·테스트 일치. `drawGenotype("S2")`="Yy"는 GameLoop(변경 없음)이 이미 stage 인자로 호출하므로 자동 적용. CreateRoom 기본 `useState<Stage>("S2")` 일관. ✓
