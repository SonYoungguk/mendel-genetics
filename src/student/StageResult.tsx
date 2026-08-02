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
