import { useState } from "react";
import { roomExists } from "../firebase";
import type { RoomMeta } from "../types";

export default function JoinRoom({ onFound }: { onFound: (code: string, meta: RoomMeta) => void }) {
  const [code, setCode] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);

  async function check() {
    setBusy(true); setError("");
    try {
      const meta = await roomExists(code.trim());
      if (!meta) { setError("방을 찾을 수 없어요. 코드를 확인하세요."); return; }
      if (meta.status !== "waiting") { setError("이미 시작했거나 끝난 방이에요."); return; }
      onFound(code.trim(), meta);
    } catch (err) {
      console.error(err);
      setError("방 정보를 확인하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>방 참여</h2>
      <input value={code} onChange={(e) => setCode(e.target.value)}
        placeholder="4자리 코드" inputMode="numeric" maxLength={4}
        style={{ fontSize: 32, padding: 8, width: 160, letterSpacing: 6 }} />
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" disabled={busy || code.length < 4} onClick={check}>
          입장
        </button>
      </div>
      {error && <p style={{ color: "#f87171" }}>{error}</p>}
    </div>
  );
}
