import type { Phenotype } from "../genetics";

export default function BeanCard(
  { revealed, phenotype }: { revealed: boolean; phenotype: Phenotype | null },
) {
  const bg = !revealed ? "#334155" : phenotype === "green" ? "#22c55e" : "#fbbf24";
  const label = !revealed ? "?" : phenotype === "green" ? "초록" : "노랑";
  return (
    <div style={{
      width: 160, height: 200, margin: "16px auto", borderRadius: 20,
      background: bg, display: "flex", alignItems: "center", justifyContent: "center",
      fontSize: 40, fontWeight: 800, color: "#1f2937",
      transition: "background .25s ease",
    }}>
      {label}
    </div>
  );
}
