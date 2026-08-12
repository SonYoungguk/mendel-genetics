import { describe, it, expect, vi } from "vitest";
import { drawGenotype, phenotypeOf, payoutFor, revealAllele, stageTargets } from "./genetics";
import type { Genotype } from "./genetics";

describe("phenotypeOf", () => {
  it("yy는 green, YY·Yy는 yellow", () => {
    expect(phenotypeOf("yy")).toBe("green");
    expect(phenotypeOf("YY")).toBe("yellow");
    expect(phenotypeOf("Yy")).toBe("yellow");
  });
});

describe("payoutFor", () => {
  it("잡종 2대(S1) 배당 (노랑 115, 초록 200)", () => {
    expect(payoutFor("yellow", "S1")).toBe(115);
    expect(payoutFor("green", "S1")).toBe(200);
  });
  it("잡종 1대(S2)는 노랑 100 고정, 초록은 0 (불가능한 예측)", () => {
    expect(payoutFor("yellow", "S2")).toBe(100);
    expect(payoutFor("green", "S2")).toBe(0);
  });
});

describe("stageTargets", () => {
  it("세대별 라벨·목표·법칙", () => {
    expect(stageTargets("S1")).toEqual({
      label: "잡종 2대 (F₂)", phenoRatio: "3:1", genoRatio: "1:2:1", lawName: "분리의 법칙",
    });
    expect(stageTargets("S2")).toEqual({
      label: "잡종 1대 (F₁)", phenoRatio: "전부 노랑", genoRatio: "0:1:0", lawName: "우열의 원리",
    });
  });
});

describe("drawGenotype S2 (잡종 1대) — 항상 Yy·전부 노랑", () => {
  it("항상 Yy를 반환하고 표현형은 전부 노랑이다", () => {
    for (let i = 0; i < 1000; i++) {
      const g = drawGenotype("S2");
      expect(g).toBe("Yy");
      expect(phenotypeOf(g)).toBe("yellow");
    }
  });
});

describe("drawGenotype S1 (잡종 2대) 분포 (10만 회)", () => {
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

describe("revealAllele (힌트)", () => {
  it("YY는 항상 Y, yy는 항상 y", () => {
    for (let i = 0; i < 1000; i++) {
      expect(revealAllele("YY")).toBe("Y");
      expect(revealAllele("yy")).toBe("y");
    }
  });

  it("Yy는 Y:y가 50:50에 수렴한다 (10만 회)", () => {
    const N = 100_000;
    let yCount = 0;
    for (let i = 0; i < N; i++) {
      if (revealAllele("Yy") === "Y") yCount++;
    }
    expect(yCount / N).toBeGreaterThan(0.49);
    expect(yCount / N).toBeLessThan(0.51);
  });

  it("Yy 경계: Math.random이 0.49면 Y, 0.5면 y", () => {
    vi.spyOn(Math, "random").mockReturnValueOnce(0.49);
    expect(revealAllele("Yy")).toBe("Y");
    vi.restoreAllMocks();

    vi.spyOn(Math, "random").mockReturnValueOnce(0.5);
    expect(revealAllele("Yy")).toBe("y");
    vi.restoreAllMocks();
  });

  it("힌트가 Y이면 실제 표현형은 반드시 노랑이다 (거짓 힌트 없음)", () => {
    for (let i = 0; i < 10_000; i++) {
      const g = drawGenotype("S1");
      if (revealAllele(g) === "Y") {
        expect(phenotypeOf(g)).toBe("yellow");
      }
    }
  });

  it("힌트는 항상 그 콩이 실제로 가진 대립유전자다", () => {
    for (let i = 0; i < 10_000; i++) {
      const g = drawGenotype("S1");
      expect(g.includes(revealAllele(g))).toBe(true);
    }
  });
});
