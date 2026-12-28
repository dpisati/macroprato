import { measuredSteps } from "./measuredSteps";
import { allRecipes as recipes } from "./food";
import { translator } from "./i18n";

function technique(id: number, pt: boolean) {
  const r = recipes[id];
  if (r.simple || id === 49 || id === 52) return;
  const pick = (br: string, en: string) => (pt ? br : en);
  if (/Panqueca/.test(r.title))
    return pick(
      "Use fogo médio-baixo e faça discos pequenos. Vire com uma espátula quando as bordas firmarem e termine de cozinhar o centro.",
      "Use medium-low heat and make small rounds. Flip with a spatula once the edges set and cook the centres through.",
    );
  if (/Omelete|Frittata|Ovos mexidos/.test(r.title))
    return pick(
      "Bata com um garfo até não ver fios de clara. Use fogo baixo para o centro firmar sem queimar a base.",
      "Whisk with a fork until no streaks of white remain. Use low heat so the centre sets without scorching the base.",
    );
  if (/Vitamina|Smoothie|Lassi/.test(r.title))
    return pick(
      "Corte as frutas em pedaços pequenos. Coloque os ingredientes mais líquidos no fundo do copo e aumente a velocidade aos poucos.",
      "Cut the fruit into small chunks. Put the wettest ingredients closest to the blades and increase the speed gradually.",
    );
  if (/Burrito|Wrap|Fajitas/.test(r.title))
    return pick(
      "Aqueça as tortilhas até ficarem flexíveis. Deixe uma borda livre nas pontas do recheio, dobre as laterais e enrole de baixo para cima.",
      "Warm the tortillas until pliable. Leave space at both ends of the filling, tuck in the sides and roll from the bottom up.",
    );
  if (/Falafel|Hambúrguer/.test(r.title))
    return pick(
      "Escorra bem os grãos antes de amassar. Com as mãos úmidas, aperte a massa e forme discos de espessura uniforme para cozinhar por igual.",
      "Drain the pulses well before mashing. With damp hands, press the mixture into patties of even thickness so they cook evenly.",
    );
  if (/Salada|salada|Sanduíche|Bruschetta/.test(r.title))
    return pick(
      "Depois de lavar os vegetais, seque bem e corte em pedaços pequenos para distribuir o tempero sem acumular líquido.",
      "Pat the washed vegetables dry and cut them into bite-size pieces so the dressing coats them without pooling.",
    );
  if (/Homus|Guacamole|Babaganuche/.test(r.title))
    return pick(
      "Raspe as laterais da tigela e misture novamente para incorporar os pedaços que ficaram nas bordas.",
      "Scrape the sides of the bowl and mix again to incorporate any pieces left around the edges.",
    );
  if (/Sopa|Creme|Canja|Curry|Dal |Chili/.test(r.title))
    return pick(
      "Mantenha uma fervura suave e mexa até o fundo da panela. Se engrossar demais, adicione água aos poucos, uma colher por vez.",
      "Keep at a gentle simmer and stir along the bottom of the pan. If too thick, loosen with water a spoonful at a time.",
    );
  if (/Escondidinho/.test(r.title))
    return pick(
      "Amasse a batata ainda quente. Espalhe o purê do centro até as bordas e faça sulcos com um garfo para dourar.",
      "Mash the potato while warm. Spread from the centre to the edges and rake the surface with a fork to help it brown.",
    );
  if (/Chia|Aveia de geladeira|Aveia com morangos|Pudim de chia/.test(r.title))
    return pick(
      "Misture novamente após alguns minutos na geladeira para desfazer os grumos de chia antes de terminar o descanso.",
      "Stir again after a few minutes in the fridge to break up clumps of chia before the rest of the chilling time.",
    );
  if (/Tofu firme/.test(Object.keys(r.ingredients).join(" ")))
    return pick(
      "Escorra o tofu e pressione de leve com papel de cozinha para remover o excesso de água antes de preparar.",
      "Drain the tofu and gently press it with a clean kitchen towel to remove excess water before preparing it.",
    );
  if ("Soja texturizada hidratada" in r.ingredients)
    return pick(
      "Hidrate a soja conforme a embalagem, escorra e aperte em uma peneira. Pese a porção depois de escorrer.",
      "Hydrate the soy according to the pack, drain and press in a sieve. Weigh the portion after draining.",
    );
  if ("Arroz cozido" in r.ingredients)
    return pick(
      "Pese o arroz já cozido e solte os grãos com um garfo antes de misturar ou servir.",
      "Weigh the cooked rice and fluff the grains with a fork before mixing or serving.",
    );
  if ("Patinho magro cozido" in r.ingredients)
    return pick(
      "Use o peso da carne já cozida. Solte os grumos com um garfo para distribuir a carne por igual.",
      "Weigh the beef after cooking. Break up clumps with a fork to distribute it evenly.",
    );
  if ("Brócolis cozido" in r.ingredients)
    return pick(
      "Separe o brócolis cozido em floretes pequenos e deixe escorrer para não soltar água no prato.",
      "Cut the cooked broccoli into small florets and drain well so it does not water down the dish.",
    );
}

export function Directions({
  id,
  pt,
  amounts,
}: {
  id: number;
  pt: boolean;
  amounts: Record<string, number>;
}) {
  if (recipes[id].personal)
    return (
      <p>
        {pt
          ? "Use as quantidades indicadas e siga as instruções de preparo e conservação dos rótulos."
          : "Use the amounts shown and follow the preparation and storage instructions on the labels."}
      </p>
    );
  const hint = technique(id, pt),
    steps = measuredSteps(
      recipes[id].title,
      translator(pt)(recipes[id].steps),
      amounts,
      pt,
    );
  return (
    <>
      <ol className="directions">
        {"Frango cozido" in recipes[id].ingredients && (
          <>
            <li>
              {pt
                ? "Se o frango estiver cru, preaqueça o forno a 180 °C. Separe o peito sem osso em filés de espessura uniforme e disponha em uma só camada."
                : "Starting with raw chicken? Heat the oven to 180 °C. Cut boneless breast into evenly thick fillets and arrange in a single layer."}
            </li>
            <li>
              {pt
                ? "Asse filés de 115 g por cerca de 20 a 30 minutos, até o termômetro marcar 74 °C na parte mais grossa. Use o peso do frango já cozido."
                : "For fillets around 115 g, roast for 20–30 minutes. Use a thermometer to check that the thickest part reaches 74 °C. Weigh the portion after cooking."}
            </li>
          </>
        )}
        {"Patinho magro cozido" in recipes[id].ingredients && (
          <li>
            {pt
              ? "Se começar com carne crua, aqueça uma frigideira em fogo médio-alto. Espalhe o patinho moído e desfaça os grumos por 6 a 8 minutos ou até atingir 71 °C. Pese depois de cozinhar."
              : "If starting with raw beef, heat a pan over medium-high heat. Spread the mince out and break it up as it cooks, about 6–8 minutes, until it reaches 71 °C. Weigh after cooking."}
          </li>
        )}
        {steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      {hint && (
        <p className="technique">
          <b>{pt ? "Dica de preparo" : "Cooking tip"}</b> {hint}
        </p>
      )}
    </>
  );
}
