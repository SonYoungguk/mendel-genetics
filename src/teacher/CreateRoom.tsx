import { useState } from "react";
import { createRoom } from "../firebase";
import type { NameMode } from "../types";
import type { Stage } from "../genetics";

export default function CreateRoom({ onCreated }: { onCreated: (code: string) => void }) {
  const [stage, setStage] = useState<Stage>("S2"); // 기본: 잡종 1대(F₁)
  const [nameMode, setNameMode] = useState<NameMode>("number");
  const [timeLimitSec, setTimeLimitSec] = useState(90);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function create() {
    setBusy(true);
    setError("");
    try {
      const code = await createRoom(nameMode, timeLimitSec, stage);
      onCreated(code);
    } catch (err) {
      console.error(err);
      setError("방을 만들지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>방 만들기</h2>
      <p>세대</p>
      <div className="row">
        <button className={`btn ${stage === "S2" ? "btn-primary" : ""}`}
          onClick={() => setStage("S2")}>잡종 1대 (F₁)</button>
        <button className={`btn ${stage === "S1" ? "btn-primary" : ""}`}
          onClick={() => setStage("S1")}>잡종 2대 (F₂)</button>
      </div>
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
      {error && <p style={{ color: "#f87171" }}>{error}</p>}
      <div style={{ marginTop: 20 }}>
        <button className="btn btn-primary" disabled={busy} onClick={create}>
          {busy ? "생성 중…" : "방 만들기"}
        </button>
      </div>
    </div>
  );
}
