import { measure } from "./measure.ts";
import { translator } from "./i18n.ts";

// Short forms used in the directions, keyed by the actual ingredient.
const mentions: Record<string, [string, string]> = {
  "Banana-da-terra": ["banana", "plantain"],
  Tomate: ["tomates?", "tomatoes"],
  "Molho de tomate": ["molho", "tomato sauce"],
  "Queijo muçarela": ["muçarela", "mozzarella"],
  "Ovo sem casca": ["ovos?", "eggs?"],
  "Clara de ovo": ["claras?", "(?:egg )?whites?"],
  "Pão integral": ["pão", "bread"],
  "Pão integral vegano": ["pão", "bread"],
  "Frango cozido": ["frango", "chicken"],
  "Batata cozida": ["batatas?(?!-doce)", "potato(?:es)?"],
  "Batata-doce cozida": ["batata-doce", "sweet potato(?:es)?"],
  "Arroz cozido": ["arroz", "rice"],
  "Tilápia assada": ["tilápia", "tilapia"],
  "Brócolis cozido": ["brócolis", "broccoli"],
  "Penne cozido": ["penne|macarrão", "penne|pasta"],
  "Abóbora cozida": ["abóbora", "pumpkin"],
  "Patinho magro cozido": [
    "patinho|carne moída|carne",
    "ground beef|beef|mince",
  ],
  "Grão-de-bico cozido": ["grão-de-bico", "chickpeas?"],
  "Proteína isolada de soja": [
    "proteína(?: isolada de soja)?",
    "(?:soy )?protein(?: isolate| powder)?",
  ],
  "Bebida de soja": ["bebida de soja", "soy milk|soy drink"],
  "Bebida de amêndoas": ["bebida de amêndoas", "almond milk|almond drink"],
  "Leite integral": ["leite", "milk"],
  "Café espresso": ["espresso", "espresso"],
  "Iogurte grego natural zero": ["iogurte", "(?:greek )?yogurt"],
  "Iogurte natural desnatado": ["iogurte", "yogurt"],
  "Lentilha cozida": ["lentilhas?", "lentils?"],
  "Tortilha integral vegana": ["tortilhas?", "tortillas?"],
  "Atum em água escorrido": ["atum", "tuna"],
  "Quinoa cozida": ["quinoa", "quinoa"],
  "Salmão assado": ["salmão", "salmon"],
  "Aspargo cozido": ["aspargos?", "asparagus"],
  "Camarão cozido": ["camar(?:ão|ões)", "shrimp|prawns?"],
  "Curry em pó": ["curry", "curry"],
  "Leite de coco light": ["leite de coco", "coconut milk"],
  "Beterraba cozida": ["beterraba", "beet(?:root)?"],
  "Cacau em pó": ["cacau", "cocoa"],
  "Fermento químico": ["fermento", "baking powder"],
  "Goma hidratada": ["goma", "tapioca starch"],
  Azeite: ["azeite(?! de dendê)", "olive oil|oil"],
  Chia: ["chia", "chia(?: seeds)?"],
  Whey: ["whey", "whey(?: protein)?"],
  "Tofu firme": ["tofu firme|tofu(?! defumado)", "firm tofu|tofu"],
  "Feijão preto cozido": ["feijão(?: preto)?", "(?:black )?beans"],
  "Soja texturizada hidratada": [
    "soja texturizada|proteína de soja",
    "textured soy protein|tvp",
  ],
  "Ervilha seca cozida": ["ervilha(?: amarela)?s?", "(?:split )?peas"],
  Pimentão: ["pimentão|pimentões", "(?:bell )?peppers?"],
  Limão: ["suco de limão|limão", "lime juice|lime"],
};

export function measuredSteps(
  title: string,
  steps: string,
  amounts: Record<string, number>,
  pt: boolean,
) {
  const t = translator(pt);
  const qty = (food: string) => measure(food, amounts[food], pt, false);
  if (
    title === "Aveia de geladeira com morango e amendoim" &&
    [
      "Bebida de soja",
      "Proteína isolada de soja",
      "Pasta de amendoim",
      "Aveia",
      "Morango",
    ].every((k) => amounts[k] > 0)
  ) {
    const milk = qty("Bebida de soja"),
      powder = qty("Proteína isolada de soja"),
      spread = qty("Pasta de amendoim"),
      oats = qty("Aveia"),
      berries = qty("Morango");
    return pt
      ? [
          `Em um pote com tampa, misture cerca de ${milk} de bebida de soja com ${powder} de proteína isolada de soja. Mexa com um garfo até dissolver os grumos.`,
          `Junte ${spread} de pasta de amendoim e mexa até incorporar.`,
          `Adicione ${oats} de aveia e misture até umedecer todos os flocos.`,
          `Fatie ${berries} de morangos lavados e distribua sobre a aveia. Tampe e leve à geladeira por 6 horas.`,
        ]
      : [
          `In a jar with a lid, whisk about ${milk} of soy milk with ${powder} of soy protein isolate until smooth.`,
          `Stir in ${spread} of peanut butter until evenly mixed.`,
          `Add ${oats} of oats and stir until every flake is wet.`,
          `Slice ${berries} of washed strawberries and scatter over the oats. Cover and refrigerate for 6 hours.`,
        ];
  }
  // Annotate only the first explicit use. Never assign a whole amount to a partial addition.
  const matches: { start: number; end: number; food: string }[] = [];
  for (const food of Object.keys(amounts)) {
    if (!(amounts[food] > 0)) continue;
    const literal = t(food).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const alias =
      food === "Tofu firme" && amounts["Tofu defumado"]
        ? undefined
        : mentions[food]?.[pt ? 0 : 1];
    const pattern = new RegExp(
      `(?<![\\p{L}-])(?:${literal}s?${alias ? "|" + alias : ""})(?![\\p{L}-])`,
      "iu",
    );
    const hit = pattern.exec(steps);
    if (!hit) continue;
    const start = hit.index,
      end = start + hit[0].length;
    const before = steps.slice(0, start),
      after = steps.slice(end);
    if (
      /(?:metade|restante|parte|cada|each|half|remaining|some of|part of|a little|both kinds of|tipos de) (?:d[ao] |the |of the )?$/i.test(
        before,
      ) ||
      /^ (?:restante|remaining)/i.test(after)
    )
      continue;
    matches.push({ start, end, food });
  }
  // Longer compound names take precedence (e.g. tomato sauce vs tomato).
  let boundary = steps.length;
  for (const { start, end, food } of matches.sort(
    (a, b) => b.end - a.end || a.start - b.start,
  )) {
    if (end > boundary) continue;
    const amount = qty(food);
    steps =
      steps.slice(0, end) +
      " (" +
      (amount.endsWith(" mL") ? "≈ " : "") +
      amount +
      ")" +
      steps.slice(end);
    boundary = start;
  }
  return steps.split(/(?<=\.)\s+/);
}
