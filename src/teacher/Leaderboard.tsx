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
