import { useState } from "react";
import type { NameMode } from "../types";

export default function EnterName(
  { nameMode, onSubmit }: { nameMode: NameMode; onSubmit: (name: string) => Promise<void> },
) {
  const [group, setGroup] = useState("");
  const [num, setNum] = useState("");
  const [nick, setNick] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  const label = nameMode === "number" ? "모둠·번호" : "닉네임";

  async function submit() {
    if (nameMode === "number" && (!group.trim() || !num.trim())) return;
    if (nameMode === "nickname" && !nick.trim()) return;
    const name = nameMode === "number"
      ? `${group.trim()}모둠 ${num.trim()}번`.trim()
      : nick.trim();
    if (!name) return;
    setBusy(true); setError("");
    try {
      await onSubmit(name);
    } catch (err) {
      console.error(err);
      setError("입장하지 못했습니다. 다시 시도해 주세요.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="card">
      <h2>{label} 입력</h2>
      {nameMode === "number" ? (
        <div className="row">
          <input value={group} onChange={(e) => setGroup(e.target.value.replace(/\D/g, ""))}
            placeholder="모둠" inputMode="numeric" maxLength={3} style={{ width: 80, fontSize: 24, padding: 6 }} />
          <input value={num} onChange={(e) => setNum(e.target.value.replace(/\D/g, ""))}
            placeholder="번호" inputMode="numeric" maxLength={3} style={{ width: 80, fontSize: 24, padding: 6 }} />
        </div>
      ) : (
        <input value={nick} onChange={(e) => setNick(e.target.value)}
          placeholder="닉네임" maxLength={12} style={{ fontSize: 24, padding: 6, width: 220 }} />
      )}
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" disabled={busy} onClick={submit}>대기실 입장</button>
      </div>
      {error && <p style={{ color: "#f87171" }}>{error}</p>}
    </div>
  );
}
