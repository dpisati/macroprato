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
  const left = day.target[0] - totals[0];
  if (left < -0.05 * day.target[0])
    return editable
      ? say(
          "O plano passou da meta estimada. Use Bater macros para testar porções menores antes de aplicar.",
          "Your plan is above the estimate. Use Hit macros to preview smaller portions before applying changes.",
        )
      : say(
          "O total registrado passou da estimativa. Confira se as porções registradas correspondem ao que comeu.",
          "Your logged total is above the estimate. Check that the portions match what you ate.",
        );
  if (left > 0.05 * day.target[0]) {
    if (day.meals.some((m) => m.id < 0))
      return say(
        "Ainda há espaço no plano. Toque em + numa refeição vazia e confira como as barras mudam.",
        "There’s room in your plan. Tap + on an empty meal and see how the bars change.",
      );
    if (snackSlots(day).length)
      return say(
        "O plano está abaixo da estimativa. Experimente Adicionar lanche para comparar opções com o que falta.",
        "Your plan is below the estimate. Try Add snack to compare options against the gap.",
      );
    if (editable)
      return say(
        "O plano está abaixo da estimativa. Use Bater macros para testar porções maiores.",
        "Your plan is below the estimate. Use Hit macros to preview larger portions.",
      );
  }
  const names = pt
    ? ["proteína", "carboidratos", "gordura"]
    : ["protein", "carbs", "fat"];
  const diff = names
    .map((name, i) => ({ name, ratio: totals[i + 1] / day.target[i + 1] - 1 }))
    .sort((a, b) => Math.abs(b.ratio) - Math.abs(a.ratio))[0];
  if (editable && Math.abs(diff.ratio) > 0.1)
    return say(
      "A quantidade de " +
        diff.name +
        " está " +
        (diff.ratio > 0 ? "acima" : "abaixo") +
        " da meta. Compare receitas em Sugerir trocas.",
      diff.name[0].toUpperCase() +
        diff.name.slice(1) +
        (diff.ratio > 0 ? " is above" : " is below") +
        " target. Compare alternatives in Suggest swaps.",
    );
  return editable
    ? say(
        "Seu plano está perto das estimativas. Marque cada refeição depois de comer.",
        "Your plan is close to the estimates. Mark each meal as eaten after you eat it.",
      )
    : say(
        "Todas as refeições do plano estão registradas. As metas são estimativas, sem necessidade de acertar cada grama.",
        "All planned meals are logged. Targets are estimates, so you don’t need to match every gram.",
      );
}
