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
