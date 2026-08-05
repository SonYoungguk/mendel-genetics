# 힌트(대립유전자 공개) + 시작 전 안내 Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** 매 판 콩의 대립유전자 1개를 힌트로 공개해 학생이 판단하고 색을 고르게 하고, 게임 시작 전 학생·교사 대기실 양쪽에 규칙·힌트 읽는 법·점수를 명확히 안내한다.

**Architecture:** 순수 함수 `revealAllele(genotype)`을 `genetics.ts`에 추가해 콩 자신에게서 힌트를 뽑는다(거짓 정보 없음, 생성 분포 불변). `GameLoop`은 콩과 힌트를 **한 덩어리 상태**로 묶어 렌더마다 힌트가 흔들리지 않게 한다. 안내는 `GameGuide` 컴포넌트 하나로 만들어 학생 대기실과 교사 대기실이 공유한다.

**Tech Stack:** React 19, Vite 8, TypeScript, Vitest 4, Firebase 12. 기존 파일 수정 + 컴포넌트 1개 신규.

## Global Constraints

- 작업 브랜치: `s2-third-generation` (PR #2 열림). 커밋은 여기서.
- 힌트는 **그 콩이 실제로 가진** 두 대립유전자 중 하나를 균등 확률로 공개한다: `YY`→항상 `Y`, `yy`→항상 `y`, `Yy`→`Y`/`y` 각 50%. 절대 실제와 모순되면 안 된다.
- **배당표 변경 없음**: `payoutFor`는 그대로 (잡종 2대 노랑 115·초록 200 / 잡종 1대 노랑 100·초록 0). 힌트에 따라 재계산하지 않는다.
- **콩 생성 확률·tally·학급 통계·리더보드·시상대·Firebase 스키마 변경 없음.**
- 힌트는 콩을 뽑을 때 **함께 한 번만** 생성해 상태에 보관한다. 렌더 중에 `revealAllele`을 호출하면 안 된다(매 렌더 값이 바뀜).
- 전체 유전자형은 계속 비공개. 학생에게 보이는 건 **대립유전자 1개뿐**.
- 안내(`GameGuide`)는 **학생 대기실과 교사 대기실 양쪽**에 같은 컴포넌트로 표시한다(교사가 칠판에 띄워 읽어주는 용도).
- 내부 id: `S1` = 잡종 2대(F₂), `S2` = 잡종 1대(F₁).
- 커밋 트레일러: `Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>`.

---

## File Structure

| 파일 | 변경 |
|---|---|
| `src/genetics.ts` | `revealAllele(genotype: Genotype): Allele` 추가 |
| `src/genetics.test.ts` | `revealAllele` 분포·경계·일관성 테스트 추가 |
| `src/student/GameLoop.tsx` | 콩+힌트 묶음 상태, 힌트 칩 표시, 버튼에 배당 표시 |
| `src/shared/GameGuide.tsx` | **신규** — stage별 게임 방법 안내(학생·교사 공용) |
| `src/student/StudentLobby.tsx` | `GameGuide` 삽입 |
| `src/teacher/Lobby.tsx` | `stage` prop 추가 + `GameGuide` 삽입 |
| `src/App.tsx` | 교사 `Lobby`에 `stage` 전달 |

---

## Task 1: `revealAllele` (TDD)

**Files:**
- Modify: `src/genetics.ts` (함수 1개 추가)
- Modify: `src/genetics.test.ts` (import 1줄 + describe 블록 1개 추가)

**Interfaces:**
- Consumes: 기존 `Genotype`, `Allele`, `drawGenotype(stage)`, `phenotypeOf(g)`.
- Produces: `revealAllele(genotype: Genotype): Allele` — 이후 `GameLoop`이 사용.

- [ ] **Step 1: 실패하는 테스트 작성**

`src/genetics.test.ts`의 **첫 줄 import를 아래로 교체**한다(`revealAllele` 추가):

```ts
import { drawGenotype, phenotypeOf, payoutFor, revealAllele, stageTargets } from "./genetics";
```

그리고 **파일 맨 끝에 아래 describe 블록을 추가**한다:

```ts
describe("revealAllele (힌트)", () => {
  it("YY는 항상 Y, yy는 항상 y", () => {
    for (let i = 0; i < 1000; i++) {
      expect(revealAllele("YY")).toBe("Y");
      expect(revealAllele("yy")).toBe("y");
    }
  });

  it("Yy는 Y:y가 50:50에 수렴한다 (10만 회)", () => {
    const N = 100_000;
    let yCount = 0;
    for (let i = 0; i < N; i++) {
      if (revealAllele("Yy") === "Y") yCount++;
    }
    expect(yCount / N).toBeGreaterThan(0.49);
    expect(yCount / N).toBeLessThan(0.51);
  });

  it("Yy 경계: Math.random이 0.49면 Y, 0.5면 y", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0.49);
    expect(revealAllele("Yy")).toBe("Y");
    vi.restoreAllMocks();

    vi.spyOn(Math, "random").mockReturnValueOnce(0.5);
    expect(revealAllele("Yy")).toBe("y");
    vi.restoreAllMocks();
  });

  it("힌트가 Y이면 실제 표현형은 반드시 노랑이다 (거짓 힌트 없음)", () => {
    for (let i = 0; i < 10_000; i++) {
      const g = drawGenotype("S1");
      if (revealAllele(g) === "Y") {
        expect(phenotypeOf(g)).toBe("yellow");
      }
    }
  });
});
```

- [ ] **Step 2: 테스트 실패 확인**

Run: `npx vitest run src/genetics.test.ts`
Expected: FAIL — `revealAllele`가 존재하지 않아 import 해석 실패.

- [ ] **Step 3: `src/genetics.ts`에 함수 추가**

`phenotypeOf` 함수 **바로 아래**에 다음을 삽입한다(다른 코드는 건드리지 않는다):

```ts
/**
 * 힌트: 콩이 실제로 가진 두 대립유전자 중 하나를 균등 확률로 공개한다.
 * YY → 항상 "Y", yy → 항상 "y", Yy → "Y"/"y" 각 50%.
 * 그 콩 자신에게서 뽑으므로 실제 표현형과 모순되는 힌트가 나올 수 없다.
 * 콩 생성 분포는 건드리지 않으므로 학급 통계 수렴에도 영향이 없다.
 */
export function revealAllele(genotype: Genotype): Allele {
  if (genotype === "YY") return "Y";
  if (genotype === "yy") return "y";
  return Math.random() < 0.5 ? "Y" : "y";
}
```

- [ ] **Step 4: 테스트 통과 확인**

Run: `npx vitest run src/genetics.test.ts`
Expected: PASS — 기존 테스트 + 새 `revealAllele` 4건 모두 통과.

- [ ] **Step 5: 커밋**

```bash
git add src/genetics.ts src/genetics.test.ts
git commit -m "feat: 힌트용 revealAllele 추가 (콩의 대립유전자 1개 공개)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 2: 게임 화면 — 힌트 칩 + 배당 버튼

**Files:**
- Modify(전체 교체): `src/student/GameLoop.tsx`

**Interfaces:**
- Consumes: `revealAllele(genotype)`, `drawGenotype(stage)`, `phenotypeOf(g)`, `payoutFor(pred, stage)`, `stageTargets(stage)`, `recordDraw(code, playerId, genotype, correct, payout)`.
- Produces: 없음 (화면 컴포넌트).

- [ ] **Step 1: `src/student/GameLoop.tsx` 전체 교체**

```tsx
import { useEffect, useRef, useState } from "react";
import { drawGenotype, phenotypeOf, payoutFor, revealAllele, stageTargets } from "../genetics";
import type { Allele, Genotype, Phenotype, Stage } from "../genetics";
import { recordDraw } from "../firebase";
import { useCountdown } from "../hooks/useCountdown";
import BeanCard from "./BeanCard";
import type { Player } from "../types";

/**
 * 콩 1개와 그 콩에서 뽑은 힌트를 한 덩어리로 만든다.
 * 힌트를 상태에 함께 보관해야 렌더마다 힌트가 바뀌지 않는다.
 */
function nextDraw(stage: Stage): { genotype: Genotype; hint: Allele } {
  const genotype = drawGenotype(stage);
  return { genotype, hint: revealAllele(genotype) };
}

export default function GameLoop(
  { code, playerId, endsAt, me, stage }:
  { code: string; playerId: string; endsAt: number | null; me: Player | undefined; stage: Stage },
) {
  const remaining = useCountdown(endsAt);
  const [draw, setDraw] = useState(() => nextDraw(stage));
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
    const actual = phenotypeOf(draw.genotype);
    const correct = actual === choice;
    const payout = correct ? payoutFor(choice, stage) : 0;
    setRevealed(true);
    setGain(payout);
    void recordDraw(code, playerId, draw.genotype, correct, payout);
    timerRef.current = setTimeout(() => {
      setDraw(nextDraw(stage));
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

      <div style={{
        display: "inline-block", marginTop: 12,
        background: "#0f172a", border: "1px solid #334155",
        borderRadius: 999, padding: "6px 16px", fontSize: 15,
      }}>
        🔍 유전자 하나가 보여요:{" "}
        <strong style={{ fontSize: 22, color: draw.hint === "Y" ? "#fbbf24" : "#22c55e" }}>
          {draw.hint}
        </strong>
      </div>

      <BeanCard revealed={revealed} phenotype={revealed ? phenotypeOf(draw.genotype) : null} />
      {gain !== null && (
        <div style={{ height: 28, fontWeight: 800, color: gain > 0 ? "#22c55e" : "#f87171" }}>
          {gain > 0 ? `+${gain}` : "0"}
        </div>
      )}
      <div className="row" style={{ justifyContent: "center", marginTop: 8 }}>
        <button className="btn btn-yellow" disabled={revealed} onClick={() => predict("yellow")}>
          노랑 +{payoutFor("yellow", stage)}
        </button>
        <button className="btn btn-green" disabled={revealed} onClick={() => predict("green")}>
          초록 +{payoutFor("green", stage)}
        </button>
      </div>
    </div>
  );
}
```

> 주의: 잡종 1대(S2)에서는 초록 버튼이 `초록 +0`으로 표시된다. 초록이 나올 수 없다는 사실이 그대로 드러나는 의도된 동작이다.

- [ ] **Step 2: 타입체크 + 빌드 + 테스트**

Run: `npx tsc -b && npm run build && npx vitest run`
Expected: 오류 0, 테스트 전부 통과.

- [ ] **Step 3: 브라우저 라이브 확인**

`.env`에 실제 Firebase 값이 있다. 교사와 학생은 **다른 origin**이어야 한다(localStorage가 origin별로 공유됨) — 예: 교사 `npm run dev`(5173), 학생 `npm run dev -- --port 5201`.

잡종 2대(F₂) 방으로 게임을 시작해 확인한다:
- 콩 카드 위에 `🔍 유전자 하나가 보여요: Y` 또는 `y` 칩이 뜬다
- 버튼이 `노랑 +115` / `초록 +200`으로 보인다
- 힌트가 `Y`인 판에서 초록을 고르면 항상 틀린다(0점), 노랑은 항상 맞는다(+115)
- 다음 콩으로 넘어가면 힌트도 새로 바뀐다
- 콘솔 에러 없음

- [ ] **Step 4: 커밋**

```bash
git add src/student/GameLoop.tsx
git commit -m "feat: 게임 화면에 힌트 칩 + 버튼 배당 표시

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Task 3: 시작 전 안내 — `GameGuide` + 학생·교사 대기실

**Files:**
- Create: `src/shared/GameGuide.tsx`
- Modify(전체 교체): `src/student/StudentLobby.tsx`
- Modify(전체 교체): `src/teacher/Lobby.tsx`
- Modify: `src/App.tsx` (교사 `Lobby`에 `stage` 전달)

**Interfaces:**
- Consumes: `Stage` from `../genetics`; `startGame(code, timeLimitSec)` from `../firebase`; App의 `stage`(이미 `const stage = room?.meta.stage ?? "S1";`로 선언돼 있음 — 재선언하지 말 것).
- Produces: `GameGuide({ stage }: { stage: Stage })`.

- [ ] **Step 1: `src/shared/GameGuide.tsx` 생성**

```tsx
import type { Stage } from "../genetics";

/** stage별 게임 방법 안내. 학생 대기실과 교사 대기실(칠판 투사)이 공유한다. */
const GUIDE_LINES: Record<Stage, string[]> = {
  S1: [
    "🎯 콩을 까기 전에 색을 맞히세요!",
    "🔍 힌트: 콩의 유전자 2개 중 1개를 미리 보여줍니다",
    "• Y가 보이면 → Y는 우성! 나머지가 뭐든 노랑",
    "• y가 보이면 → 나머지가 Y면 노랑, y면 초록 → 반반!",
    "💯 노랑 맞히면 115점, 초록 맞히면 200점, 틀리면 0점 (초록이 드물어서 배당이 큽니다)",
  ],
  S2: [
    "🎯 콩을 까기 전에 색을 맞히세요!",
    "👨‍👩‍👦 부모가 순종 노랑(YY) × 순종 초록(yy) → 자손은 전부 Yy",
    "🔍 y가 보여도 Y가 반드시 함께 있어요 → 노랑!",
    "초록 유전자를 가졌는데 초록이 안 나온다 = 우열의 원리",
    "💯 노랑 맞히면 100점",
  ],
};

export default function GameGuide({ stage }: { stage: Stage }) {
  return (
    <div style={{
      background: "#0f172a", border: "1px solid #334155",
      borderRadius: 12, padding: 16, marginTop: 12, textAlign: "left",
    }}>
      <h3 style={{ margin: "0 0 8px" }}>게임 방법</h3>
      {GUIDE_LINES[stage].map((line) => (
        <p key={line} style={{ margin: "6px 0", lineHeight: 1.6 }}>{line}</p>
      ))}
    </div>
  );
}
```

- [ ] **Step 2: `src/student/StudentLobby.tsx` 전체 교체**

```tsx
import type { Stage } from "../genetics";
import GameGuide from "../shared/GameGuide";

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
      <GameGuide stage={stage} />
      <p style={{ marginTop: 12 }}>교사가 게임을 시작할 때까지 기다리세요…</p>
    </div>
  );
}
```

- [ ] **Step 3: `src/teacher/Lobby.tsx` 전체 교체** (stage prop + GameGuide)

```tsx
import { useState } from "react";
import { startGame } from "../firebase";
import type { Stage } from "../genetics";
import GameGuide from "../shared/GameGuide";
import type { Player } from "../types";

export default function Lobby(
  { code, players, timeLimitSec, stage, onStart }:
  {
    code: string;
    players: Record<string, Player>;
    timeLimitSec: number;
    stage: Stage;
    onStart: () => void;
  },
) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const list = Object.entries(players);

  async function begin() {
    setBusy(true);
    setError("");
    try {
      await startGame(code, timeLimitSec);
      onStart();
    } catch (err) {
      console.error(err);
      setError("게임을 시작하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <p>방 코드</p>
      <div className="big-code">{code}</div>
      <p style={{ marginTop: 16 }}>접속 인원: <strong>{list.length}</strong>명</p>
      <ul>
        {list.map(([id, p]) => <li key={id}>{p.name}</li>)}
      </ul>
      <GameGuide stage={stage} />
      {error && <p style={{ color: "#f87171" }}>{error}</p>}
      <button className="btn btn-primary" style={{ marginTop: 12 }}
        disabled={busy || list.length === 0} onClick={begin}>
        게임 시작
      </button>
    </div>
  );
}
```

- [ ] **Step 4: `src/App.tsx` — 교사 `Lobby`에 stage 전달**

교사 waiting 분기의 `<Lobby .../>` 호출에 `stage={stage}`를 추가한다. `stage`는 App에 이미 `const stage = room?.meta.stage ?? "S1";`로 선언돼 있으므로 **재선언하지 말고 그대로 사용**한다. 결과:

```tsx
      {role === "teacher" && code && room?.meta.status === "waiting" && (
        <Lobby
          code={code}
          players={room.players}
          timeLimitSec={room.meta.timeLimitSec}
          stage={stage}
          onStart={() => { /* status 구독으로 자동 전환 */ }}
        />
      )}
```

- [ ] **Step 5: 타입체크 + 빌드 + 테스트**

Run: `npx tsc -b && npm run build && npx vitest run`
Expected: 오류 0, 테스트 전부 통과.

- [ ] **Step 6: 브라우저 라이브 확인**

교사(5173)/학생(5201) 다른 origin으로:
- **교사 대기실**: 방 코드 아래에 "게임 방법" 안내가 뜬다(칠판 투사용). 잡종 2대면 힌트 읽는 법 + 115/200점, 잡종 1대면 "y가 보여도 노랑" + 100점.
- **학생 대기실**: 멘델 설명 + 그 아래 같은 "게임 방법" 안내.
- 세대를 바꿔 방을 만들면 양쪽 안내 문구가 그에 맞게 바뀐다.
- 콘솔 에러 없음.

- [ ] **Step 7: 커밋**

```bash
git add src/shared/GameGuide.tsx src/student/StudentLobby.tsx src/teacher/Lobby.tsx src/App.tsx
git commit -m "feat: 시작 전 게임 방법 안내(학생·교사 대기실 공용)

Co-Authored-By: Claude Opus 4.8 <noreply@anthropic.com>"
```

---

## Self-Review 결과

**Spec coverage:**
- §2 힌트 방식(대립유전자 1개, 콩 자신에게서) → Task 1 ✓
- §2 배당표 유지 → Task 1·2에서 `payoutFor` 미변경 ✓
- §3.1 `revealAllele` 표 (YY→Y, yy→y, Yy→50:50) → Task 1 테스트 ✓
- §3.2/3.3 힌트 후 판단·F₁ 특수성 → Task 3 안내 문구가 두 경우를 각각 설명 ✓
- §4.1 힌트 칩 + 버튼 배당(F₁은 +0) → Task 2 ✓
- §4.2 `GameGuide` 학생·교사 공용, 기존 멘델 설명 유지 → Task 3 ✓
- §5 파일 목록 → Task 1·2·3이 전부 커버 ✓
- §6 테스트(분포·경계·일관성) → Task 1 ✓

**Placeholder scan:** 미완성 placeholder 없음. ✓

**Type consistency:** `revealAllele(genotype: Genotype): Allele`가 Task 1 정의와 Task 2 호출에서 일치. `nextDraw`가 반환하는 `{genotype, hint}`를 `draw.genotype`/`draw.hint`로 일관 사용. `GameGuide({stage})`가 Task 3 정의와 StudentLobby·Lobby 호출에서 일치. `Lobby`의 새 `stage` prop이 App 호출과 일치. App의 `stage` 재선언 금지 명시. ✓
