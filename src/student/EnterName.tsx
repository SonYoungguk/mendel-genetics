import { useState } from "react";
import type { NameMode } from "../types";

export default function EnterName(
  { nameMode, onSubmit }: { nameMode: NameMode; onSubmit: (name: string) => void },
) {
  const [group, setGroup] = useState("");
  const [num, setNum] = useState("");
  const [nick, setNick] = useState("");

  const label = nameMode === "number" ? "모둠·번호" : "닉네임";

  function submit() {
    const name = nameMode === "number"
      ? `${group.trim()}모둠 ${num.trim()}번`.trim()
      : nick.trim();
    if (!name) return;
    onSubmit(name);
  }

  return (
    <div className="card">
      <h2>{label} 입력</h2>
      {nameMode === "number" ? (
        <div className="row">
          <input value={group} onChange={(e) => setGroup(e.target.value)}
            placeholder="모둠" inputMode="numeric" style={{ width: 80, fontSize: 24, padding: 6 }} />
          <input value={num} onChange={(e) => setNum(e.target.value)}
            placeholder="번호" inputMode="numeric" style={{ width: 80, fontSize: 24, padding: 6 }} />
        </div>
      ) : (
        <input value={nick} onChange={(e) => setNick(e.target.value)}
          placeholder="닉네임" maxLength={12} style={{ fontSize: 24, padding: 6, width: 220 }} />
      )}
      <div style={{ marginTop: 12 }}>
        <button className="btn btn-primary" onClick={submit}>대기실 입장</button>
      </div>
    </div>
  );
}
