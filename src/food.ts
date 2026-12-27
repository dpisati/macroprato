// Proteína, carboidratos e gordura em g por 100 g. Valores típicos arredondados.
export const foods: Record<string, number[]> = {
  Banana: [1, 23, 0.3],
  Aveia: [14, 66, 7],
  "Ovo sem casca": [13, 1, 10],
  Whey: [78, 9, 6],
  "Pasta de amendoim": [25, 20, 50],
  Morango: [0.7, 8, 0.3],
  "Iogurte grego natural zero": [10, 4, 0],
  Chia: [17, 42, 31],
  "Goma hidratada": [0, 58, 0],
  Cottage: [11, 4, 4],
  Tomate: [1, 4, 0.2],
  "Pão integral": [12, 44, 4],
  Abacate: [2, 9, 15],
  "Frango cozido": [31, 0, 3.6],
  Cenoura: [1, 10, 0.2],
  "Batata cozida": [2, 20, 0.1],
  Azeite: [0, 0, 100],
  "Arroz cozido": [2.7, 28, 0.3],
  Pimentão: [1, 6, 0.3],
  Cebola: [1, 9, 0.1],
  "Tilápia assada": [26, 0, 2.7],
  "Brócolis cozido": [2.4, 7, 0.4],
  "Penne cozido": [6, 31, 1],
  "Batata-doce cozida": [1.4, 18, 0.1],
  Espinafre: [3, 4, 0.4],
  "Patinho magro cozido": [31, 0, 7],
  "Abóbora cozida": [1, 11, 0.7],
  "Grão-de-bico cozido": [9, 27, 2.6],
  Limão: [1, 9, 0.3],
};
type Recipe = {
  title: string;
  slug: string;
  min: number;
  ingredients: Record<string, number>;
  steps: string;
};
function dish(
  title: string,
  slug: string,
  min: number,
  ingredients: Record<string, number>,
  steps: string,
): Recipe {
  return { title, slug, min, ingredients, steps };
}
export const recipes = [
  dish(
    "Panqueca de banana",
    "panqueca-proteica-de-banana-e-calda-de-whey",
    12,
    {
      Banana: 110,
      Aveia: 40,
      "Ovo sem casca": 50,
      Whey: 15,
      "Pasta de amendoim": 8,
    },
    "Amasse a banana e misture com ovo e aveia. Doure em frigideira antiaderente dos dois lados até firmar por dentro. Misture o whey com um pouco de água e cubra com o creme e a pasta.",
  ),
  dish(
    "Aveia com morangos",
    "overnight-oats-proteico",
    5,
    {
      Aveia: 55,
      Morango: 120,
      "Iogurte grego natural zero": 150,
      Chia: 12,
      "Pasta de amendoim": 10,
    },
    "Misture a aveia, a chia e o iogurte em um pote. Tampe e leve à geladeira por 6 horas. Finalize com morangos lavados e a pasta.",
  ),
  dish(
    "Crepioca com cottage",
    "crepioca",
    10,
    { "Goma hidratada": 85, "Ovo sem casca": 100, Cottage: 95, Tomate: 70 },
    "Bata os ovos com a goma. Cozinhe em fogo baixo em frigideira antiaderente, virando até o centro ficar firme. Recheie com cottage e cubinhos de tomate.",
  ),
  dish(
    "Smoothie de morango",
    "smoothie-de-danoninho",
    5,
    {
      Morango: 120,
      Banana: 95,
      "Iogurte grego natural zero": 100,
      Whey: 10,
      "Pasta de amendoim": 14,
    },
    "Bata as frutas higienizadas com iogurte, pasta e whey até ficar cremoso. Ajuste com gelo e sirva na hora.",
  ),
  dish(
    "Sanduíche de frango",
    "sanduiche-natural-frango",
    8,
    {
      "Pão integral": 75,
      "Frango cozido": 45,
      Cenoura: 35,
      Abacate: 55,
      Limão: 8,
    },
    "Amasse o abacate com limão. Misture ao frango desfiado e à cenoura ralada. Recheie o pão e sirva fresco.",
  ),
  dish(
    "Omelete de legumes",
    "omelete-de-frango-com-legumes",
    14,
    {
      "Ovo sem casca": 100,
      "Frango cozido": 30,
      Tomate: 60,
      "Batata cozida": 175,
    },
    "Aqueça as rodelas de batata, o tomate e o frango desfiado. Junte os ovos batidos, tampe e cozinhe em fogo baixo até o centro firmar.",
  ),
  dish(
    "Frango xadrez com arroz",
    "frango-xadrez",
    18,
    {
      "Frango cozido": 100,
      "Arroz cozido": 210,
      Pimentão: 80,
      Cebola: 45,
      Azeite: 11,
    },
    "Doure a cebola em cubos no azeite. Junte pimentão e frango em pedaços. Pingue água e refogue até aquecer bem. Sirva sobre o arroz.",
  ),
  dish(
    "Tilápia com legumes",
    "file-de-tilapia-com-legumes",
    12,
    {
      "Tilápia assada": 130,
      "Batata cozida": 245,
      "Brócolis cozido": 100,
      Cenoura: 80,
      Azeite: 11,
      Limão: 15,
    },
    "Salteie batata, cenoura ralada e brócolis no azeite. Junte o peixe já assado, aqueça bem e esprema o limão ao servir.",
  ),
  dish(
    "Penne com frango",
    "macarrao-com-frango-e-legumes",
    15,
    {
      "Penne cozido": 195,
      "Frango cozido": 85,
      "Brócolis cozido": 85,
      Tomate: 90,
      Azeite: 11,
    },
    "Refogue o tomate picado no azeite até formar um molho rústico. Acrescente o brócolis, o frango e a massa. Misture até aquecer por igual.",
  ),
  dish(
    "Escondidinho de frango",
    "escondidinho-de-frango-e-espinafre-com-batata-doce",
    25,
    {
      "Batata-doce cozida": 300,
      "Frango cozido": 95,
      Espinafre: 65,
      Cottage: 50,
      Azeite: 10,
    },
    "Refogue espinafre e frango no azeite. Espalhe no refratário e cubra com a batata amassada e o cottage. Asse a 200 °C até aquecer o centro e dourar.",
  ),
  dish(
    "Creme de abóbora e patinho",
    "creme-de-abobora-com-carne-moida",
    18,
    {
      "Abóbora cozida": 280,
      "Patinho magro cozido": 105,
      "Batata cozida": 135,
      Cebola: 40,
      Azeite: 6,
    },
    "Bata a abóbora e a batata com água quente até obter um creme. Doure a cebola no azeite, adicione a carne moída pronta e junte o creme. Ferva mexendo.",
  ),
  dish(
    "Salada de grão-de-bico",
    "salada-de-grao-de-bico-com-frango",
    10,
    {
      "Grão-de-bico cozido": 220,
      "Frango cozido": 65,
      Tomate: 90,
      Cenoura: 60,
      Azeite: 7,
      Limão: 15,
    },
    "Escorra os grãos frios. Misture com o frango desfiado, o tomate picado e a cenoura ralada. Tempere com azeite e limão e mantenha refrigerado.",
  ),
];
export function nutrients(ingredients: Record<string, number>) {
  const [p, c, f] = [0, 1, 2].map((i) =>
    Object.entries(ingredients).reduce(
      (a, [k, g]) => a + (g * foods[k][i]) / 100,
      0,
    ),
  );
  return [4 * p + 4 * c + 9 * f, p, c, f];
}
