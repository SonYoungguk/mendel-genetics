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
