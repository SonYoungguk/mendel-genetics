export type Allele = "Y" | "y";
export type Genotype = "YY" | "Yy" | "yy";
export type Phenotype = "yellow" | "green";

function randomAllele(): Allele {
  return Math.random() < 0.5 ? "Y" : "y";
}

/** Yy × Yy 자손 1개. 부모 각각에서 공정한 대립유전자 1개씩 뽑아 조합. */
export function drawGenotype(): Genotype {
  const a = randomAllele();
  const b = randomAllele();
  if (a === "Y" && b === "Y") return "YY";
  if (a === "y" && b === "y") return "yy";
  return "Yy";
}

export function phenotypeOf(g: Genotype): Phenotype {
  return g === "yy" ? "green" : "yellow";
}

/** 배당 = round(100 / √p). 노랑 p=3/4→115, 초록 p=1/4→200. */
export function payoutFor(prediction: Phenotype): number {
  const p = prediction === "yellow" ? 3 / 4 : 1 / 4;
  return Math.round(100 / Math.sqrt(p));
}
