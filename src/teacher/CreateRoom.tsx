import { useState } from "react";
import { createRoom } from "../firebase";
import type { NameMode } from "../types";

export default function CreateRoom({ onCreated }: { onCreated: (code: string) => void }) {
  const [nameMode, setNameMode] = useState<NameMode>("number");
  const [timeLimitSec, setTimeLimitSec] = useState(90);
  const [busy, setBusy] = useState(false);

  async function create() {
    setBusy(true);
    try {
      const code = await createRoom(nameMode, timeLimitSec);
      onCreated(code);
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>방 만들기</h2>
      <p>학생 식별</p>
      <div className="row">
        <button className={`btn ${nameMode === "number" ? "btn-primary" : ""}`}
          onClick={() => setNameMode("number")}>번호제</button>
        <button className={`btn ${nameMode === "nickname" ? "btn-primary" : ""}`}
          onClick={() => setNameMode("nickname")}>닉네임</button>
      </div>
      <p>제한 시간</p>
      <div className="row">
        {[60, 90, 120].map((s) => (
          <button key={s} className={`btn ${timeLimitSec === s ? "btn-primary" : ""}`}
            onClick={() => setTimeLimitSec(s)}>{s}초</button>
        ))}
      </div>
      <div style={{ marginTop: 20 }}>
        <button className="btn btn-primary" disabled={busy} onClick={create}>
          {busy ? "생성 중…" : "방 만들기"}
        </button>
      </div>
    </div>
  );
}
