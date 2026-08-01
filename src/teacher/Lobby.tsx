import { useState } from "react";
import { useRoom } from "../hooks/useRoom";
import { startGame } from "../firebase";

export default function Lobby({ code, onStart }: { code: string; onStart: () => void }) {
  const room = useRoom(code);
  const [busy, setBusy] = useState(false);
  const players = room ? Object.values(room.players) : [];

  async function begin() {
    if (!room) return;
    setBusy(true);
    try {
      await startGame(code, room.meta.timeLimitSec);
      onStart();
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <p>방 코드</p>
      <div className="big-code">{code}</div>
      <p style={{ marginTop: 16 }}>접속 인원: <strong>{players.length}</strong>명</p>
      <ul>
        {players.map((p, i) => <li key={i}>{p.name}</li>)}
      </ul>
      <button className="btn btn-primary" disabled={busy || players.length === 0} onClick={begin}>
        게임 시작
      </button>
    </div>
  );
}
