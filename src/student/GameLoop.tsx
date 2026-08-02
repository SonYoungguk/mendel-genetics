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
