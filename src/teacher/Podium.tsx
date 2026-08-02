import type { Player } from "../types";
import { stageTargets } from "../genetics";
import type { Stage } from "../genetics";

export default function Podium(
  { players, onShowStats, stage }: { players: Record<string, Player>; onShowStats: () => void; stage: Stage },
) {
  const top = Object.entries(players).sort((a, b) => b[1].score - a[1].score).slice(0, 3);
  const medals = ["🥇", "🥈", "🥉"];
  return (
    <div className="card" style={{ textAlign: "center" }}>
      <h2>🏆 시상대</h2>
      <p style={{ opacity: 0.85, marginTop: 4 }}>{stageTargets(stage).label}</p>
      {top.map(([id, p], i) => (
        <div key={id} style={{ fontSize: 24, margin: "8px 0" }}>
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
