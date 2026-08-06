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
      <p style={{ opacity: .8 }}>{RESULT_NOTES[stage] ?? RESULT_NOTES.S1}</p>
    </div>
  );
}
