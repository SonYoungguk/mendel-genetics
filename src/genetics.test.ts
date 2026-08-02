import { describe, it, expect, vi } from "vitest";
import { drawGenotype, phenotypeOf, payoutFor, stageTargets } from "./genetics";
import type { Genotype } from "./genetics";

describe("phenotypeOf", () => {
  it("yy는 green, YY·Yy는 yellow", () => {
    expect(phenotypeOf("yy")).toBe("green");
    expect(phenotypeOf("YY")).toBe("yellow");
    expect(phenotypeOf("Yy")).toBe("yellow");
  });
});

describe("payoutFor", () => {
  it("2대(S1) 배당 (노랑 115, 초록 200)", () => {
    expect(payoutFor("yellow", "S1")).toBe(115);
    expect(payoutFor("green", "S1")).toBe(200);
  });
  it("3대(S2) 배당 (노랑 110, 초록 245)", () => {
    expect(payoutFor("yellow", "S2")).toBe(110);
    expect(payoutFor("green", "S2")).toBe(245);
  });
});

describe("stageTargets", () => {
  it("세대별 라벨·목표 비율", () => {
    expect(stageTargets("S1")).toEqual({ label: "2대 (Yy×Yy)", phenoRatio: "3:1", genoRatio: "1:2:1" });
    expect(stageTargets("S2")).toEqual({ label: "3대 (자가수분)", phenoRatio: "5:1", genoRatio: "3:2:1" });
  });
});

describe("drawGenotype S1 분포 (10만 회)", () => {
  const N = 100_000;
  const counts: Record<Genotype, number> = { YY: 0, Yy: 0, yy: 0 };
  for (let i = 0; i < N; i++) counts[drawGenotype("S1")]++;

  it("표현형 노랑:초록이 3:1에 수렴한다", () => {
    const green = counts.yy;
    const yellow = counts.YY + counts.Yy;
    expect(green / N).toBeGreaterThan(0.24);
    expect(green / N).toBeLessThan(0.26);
    expect(yellow / N).toBeGreaterThan(0.74);
    expect(yellow / N).toBeLessThan(0.76);
  });

  it("유전자형 YY:Yy:yy가 1:2:1에 수렴한다", () => {
    expect(counts.YY / N).toBeGreaterThan(0.24);
    expect(counts.YY / N).toBeLessThan(0.26);
    expect(counts.Yy / N).toBeGreaterThan(0.49);
    expect(counts.Yy / N).toBeLessThan(0.51);
    expect(counts.yy / N).toBeGreaterThan(0.24);
    expect(counts.yy / N).toBeLessThan(0.26);
  });
});

describe("drawGenotype S2 분포 (10만 회)", () => {
  const N = 100_000;
  const counts: Record<Genotype, number> = { YY: 0, Yy: 0, yy: 0 };
  for (let i = 0; i < N; i++) counts[drawGenotype("S2")]++;

  it("표현형 노랑:초록이 5:1에 수렴한다", () => {
    const green = counts.yy;            // 1/6 ≈ 0.1667
    const yellow = counts.YY + counts.Yy; // 5/6 ≈ 0.8333
    expect(green / N).toBeGreaterThan(0.156);
    expect(green / N).toBeLessThan(0.177);
    expect(yellow / N).toBeGreaterThan(0.823);
    expect(yellow / N).toBeLessThan(0.844);
  });

  it("유전자형 YY:Yy:yy가 3:2:1에 수렴한다", () => {
    expect(counts.YY / N).toBeGreaterThan(0.49);  // 1/2
    expect(counts.YY / N).toBeLessThan(0.51);
    expect(counts.Yy / N).toBeGreaterThan(0.323); // 1/3 ≈ 0.3333
    expect(counts.Yy / N).toBeLessThan(0.343);
    expect(counts.yy / N).toBeGreaterThan(0.156); // 1/6
    expect(counts.yy / N).toBeLessThan(0.177);
  });
});

describe("drawGenotype S1 캐노니컬라이즈 (결정적)", () => {
  it("두 대립유전자 추첨 결과를 Y-우선으로 캐노니컬라이즈한다", () => {
    const cases: Array<[number, number, Genotype]> = [
      [0.1, 0.1, "YY"],
      [0.1, 0.9, "Yy"],
      [0.9, 0.1, "Yy"],
      [0.9, 0.9, "yy"],
    ];
    for (const [first, second, expected] of cases) {
      vi.spyOn(Math, "random")
        .mockReturnValueOnce(first)
        .mockReturnValueOnce(second);
      expect(drawGenotype("S1")).toBe(expected);
      vi.restoreAllMocks();
    }
  });
});
