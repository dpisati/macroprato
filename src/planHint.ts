import type { Schedule } from "./calendar.ts";
import { sum } from "./plan.ts";
import { snackSlots } from "./snacks.ts";

export function planHint(
  day: Schedule,
  pt: boolean,
  hasTarget: boolean,
  eaten: boolean,
  future: boolean,
) {
  const say = (br: string, en: string) => (pt ? br : en);
  const meals = day.meals.filter((m) => m.id >= 0);
  if (!meals.length)
    return say(
      "Toque em + para escolher a primeira refeição. As barras vão mudar conforme você monta o dia.",
      "Tap + to choose your first meal. The bars update as you plan your day.",
    );
  if (eaten && future)
    return say(
      "Para uma data futura, veja Planejado. Você poderá marcar o que comeu quando o dia chegar.",
      "For a future date, check Planned. You can log meals when the day arrives.",
    );
  const editable = meals.some((m) => !m.eaten);
  if (eaten && editable)
    return say(
      "Marque como consumidas apenas as refeições que já comeu. Veja em Planejado o que ainda está previsto.",
      "Mark only meals you’ve eaten as eaten. Check Planned to see what’s still on the menu.",
    );
  if (!hasTarget)
    return say(
      "Sem meta, as barras mostram a parcela das calorias de cada macro. Confira seu perfil para ver se há metas disponíveis.",
      "Without a target, the bars show each macro’s share of calories. Check your profile for available targets.",
    );
  const totals = sum(meals);
  const left = Math.round(day.target[0]) - Math.round(totals[0]);
  const names = pt
    ? ["proteína", "carboidratos", "gordura"]
    : ["protein", "carbs", "fat"];
  const foods = pt
    ? ["lentilha ou tofu", "arroz ou aveia", "abacate ou azeite"]
    : ["lentils or tofu", "rice or oats", "avocado or olive oil"];
  const gaps = names.map((name, i) => {
    const gap = Math.round(day.target[i + 1]) - Math.round(totals[i + 1]);
    return { name, food: foods[i], gap, ratio: gap / day.target[i + 1] };
  });
  const most = [...gaps].sort((a, b) => b.ratio - a.ratio)[0];
  const excess = [...gaps].sort((a, b) => a.ratio - b.ratio)[0];
  const low = most.ratio > 0.1;
  const high = excess.ratio < -0.1;
  if (left < -0.05 * day.target[0]) {
    if (!editable)
      return say(
        `O registro ficou ${-left} kcal acima da meta. Confira as porções registradas.`,
        `Your log is ${-left} kcal above target. Check your logged portions.`,
      );
    if (low)
      return say(
        `O plano já passou ${-left} kcal da meta. Em Sugerir trocas, compare pratos com mais ${most.name} e menos calorias.`,
        `Your plan is ${-left} kcal over target. Use Suggest swaps to compare meals with more ${most.name} and fewer calories.`,
      );
    return say(
      `O plano passou ${-left} kcal da meta. Use Bater macros para comparar porções menores.`,
      `Your plan is ${-left} kcal over target. Use Hit macros to preview smaller portions.`,
    );
  }
  if (left >= 60 && left > 0.05 * day.target[0]) {
    const why = say(
      `Faltam planejar ${left} kcal. `,
      `You have ${left} kcal left to plan. `,
    );
    const example = low
      ? say(
          ` Para mais ${most.name}, procure ${most.food}.`,
          ` For more ${most.name}, look for ${most.food}.`,
        )
      : "";
    if (day.meals.some((m) => m.id < 0))
      return (
        why +
        say(
          "Toque em + em uma refeição vazia.",
          "Tap + in an empty meal slot.",
        ) +
        example
      );
    if (snackSlots(day).length)
      return (
        why +
        say(
          "Use Adicionar lanche para comparar opções.",
          "Use Add snack to compare options.",
        ) +
        example
      );
    if (editable)
      return (
        why +
        say(
          "Use Bater macros para testar porções maiores.",
          "Use Hit macros to preview larger portions.",
        ) +
        example
      );
  }
  if (editable && low)
    return say(
      `As calorias estão perto da meta. Use Sugerir trocas para buscar mais ${most.name}${high ? " e menos " + excess.name : ""} sem adicionar uma refeição.`,
      `Calories are near target. Use Suggest swaps to look for more ${most.name}${high ? " and less " + excess.name : ""} without adding a meal.`,
    );
  if (editable && high)
    return say(
      `O plano está ${-excess.gap} g acima da meta de ${excess.name}. Use Bater macros para rever as porções.`,
      `Your plan is ${-excess.gap} g over the ${excess.name} target. Use Hit macros to review portions.`,
    );
  return editable
    ? say(
        "O plano está perto das metas. Marque as refeições após comer.",
        "Your plan is close to the targets. Mark each meal after eating.",
      )
    : say(
        "Todas as refeições foram registradas. Confira as quantidades se algum valor parecer diferente do esperado.",
        "All meals are logged. Check your portions if a value looks unexpected.",
      );
}
