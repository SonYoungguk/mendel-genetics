import { describe, it, expect } from "vitest";
import { drawGenotype, phenotypeOf, payoutFor } from "./genetics";
import type { Genotype } from "./genetics";

describe("phenotypeOf", () => {
  it("yy는 green, YY·Yy는 yellow", () => {
    expect(phenotypeOf("yy")).toBe("green");
    expect(phenotypeOf("YY")).toBe("yellow");
    expect(phenotypeOf("Yy")).toBe("yellow");
  });
});

describe("payoutFor", () => {
  it("배당표와 일치한다 (노랑 115, 초록 200)", () => {
    expect(payoutFor("yellow")).toBe(115);
    expect(payoutFor("green")).toBe(200);
  });
});

describe("drawGenotype 분포 (10만 회)", () => {
  const N = 100_000;
  const counts: Record<Genotype, number> = { YY: 0, Yy: 0, yy: 0 };
  for (let i = 0; i < N; i++) counts[drawGenotype()]++;

  it("표현형 노랑:초록이 3:1에 수렴한다", () => {
    const green = counts.yy;
    const yellow = counts.YY + counts.Yy;
    expect(green / N).toBeGreaterThan(0.23);
    expect(green / N).toBeLessThan(0.27);
    expect(yellow / N).toBeGreaterThan(0.73);
    expect(yellow / N).toBeLessThan(0.77);
  });

  it("유전자형 YY:Yy:yy가 1:2:1에 수렴한다", () => {
    expect(counts.YY / N).toBeGreaterThan(0.22);
    expect(counts.YY / N).toBeLessThan(0.28);
    expect(counts.Yy / N).toBeGreaterThan(0.47);
    expect(counts.Yy / N).toBeLessThan(0.53);
    expect(counts.yy / N).toBeGreaterThan(0.22);
    expect(counts.yy / N).toBeLessThan(0.28);
  });
});
