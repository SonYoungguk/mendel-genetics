export type Allele = "Y" | "y";
export type Genotype = "YY" | "Yy" | "yy";
export type Phenotype = "yellow" | "green";
export type Stage = "S1" | "S2";
// 내부 id: S1 = 잡종 2대(F₂, 3:1), S2 = 잡종 1대(F₁, 항상 노랑).
// 하위호환(무 stage → S1)을 위해 S1이 기본 의미를 유지한다. 사람이 보는 건 stageTargets.label뿐.

function randomAllele(): Allele {
  return Math.random() < 0.5 ? "Y" : "y";
}

/** 잡종 2대(F₂) 자손 1개: Yy × Yy. 부모 각각에서 공정한 대립유전자 1개씩 뽑아 조합. */
function drawS1(): Genotype {
  const a = randomAllele();
  const b = randomAllele();
  if (a === "Y" && b === "Y") return "YY";
  if (a === "y" && b === "y") return "yy";
  return "Yy";
}

export function drawGenotype(stage: Stage): Genotype {
  // 잡종 1대(F₁): 순종 노랑(YY) × 순종 초록(yy) → 자손은 반드시 Yy(전부 노랑).
  if (stage === "S2") return "Yy";
  return drawS1();
}

export function phenotypeOf(g: Genotype): Phenotype {
  return g === "yy" ? "green" : "yellow";
}

/**
 * 힌트: 콩이 실제로 가진 두 대립유전자 중 하나를 균등 확률로 공개한다.
 * YY → 항상 "Y", yy → 항상 "y", Yy → "Y"/"y" 각 50%.
 * 그 콩 자신에게서 뽑으므로 실제 표현형과 모순되는 힌트가 나올 수 없다.
 * 콩 생성 분포는 건드리지 않으므로 학급 통계 수렴에도 영향이 없다.
 */
export function revealAllele(genotype: Genotype): Allele {
  if (genotype === "YY") return "Y";
  if (genotype === "yy") return "y";
  return Math.random() < 0.5 ? "Y" : "y";
}

/** stage별 노랑(우성) 표현형 확률. 잡종 1대(F₁)는 항상 노랑 → 1. */
function yellowProb(stage: Stage): number {
  return stage === "S2" ? 1 : 3 / 4;
}

/**
 * 배당 = round(100 / √p).
 * 잡종 2대(F₂): 노랑 p=3/4→115, 초록 p=1/4→200.
 * 잡종 1대(F₁): 노랑 p=1→100. 초록은 절대 나오지 않음(p=0) → 가드로 0.
 */
export function payoutFor(prediction: Phenotype, stage: Stage): number {
  const py = yellowProb(stage);
  const p = prediction === "yellow" ? py : 1 - py;
  if (p <= 0) return 0; // 불가능한 예측(F₁의 초록)에는 배당 없음
  return Math.round(100 / Math.sqrt(p));
}

export interface StageTargets {
  /** 게임/통계 화면에 표시할 세대 라벨. */
  label: string;
  /** 표현형 목표 (노랑:초록). */
  phenoRatio: string;
  /** 유전자형 목표 (YY:Yy:yy). */
  genoRatio: string;
  /** 이 스테이지가 보여주는 법칙. */
  lawName: string;
}

export function stageTargets(stage: Stage): StageTargets {
  return stage === "S2"
    ? { label: "잡종 1대 (F₁)", phenoRatio: "전부 노랑", genoRatio: "0:1:0", lawName: "우열의 원리" }
    : { label: "잡종 2대 (F₂)", phenoRatio: "3:1", genoRatio: "1:2:1", lawName: "분리의 법칙" };
}
