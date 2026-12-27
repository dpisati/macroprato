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
  if (!Number.isInteger(fields.count) || fields.count < 1 || fields.count > 6)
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
  return proteins.filter(
    (protein) => !calculate({ ...x, protein, macroShares: undefined }).error,
  );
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
    case "protein": {
      const options = proteinOptions(x).map((v) =>
        v.toLocaleString(pt ? "pt-BR" : "en-US"),
      );
      return (
        tr(
          "Protein is outside the app’s limits for this activity and calorie target.",
          "A proteína está fora dos limites do app para esta atividade e meta de calorias.",
        ) +
        " " +
        (x.macroShares
          ? tr(
              "Edit the protein percentage or restore the original settings.",
              "Edite o percentual de proteína ou restaure os ajustes originais.",
            )
          : options.length
            ? tr("Compatible settings", "Opções compatíveis") +
              " · " +
              options.join(" / ") +
              " g/kg"
            : tr(
                "Review the goal and measurements.",
                "Confira o objetivo e as medidas.",
              ))
      );
    }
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
  if (
    !raw.proteinSelected &&
    calculate({ ...x, pattern: 0 }).reason === "protein"
  ) {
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
