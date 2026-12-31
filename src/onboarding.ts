import { maxDaily } from "./mealSlots.ts";
import { calculate, demo, type Profile } from "./plan.ts";

// New forms don't assume weight loss or start above the low-activity limit.
export const blankProfile = {
  ...demo,
  weight: 0,
  height: 0,
  age: 0,
  goal: 0,
  protein: 1.2,
};
export function restoreFields(
  saved: Partial<Profile>,
  base: Profile = blankProfile,
): Profile {
  const fields = { ...base, ...saved };
  for (const key of ["weight", "height", "age"] as const) {
    if (!Number.isFinite(fields[key])) fields[key] = 0;
  }
  if (!Number.isInteger(fields.count) || fields.count < 1 || fields.count > maxDaily)
    fields.count = base.count;
  if (!Array.isArray(fields.likes)) fields.likes = [];
  for (const key of [
    "pace",
    "goal",
    "activity",
    "protein",
    "sex",
    "diet",
  ] as const) {
    if (!Number.isFinite(fields[key])) fields[key] = base[key];
  }
  fields.risk = healthAnswer(fields.risk);
  if (fields.counts && !Array.isArray(fields.counts)) delete fields.counts;
  return fields;
}
// Resolve old snapshots conservatively until the next explicit Health save.
export function healthAnswer(...answers: (number | undefined)[]) {
  if (answers.includes(1)) return 1;
  if (answers.some((v) => v !== undefined && v !== 0)) return -1;
  return 0;
}
export function adjustmentStatus(profile: Profile | null, x: Profile) {
  if (
    !profile ||
    ![profile.weight, profile.height, profile.age].every(
      (n) => Number.isFinite(n) && n > 0,
    )
  )
    return "missing";
  return calculate(x).error ? "manual" : "ready";
}
export const proteins = [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2];
export function proteinOptions(x: Profile) {
  return proteins.filter((protein) => {
    const result = calculate({ ...x, protein, macroShares: undefined });
    return !result.error && !result.proteinWarning;
  });
}
export function compatibleProtein(x: Profile) {
  if (x.macroShares || !calculate(x).proteinWarning) return undefined;
  return proteinOptions(x).sort(
    (a, b) => Math.abs(a - x.protein) - Math.abs(b - x.protein),
  )[0];
}
export function proteinNotice(x: Profile, pt: boolean) {
  const {
    target: [kcal, p],
    proteinWarning,
  } = calculate(x);
  if (!proteinWarning) return "";
  const fmt = (v: number) =>
    v.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 2 });
  const current = x.macroShares ? p / x.weight : x.protein;
  if (x.activity < 1.55 && current > 1.2)
    return pt
      ? `Você escolheu ${fmt(current)} g/kg. A referência do MealMate para pouca atividade é 1,2 g/kg. Você pode manter sua escolha.`
      : `You chose ${fmt(current)} g/kg. MealMate uses 1.2 g/kg as a reference for low activity. You can keep your choice.`;
  return pt
    ? `A proteína representa ${fmt((p * 400) / kcal)}% das calorias, fora da faixa de referência do MealMate (10–30%). Você pode manter essa divisão.`
    : `Protein provides ${fmt((p * 400) / kcal)}% of calories, outside MealMate’s usual 10–30% range. You can keep this split.`;
}
export function explainLimit(x: Profile, pt: boolean) {
  const { reason } = calculate(x);
  const tr = (en: string, br: string) => (pt ? br : en);
  if (x.risk !== 0)
    return tr(
      "Your health setting turns off automatic targets. Review it in Settings → Health if incorrect.",
      "A resposta em Configurações → Saúde desativa as metas automáticas. Confira se está correta.",
    );
  switch (reason) {
    case "goal":
      return tr(
        "This goal is outside the app’s BMI limits. Check your measurements and review the maintenance option.",
        "Objetivo fora dos limites de IMC do app. Confira as medidas e a opção de manter o peso.",
      );
    case "energy":
      return tr(
        "Calories are outside the app’s limits. Check measurements and the calorie adjustment.",
        "Calorias fora dos limites do app. Confira as medidas e o ajuste de calorias.",
      );
    case "split":
      return tr(
        "Reset the macro split. Percentages must total 100%.",
        "Restaure a divisão dos macros. Os percentuais devem somar 100%.",
      );
    case "carbs":
      return tr(
        "Review total carbs or choose Standard to calculate them.",
        "Revise os carboidratos ou escolha Padrão para calculá-los.",
      );
    default:
      return tr(
        "Automatic targets require age 20–64 and BMI from 18.5 to below 35. Check your measurements.",
        "As metas automáticas exigem idade de 20 a 64 anos e IMC de 18,5 a menos de 35. Confira as medidas.",
      );
  }
}
// Only the unedited new-profile default may follow activity and measurements.
export function starterFields(x: Profile, raw: Record<string, string>) {
  if (x.macroShares) return x;
  let fields = x;
  if (!raw.proteinSelected && calculate({ ...x, pattern: 0 }).proteinWarning) {
    const candidates = proteinOptions({ ...x, pattern: 0 });
    const best = candidates.sort(
      (a, b) => Math.abs(a - 1.2) - Math.abs(b - 1.2),
    )[0];
    if (best !== undefined) fields = { ...x, protein: best };
  }
  if (
    fields.pattern === 3 &&
    fields.carbGrams == null &&
    raw.carbGrams === undefined
  ) {
    const standard = calculate({ ...fields, pattern: 0 });
    if (!standard.error)
      fields = { ...fields, carbGrams: Math.round(standard.target[2]) };
  }
  return fields;
}
// A dated snapshot only takes precedence for history. Never mutate stored meals.
export function dayTarget(
  saved: number[] | undefined,
  current: number[],
  past: boolean,
) {
  return past &&
    Array.isArray(saved) &&
    saved.length === 4 &&
    saved.every((v) => Number.isFinite(v) && v > 0) &&
    saved[0] >= 1200 &&
    saved[0] <= 4000
    ? saved
    : current;
}
