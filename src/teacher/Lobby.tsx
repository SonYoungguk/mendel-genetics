import { useState } from "react";
import { useRoom } from "../hooks/useRoom";
import { startGame } from "../firebase";

export default function Lobby({ code, onStart }: { code: string; onStart: () => void }) {
  const room = useRoom(code);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const players = room ? Object.entries(room.players) : [];

  async function begin() {
    if (!room) return;
    setBusy(true);
    setError("");
    try {
      await startGame(code, room.meta.timeLimitSec);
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
      <p style={{ marginTop: 16 }}>접속 인원: <strong>{players.length}</strong>명</p>
      <ul>
        {players.map(([id, p]) => <li key={id}>{p.name}</li>)}
      </ul>
      {error && <p style={{ color: "#f87171" }}>{error}</p>}
      <button className="btn btn-primary" disabled={busy || players.length === 0} onClick={begin}>
        게임 시작
      </button>
    </div>
  );
}
