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
