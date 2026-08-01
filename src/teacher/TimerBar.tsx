export default function TimerBar({ remaining, total }: { remaining: number; total: number }) {
  const pct = total ? Math.max(0, Math.min(100, (remaining / total) * 100)) : 0;
  return (
    <div>
      <div style={{ textAlign: "center", fontSize: 28, fontWeight: 800 }}>⏱ {remaining}s</div>
      <div style={{ height: 10, background: "#334155", borderRadius: 6, overflow: "hidden" }}>
        <div style={{ width: `${pct}%`, height: "100%", background: "#6366f1", transition: "width .25s linear" }} />
      </div>
    </div>
  );
}
