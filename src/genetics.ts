export type Allele = "Y" | "y";
export type Genotype = "YY" | "Yy" | "yy";
export type Phenotype = "yellow" | "green";
export type Stage = "S1" | "S2";

function randomAllele(): Allele {
  return Math.random() < 0.5 ? "Y" : "y";
}

/** Yy × Yy 자손 1개 (2대). 부모 각각에서 공정한 대립유전자 1개씩 뽑아 조합. */
function drawS1(): Genotype {
  const a = randomAllele();
  const b = randomAllele();
  if (a === "Y" && b === "Y") return "YY";
  if (a === "y" && b === "y") return "yy";
  return "Yy";
}

/**
 * 3대 자손 1개. 2대에서 나온 "노란" 콩(YY 1/3, Yy 2/3)을 자가수분한 결과.
 * 결과 분포: 유전자형 YY:Yy:yy = 3:2:1, 표현형 노랑 5/6 · 초록 1/6.
 */
function drawS2(): Genotype {
  const parentIsYY = Math.random() < 1 / 3;
  if (parentIsYY) return "YY"; // YY 자가수분 → 자손 전부 YY
  return drawS1();             // Yy 자가수분 = Yy × Yy
}

export function drawGenotype(stage: Stage): Genotype {
  return stage === "S2" ? drawS2() : drawS1();
}

export function phenotypeOf(g: Genotype): Phenotype {
  return g === "yy" ? "green" : "yellow";
}

/** stage별 노랑(우성) 표현형 확률. */
function yellowProb(stage: Stage): number {
  return stage === "S2" ? 5 / 6 : 3 / 4;
}

/**
 * 배당 = round(100 / √p).
 * 2대: 노랑 p=3/4→115, 초록 p=1/4→200.
 * 3대: 노랑 p=5/6→110, 초록 p=1/6→245.
 */
export function payoutFor(prediction: Phenotype, stage: Stage): number {
  const py = yellowProb(stage);
  const p = prediction === "yellow" ? py : 1 - py;
  return Math.round(100 / Math.sqrt(p));
}

export interface StageTargets {
  /** 게임/통계 화면에 표시할 세대 라벨. */
  label: string;
  /** 표현형 목표 비율 (노랑:초록). */
  phenoRatio: string;
  /** 유전자형 목표 비율 (YY:Yy:yy). */
  genoRatio: string;
}

export function stageTargets(stage: Stage): StageTargets {
  return stage === "S2"
    ? { label: "3대 (자가수분)", phenoRatio: "5:1", genoRatio: "3:2:1" }
    : { label: "2대 (Yy×Yy)", phenoRatio: "3:1", genoRatio: "1:2:1" };
}
