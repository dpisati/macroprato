import {
  Accordion,
  AccordionTrigger,
  AccordionContent,
  AccordionItem,
  DialogActions,
  InfoButton,
  Input,
  ControlGroup,
  Select,
  Button,
  Segmented,
  ToggleButton,
} from "./ui";
import { diets } from "./catalog";
import { translator } from "./i18n";
import { useLayoutEffect, useRef } from "react";

import { calculate, changePattern, type Profile } from "./plan";
export function useFormViewport() {
  const form = useRef<HTMLFormElement>(null);
  // A mobile keyboard may resize only the visual viewport, leaving dvh unchanged.
  useLayoutEffect(() => {
    const viewport = window.visualViewport;
    const panel = form.current?.closest<HTMLElement>(".profile-dialog");
    if (!panel || !viewport) return;
    function position() {
      if (!panel || !viewport) return;
      panel.style.top = viewport.offsetTop + viewport.height / 2 + "px";
      panel.style.maxHeight = Math.max(0, viewport.height - 16) + "px";
      const active = document.activeElement;
      if (active instanceof HTMLInputElement && panel.contains(active))
        active.scrollIntoView({ block: "nearest" });
    }
    position();
    viewport.addEventListener("resize", position);
    viewport.addEventListener("scroll", position);
    return () => {
      viewport.removeEventListener("resize", position);
      viewport.removeEventListener("scroll", position);
    };
  }, []);
  return form;
}
export function ProfileForm({
  skip,
  review,
  health,
  missing,
  pt,
  fields: x,
  raw: drafts,
  imperial,
  change,
  save,
  failure,
  dirty,
}: {
  pt: boolean;
  skip?: () => void;
  review?: boolean;
  health?: boolean;
  missing?: boolean;
  fields: Profile;
  raw: Record<string, string>;
  imperial: boolean;
  failure: boolean;
  dirty: boolean;
  change: (
    fields: Profile,
    raw: Record<string, string>,
    imperial: boolean,
  ) => void;
  save: (x: Profile) => void;
}) {
  const t = translator(pt);

  const form = useFormViewport();
  // Drafts keep decimal separators and partially typed values. Only user edits
  // change canonical kilograms and centimeters, never a display-unit toggle.

  const factor = (k: string) =>
    !imperial ? 1 : k === "weight" ? 0.45359237 : k === "height" ? 2.54 : 1;
  const display = (k: keyof Profile) =>
    drafts[k] ??
    (x[k]
      ? Number((Number(x[k]) / factor(k)).toFixed(3)).toLocaleString(
          pt ? "pt-BR" : "en-US",
          { useGrouping: false, maximumFractionDigits: 3 },
        )
      : "");
  function update(k: keyof Profile, v: string) {
    const valid = k === "age" ? /^\d+$/.test(v) : /^\d+([.,]\d{1,4})?$/.test(v);
    const value = Number(v.replace(",", ".")) * factor(k);
    const next = { ...drafts, [k]: v };
    delete next[k + ":" + !imperial];
    change(
      { ...x, [k]: valid && Number.isFinite(value) ? value : 0 },
      next,
      imperial,
    );
  }
  function validation(): [keyof Profile, string] | null {
    if (!(x.weight >= 35 && x.weight <= 200))
      return [
        "weight",
        (pt ? "Peso de " : "Weight ") +
          (imperial ? "77.162–440.924 lb" : "35–200 kg"),
      ];
    if (!(x.height >= 130 && x.height <= 225))
      return [
        "height",
        (pt ? "Altura de " : "Height ") +
          (imperial
            ? pt
              ? "51,182–88,582 pol"
              : "51.182–88.582 in"
            : "130–225 cm"),
      ];
    if (!Number.isInteger(x.age) || x.age < 20 || x.age > 64)
      return ["age", pt ? "Idade de 20 a 64 anos" : "Age must be 20–64"];
    return null;
  }
  const manualCarbs = x.pattern === 2 || x.pattern === 3;
  const issue: [keyof Profile, string] | null =
    validation() ??
    (manualCarbs &&
    (!(x.carbGrams && x.carbGrams > 0) ||
      4 * (x.weight * x.protein + x.carbGrams) >= calculate(x).target[0])
      ? [
          "carbGrams",
          pt
            ? "Ajuste os carboidratos para sobrar energia para gordura"
            : "Adjust carbs to leave energy for fat",
        ]
      : null);
  const bmi = x.weight / (x.height / 100) ** 2;
  const { reason, target, tdee } = calculate(x);
  const tr = (en: string, br: string) => (pt ? br : en);
  const note = issue
    ? issue[1]
    : x.risk !== 0
      ? tr(
          "Check your health answer below. Automatic targets are off when a condition applies or you’re unsure.",
          "Confira a resposta de saúde abaixo. As metas ficam desativadas se houver uma condição ou dúvida.",
        )
      : reason === "profile"
        ? tr(
            "No fields are missing. Automatic targets cover BMI 18.5 to below 35. Check the saved measurements. Manual planning is available.",
            "Nenhum campo faltando. As metas automáticas abrangem IMC de 18,5 a menos de 35. Confira as medidas salvas. O planejamento manual continua disponível.",
          )
        : reason === "goal"
          ? tr(
              "The selected goal falls outside the app’s BMI limits. Review your measurements and goal.",
              "O objetivo escolhido está fora dos limites de IMC do app. Confira as medidas e o objetivo.",
            )
          : reason === "energy"
            ? tr(
                "The goal exceeds the app’s energy limits. Check your activity and energy adjustment.",
                "A meta ultrapassa os limites de energia do app. Confira a atividade e o ajuste no gasto.",
              ) +
              " " +
              tdee +
              " → " +
              target[0] +
              " kcal"
            : reason === "protein"
              ? tr(
                  "Check activity and protein. The app limits protein to 1.2 g/kg at low activity and 10–30% of daily energy.",
                  "Confira atividade e proteína. O app limita a proteína a 1,2 g/kg com baixa atividade e a 10–30% da energia diária.",
                )
              : missing
                ? tr(
                    "Confirm your measurements, age, activity and goal to calculate daily targets.",
                    "Confirme medidas, idade, atividade e objetivo para calcular as metas diárias.",
                  )
                : tr(
                    "Targets available after saving.",
                    "Metas disponíveis após salvar.",
                  ) +
                  " " +
                  target[0] +
                  " kcal";
  function focusIssue() {
    if (!issue) return;
    const field = form.current?.querySelector<HTMLElement>(
      '[name="' + issue[0] + '"]',
    );
    field?.focus();
    field?.scrollIntoView({ block: "center" });
  }
  const mixed =
    x.counts?.some((n) => n !== x.counts?.[0]) || !!(x.weekly && x.weekly % 7);
  const fmt = (n: number) =>
    n.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 2 });
  const help: Partial<Record<keyof Profile, string>> = {
    activity: tr(
      "Choose a typical week, including everyday movement. The app multiplies estimated resting energy by this activity factor to estimate daily energy use.",
      "Considere uma semana típica, incluindo os movimentos do dia a dia. O app multiplica a energia estimada em repouso por esse fator para calcular o gasto diário.",
    ),
    pace:
      tr(
        "This percentage reduces estimated daily energy use for weight loss or increases it for weight gain. It changes the calorie target, not the speed of weight change.",
        "O percentual reduz o gasto diário estimado para perda de peso ou o aumenta para ganho. Ele ajusta a meta de calorias e não prevê a velocidade da mudança de peso.",
      ) +
      (issue || reason
        ? ""
        : ` ${fmt(tdee)} kcal ${x.goal < 0 ? "−" : "+"} ${x.pace}% ≈ ${fmt(target[0])} kcal.`),
    protein:
      tr(
        "Grams of protein per kilogram of body weight per day. Multiply by your weight in kg to get the daily amount across all meals.",
        "Gramas de proteína por quilo de peso corporal por dia. Multiplique pelo peso em kg para obter o total de todas as refeições do dia.",
      ) +
      (issue || reason
        ? ""
        : ` ${fmt(x.weight)} kg × ${fmt(x.protein)} ≈ ${fmt(Math.round(target[1]))} g.`),
    carbGrams: tr(
      "Use total carbs across the day. Keto starts with a 40 g example. Custom starts from your standard estimate when available. Check your target with a dietitian. Recipes may exceed it.",
      "Use os carboidratos totais do dia. A opção cetogênica começa com um exemplo de 40 g. A personalizada usa sua estimativa padrão quando disponível. Confirme a meta com um nutricionista. As receitas podem ultrapassá-la.",
    ),
    pattern: tr(
      "Standard allocates 25% of energy to fat. Mediterranean keeps that split and prioritizes fish and legumes when allowed. Keto and Custom use your carb entry and assign remaining energy to fat.",
      "O padrão reserva 25% da energia para gordura. O mediterrâneo mantém a divisão e prioriza peixes e leguminosas quando permitidos. Cetogênico e personalizado usam a meta de carboidratos informada e destinam a energia restante à gordura.",
    ),
  };
  function field(
    k: keyof Profile,
    title: string,
    options?: [number, string][],
  ) {
    const props = {
      value: k === "count" && mixed ? "" : Number(x[k]) || (options ? 0 : ""),
      onChange: (e: { target: { value: string } }) => {
        if (k === "pattern") {
          const raw = { ...drafts };
          delete raw.carbGrams;
          change(changePattern(x, Number(e.target.value)), raw, imperial);
          return;
        }
        change(
          {
            ...x,
            [k]: Number(e.target.value),
            ...(k === "count" ? { weekly: undefined, counts: undefined } : {}),
          },
          drafts,
          imperial,
        );
      },
    };
    return (
      <div className="profile-field">
        <div className="field-title">
          <label htmlFor={"nutrition-" + k}>{title}</label>
          {help[k] && (
            <InfoButton label={title} pt={pt}>
              <p>{help[k]}</p>
            </InfoButton>
          )}
        </div>
        {options ? (
          <Select
            id={"nutrition-" + k}
            name={k}
            aria-invalid={issue?.[0] === k}
            {...props}
          >
            {k === "count" && mixed && (
              <option disabled value="">
                {pt ? "Por dia" : "Custom"}
              </option>
            )}
            {options.map(([n, l]) => (
              <option key={n} value={n}>
                {l}
              </option>
            ))}
          </Select>
        ) : (
          <Input
            id={"nutrition-" + k}
            name={k}
            aria-invalid={issue?.[0] === k}
            required
            type="text"
            inputMode={k === "age" ? "numeric" : "decimal"}
            autoComplete="off"
            value={display(k)}
            onChange={(e) => update(k, e.target.value)}
            onFocus={(e) => {
              const input = e.currentTarget;
              input.select();
              requestAnimationFrame(() => {
                if (document.activeElement === input) input.select();
              });
            }}
            onClick={(e) => {
              if (e.detail === 1) e.currentTarget.select();
            }}
          />
        )}
      </div>
    );
  }
  return (
    <form
      noValidate
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        if (issue) focusIssue();
        else save(x);
      }}
    >
      <ControlGroup uiSize="sm" className="profile-body nutrition-fields">
        <p className="context-note">
          {pt
            ? "Planejamento para adultos. As metas são estimativas. O perfil é opcional e os rascunhos ficam neste navegador enquanto você digita. Veja Privacidade em Configurações → Sobre."
            : "For adult meal planning. Targets are estimates. Your profile is optional. Drafts save in this browser as you type. See Privacy in Settings → About."}
        </p>
        {review && (
          <div className="target-review">
            <strong>{tr("Nutrition profile", "Perfil nutricional")}</strong>
            <p role="status">{note}</p>
            {health &&
              field(
                "risk",
                tr(
                  "Pregnancy, nursing, diabetes, kidney disease, eating disorder or prescribed diet?",
                  "Gestação, lactação, diabetes, doença renal, transtorno alimentar ou dieta médica?",
                ),
                [
                  [-1, tr("Choose", "Escolha")],
                  [0, t("Nenhuma dessas condições")],
                  [1, t("Sim ou tenho dúvida")],
                ],
              )}
          </div>
        )}
        <Units
          pt={pt}
          imperial={imperial}
          choose={(next) => change(x, switchRaw(drafts, imperial, next), next)}
        />{" "}
        <div className="pair">
          {field(
            "weight",
            imperial ? (pt ? "Peso (lb)" : "Weight (lb)") : t("Peso (kg)"),
          )}
          {field(
            "height",
            imperial ? (pt ? "Altura (pol)" : "Height (in)") : t("Altura (cm)"),
          )}
          {field("age", t("Idade (anos)"))}
          {field("sex", t("Sexo na fórmula"), [
            [0, t("Feminino")],
            [1, t("Masculino")],
          ])}
        </div>
        {field(
          "diet",
          pt ? "Alimentação" : "Diet",
          diets.map((d, i) => [i, d[+pt]]),
        )}
        {field("activity", t("Atividade habitual"), [
          [1.4, pt ? "Sedentária" : "Sedentary"],
          [1.5, t("Leve · caminhadas ocasionais")],
          [1.55, t("Moderada · treino regular")],
          [1.75, t("Alta · treino intenso frequente")],
          [1.9, pt ? "Muito alta" : "Very high"],
        ])}
        <div className="pair">
          {field("goal", t("Objetivo"), [
            [-1, t("Perder peso")],
            [0, t("Manter peso")],
            [1, t("Ganhar peso")],
          ])}
          {x.goal !== 0 &&
            field("pace", t("Ajuste no gasto"), [
              [5, "5%"],
              [10, "10%"],
              [15, "15%"],
            ])}
          <div>
            {field(
              "count",
              t("Refeições por dia"),
              [1, 2, 3, 4, 5, 6].map((i) => [i, String(i)]),
            )}
            {mixed ? (
              <small>
                {x.weekly}
                {pt
                  ? " por semana · dias variáveis"
                  : " per week · varies by day"}
              </small>
            ) : null}
          </div>
          {field(
            "protein",
            t("Proteína (g/kg/dia)"),
            [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2].map((i) => [
              i,
              i.toLocaleString(pt ? "pt-BR" : "en-US"),
            ]),
          )}
        </div>
        <div className="pattern-fields">
          {field("pattern", tr("Eating pattern", "Padrão alimentar"), [
            [0, tr("Standard", "Padrão")],
            [1, tr("Mediterranean", "Mediterrânea")],
            [2, tr("Keto", "Cetogênica")],
            [3, tr("Custom", "Personalizado")],
          ])}
          {manualCarbs &&
            field(
              "carbGrams",
              tr("Total carbs (g/day)", "Carboidratos (g/dia)"),
            )}
          {manualCarbs && (
            <small>
              {x.pattern === 2
                ? tr(
                    "Editable example. Confirm with a dietitian.",
                    "Exemplo editável. Confirme com um nutricionista.",
                  )
                : tr("Adjust your daily total.", "Ajuste seu total diário.")}
            </small>
          )}
        </div>
        <section className="daily-preview" aria-live="polite">
          <strong>
            {tr("Estimated daily targets", "Metas diárias estimadas")}
          </strong>
          {issue || reason ? (
            <p>{note}</p>
          ) : (
            <MacroChart target={target} pt={pt} />
          )}
        </section>
      </ControlGroup>
      <DialogActions className="profile-actions">
        <div aria-live="polite">
          {failure ? (
            <strong role="alert">
              {pt ? "Sem acesso ao armazenamento." : "Storage unavailable."}
            </strong>
          ) : dirty ? (
            <small>{pt ? "Rascunho salvo" : "Draft saved"}</small>
          ) : null}
          {issue ? (
            <button className="fix" type="button" onClick={focusIssue}>
              {issue[1]}
            </button>
          ) : (
            <span className="preview">
              {t("IMC")}{" "}
              {bmi.toLocaleString(pt ? "pt-BR" : "en-US", {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
            </span>
          )}
        </div>
        {skip && (
          <button type="button" className="cancel skip-profile" onClick={skip}>
            {pt ? "Pular" : "Skip"}
          </button>
        )}
        <Button size="sm" type="submit">
          {t("Salvar perfil")}
        </Button>
      </DialogActions>
    </form>
  );
}
export function Science({ pt }: { pt: boolean }) {
  const t = translator(pt);
  return (
    <Accordion type="multiple">
      <AccordionItem value="safety">
        <AccordionTrigger>
          {pt ? "Saúde e alergias" : "Health and allergies"}
        </AccordionTrigger>
        <AccordionContent>
          <p>
            {pt
              ? "Para adultos. Não use metas automáticas durante gestação ou amamentação, em caso de transtorno alimentar, diabetes, doença renal ou dieta prescrita. Procure orientação individual de médico ou nutricionista. O app não avalia a adequação de uma dieta nem garante resultados."
              : "For adults. Avoid automated targets during pregnancy or breastfeeding, or with an eating disorder, diabetes, kidney disease or a prescribed diet. Ask a doctor or dietitian for individual advice. The app cannot assess dietary adequacy or guarantee results."}
          </p>
          <p>
            {pt
              ? "Filtros de dieta não detectam alérgenos. Confira cada ingrediente e substituição, avisos de traços e risco de contato cruzado. Confirme com o fornecedor quando houver dúvida."
              : "Diet filters do not detect allergens. Check each ingredient and substitution, precautionary labels and cross-contact risks. Ask the supplier if unsure."}
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="privacy">
        <AccordionTrigger>
          {pt ? "Privacidade e dados" : "Privacy and data"}
        </AccordionTrigger>
        <AccordionContent>
          <p>
            {pt
              ? "O perfil, a foto opcional, as respostas de saúde, os planos e os lembretes ficam neste navegador para personalizar as sugestões. Não há conta nem sincronização do perfil. Quem usa este navegador pode ver seus dados e notificações podem aparecer na tela bloqueada."
              : "Your profile, optional photo, health answers, plans and reminders stay in this browser to personalise suggestions. There is no account or profile sync. Others using this browser may see your data. Alerts may appear on the lock screen."}
          </p>
          <p>
            {pt
              ? "Consulte e corrija os dados no perfil e nas configurações. Limpar os dados deste site no navegador apaga os registros locais, inclusive rascunhos, sem recuperação pelo app. Exclua à parte arquivos exportados e eventos do calendário."
              : "Review and correct details in your profile and settings. Clearing this site’s data in the browser removes local records including drafts. The app cannot recover them. Delete exported files and calendar events separately."}
          </p>
          <p>
            {pt
              ? "Ao acessar o app e buscar atualizações, a hospedagem recebe dados técnicos como IP e navegador. Ao carregar vídeos ou abrir links, serviços externos podem processar esses dados em outros países, conforme suas políticas."
              : "Hosting receives technical details such as IP address and browser when you visit or check for updates. Loading videos or opening links lets external services process technical data, potentially abroad, under their own policies."}{" "}
            <a href="https://vercel.com/legal/privacy-policy">Vercel</a> ·{" "}
            <a href="https://policies.google.com/privacy">Google / YouTube</a>
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="rights">
        <AccordionTrigger>
          {pt ? "Direitos e orientações locais" : "Rights and local guidance"}
        </AccordionTrigger>
        <AccordionContent>
          <p>
            {pt
              ? "Seus direitos legais de consumidor e de proteção de dados permanecem válidos. Conforme a lei aplicável, você pode solicitar acesso, correção ou exclusão e reclamar à autoridade competente. Consulte os canais locais."
              : "Applicable consumer guarantees and privacy rights remain in place. Depending on local law you may request access, correction or deletion and complain to the relevant authority. See local guidance."}
          </p>
          <p>
            {pt ? "Nova Zelândia" : "New Zealand"} ·{" "}
            <a href="https://www.privacy.org.nz/privacy-principles/">OPC</a> ·{" "}
            <a href="https://www.consumerprotection.govt.nz/general-help/consumer-laws/consumer-guarantees-act">
              Consumer Protection
            </a>
          </p>
          <p>
            {pt ? "Austrália" : "Australia"} ·{" "}
            <a href="https://www.oaic.gov.au/privacy/your-privacy-rights">
              OAIC
            </a>{" "}
            ·{" "}
            <a href="https://www.accc.gov.au/consumers/buying-products-and-services/consumer-rights-and-guarantees">
              ACCC
            </a>
          </p>
          <p>
            {pt ? "Brasil" : "Brazil"} ·{" "}
            <a href="https://www.gov.br/anpd/pt-br/assuntos/titular-de-dados/direito-dos-titulares">
              ANPD / LGPD
            </a>{" "}
            ·{" "}
            <a href="https://planalto.gov.br/ccivil_03/leis/l8078compilado.htm">
              CDC
            </a>
          </p>
          <p>
            {pt ? "Alergênicos e rótulos" : "Allergens and labels"} ·{" "}
            <a href="https://www.foodstandards.gov.au/consumer/labelling/allergen-labelling">
              FSANZ
            </a>{" "}
            ·{" "}
            <a href="https://www.gov.br/anvisa/pt-br/assuntos/alimentos/rotulagem">
              Anvisa
            </a>
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="topic-1">
        <AccordionTrigger>{t("Energia e atividade")}</AccordionTrigger>
        <AccordionContent>
          <p>
            {t("A equação de ")}
            <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/">
              Mifflin–St Jeor
            </a>
            {t(
              " estima o repouso em kcal/dia com 10 × kg + 6,25 × cm − 5 × idade, somando 5 para homens ou subtraindo 161 para mulheres. Multiplicamos por 1,4 / 1,5 / 1,55 / 1,75 / 1,9 conforme a atividade. São aproximações do app, inspiradas na escala do ",
            )}
            <a href="https://www.niddk.nih.gov/bwp">NIDDK</a>.{" "}
            <a href="https://pubmed.ncbi.nlm.nih.gov/23631843/">
              {pt
                ? "Precisão da estimativa por faixa de IMC"
                : "Estimate accuracy across BMI ranges"}
            </a>
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="topic-3">
        <AccordionTrigger>{t("Limites do planejador")}</AccordionTrigger>
        <AccordionContent>
          <p>
            {t("Usamos o ")}
            <a href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html">
              {t("IMC")}
            </a>
            {t(
              " apenas como triagem. Por cautela, aceitamos 18,5 a menos de 35, perda a partir de 20 e ganho abaixo de 25. O ajuste de 5–15% tem teto de 500 kcal. Bloqueamos metas abaixo do repouso ou de 1.200 kcal (F) / 1.500 kcal (M), e acima de 4.000. São regras do produto, sem garantia de segurança individual ou ritmo de mudança de peso. Procure orientação profissional, especialmente em condições clínicas.",
            )}
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="topic-5">
        <AccordionTrigger>
          {t("Proteína, carboidrato e gordura")}
        </AccordionTrigger>
        <AccordionContent>
          <p>
            {t(
              "Para adultos saudáveis, a referência de proteína é 0,8 g/kg/dia. A ",
            )}
            <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/">ISSN</a>
            {t(
              " descreve 1,4 a 2 g/kg para muitos praticantes de exercícios. O app restringe a até 1,2 com pouca atividade. No padrão, reservamos 25% das calorias para gordura, 10–30% para proteína e o restante para carboidratos, dentro das ",
            )}
            <a href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html">
              {t("faixas de referência")}
            </a>
            .
          </p>
          <p>
            {t(
              "O planejado inclui todas as refeições do dia. O consumido soma apenas as marcadas como consumidas. Usamos valores típicos aproximados por 100 g, sem validação por marca. Consulte o ",
            )}
            <a href="https://fdc.nal.usda.gov/">FoodData Central</a>
            {t(
              " e rótulos. Cada grama de proteína ou carboidrato conta 4 kcal e de gordura, 9. A divisão por refeição é uma convenção. Porções priorizam calorias, e os macros reais do plano podem divergir das metas. Não avaliamos micronutrientes ou alergias.",
            )}
          </p>
          <p>
            {pt
              ? "Volumes em mL, unidades e fatias são aproximados. Usamos pesos em gramas nos cálculos e densidades estimadas para converter líquidos. Confira o rótulo."
              : "Volumes in mL, pieces and slices are approximate. Calculations use grams and estimated densities for liquids. Check the package."}{" "}
            <a href="https://www.fao.org/fileadmin/templates/food_composition/documents/density_DB_v2_0_01.pdf">
              FAO/INFOODS
            </a>
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="topic-7">
        <AccordionTrigger>{t("Preparo semanal")}</AccordionTrigger>
        <AccordionContent>
          <p>
            {pt
              ? "Lave as mãos e separe alimentos crus dos prontos. Cozinhe bem carnes, aves e ovos. Refrigere em recipientes rasos em até duas horas, ou uma hora acima de 32 °C. Mantenha a até 4 °C. Para arroz, resfrie em até uma hora e consuma em até 24 horas ou congele. Congele cedo as porções destinadas ao restante da semana. Descongele na geladeira e reaqueça uma única vez, acima de 75 °C no centro."
              : "Wash hands and keep raw food separate from ready-to-eat food. Cook meat, poultry and eggs thoroughly. Chill in shallow containers within two hours, or one hour above 32 °C. Keep at 4 °C or colder. Cool rice within one hour and eat within 24 hours or freeze. Freeze later portions early. Thaw in the fridge and reheat once to above 75 °C throughout."}{" "}
            <a href="https://www.mpi.govt.nz/food-safety-home/preparing-and-storing-food-safely-at-home/safe-food-preparation-cooking-and-storage-at-home">
              MPI
            </a>{" "}
            ·{" "}
            <a href="https://www.food.gov.uk/print/pdf/node/4286#page=2">FSA</a>
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="topic-9">
        <AccordionTrigger>{t("Instalação")}</AccordionTrigger>
        <AccordionContent>
          <div className="install-guide">
            <h4>iPhone</h4>
            <p>
              <b>Safari</b> ·{" "}
              {pt
                ? "Menu da página → Compartilhar → Adicionar à Tela de Início. Ative Abrir como App da Web e toque em Adicionar."
                : "Page menu → Share → Add to Home Screen. Turn on Open as Web App and tap Add."}
            </p>
            <p>
              <b>Chrome / Firefox</b> ·{" "}
              {pt
                ? "Na barra de endereço, toque em Compartilhar → Adicionar à Tela de Início → Adicionar. Se a opção não aparecer ou o atalho abrir uma aba, use o Safari."
                : "In the address bar, tap Share → Add to Home Screen → Add. If unavailable or the shortcut opens a tab, try Safari."}
            </p>
            <h4>Android</h4>
            <p>
              <b>Chrome</b> ·{" "}
              {pt
                ? "Menu ⋮ → Instalar e criar atalho ou Adicionar à tela inicial → Instalar. Criar atalho pode abrir uma aba do navegador."
                : "Menu ⋮ → Install and create shortcut or Add to Home screen → Install. A shortcut may open a browser tab."}
            </p>
            <p>
              <b>Firefox</b> ·{" "}
              {pt
                ? "Menu → Instalar → Adicionar automaticamente ou arraste o ícone para a tela inicial."
                : "Menu → Install → Add automatically, or drag the icon to the home screen."}
            </p>
            <p>
              {pt
                ? "Abra pelo ícone e aguarde “Disponível offline”. Vídeos e links externos exigem internet. Limpar os dados do site apaga o perfil, o plano e os favoritos deste navegador."
                : "Open from the icon and wait for “Available offline”. Videos and external links need internet. Clearing site data erases your profile, plan and favorites in this browser."}
            </p>
          </div>
        </AccordionContent>
      </AccordionItem>
    </Accordion>
  );
}

export function Units({
  pt,
  imperial,
  choose,
}: {
  pt: boolean;
  imperial: boolean;
  choose: (v: boolean) => void;
}) {
  return (
    <Segmented
      role="group"
      className="units"
      aria-label={pt ? "Unidades" : "Units"}
    >
      {[
        pt ? "Métrico · kg, cm" : "Metric · kg, cm",
        pt ? "Imperial · lb, pol" : "Imperial · lb, in",
      ].map((text, i) => (
        <ToggleButton
          key={i}
          type="button"
          aria-pressed={imperial === !!i}
          onClick={() => {
            if (imperial !== !!i) choose(!!i);
          }}
        >
          {text}
        </ToggleButton>
      ))}
    </Segmented>
  );
}
export function switchRaw(
  raw: Record<string, string>,
  from: boolean,
  to: boolean,
) {
  if (from === to) return raw;
  const next = { ...raw };
  for (const k of ["weight", "height"]) {
    const keep = k + ":" + from,
      restore = k + ":" + to;
    if (k in raw) next[keep] = raw[k];
    delete next[k];
    if (restore in raw) next[k] = raw[restore];
    delete next[restore];
  }
  return next;
}

function MacroChart({ target, pt }: { target: number[]; pt: boolean }) {
  const [energy, protein, carbs] = target;
  const first = (100 * protein * 4) / energy;
  const second = first + (100 * carbs * 4) / energy;
  const shares = [
    Math.round(first),
    Math.round(second) - Math.round(first),
    100 - Math.round(second),
  ];
  const labels = pt
    ? ["Proteína", "Carboidratos", "Gordura"]
    : ["Protein", "Carbs", "Fat"];
  const colors = ["#f47e53", "#edb731", "#9870dc"];
  return (
    <div className="macro-chart">
      <div
        className="macro-pie"
        style={{
          background: `conic-gradient(${colors[0]} 0 ${first}%, ${colors[1]} ${first}% ${second}%, ${colors[2]} ${second}% 100%)`,
        }}
      >
        <div>
          <b>{energy.toLocaleString(pt ? "pt-BR" : "en-US")}</b>
          <span>{pt ? "kcal/dia" : "kcal/day"}</span>
        </div>
      </div>
      <dl aria-label={pt ? "Distribuição das calorias" : "Share of calories"}>
        {labels.map((label, i) => (
          <div key={label}>
            <dt>{label}</dt>
            <dd>{Math.round(target[i + 1])} g</dd>
            <dd>{shares[i]}%</dd>
            <div aria-hidden="true" className="share-track">
              <span style={{ background: colors[i], width: shares[i] + "%" }} />
            </div>
          </div>
        ))}
      </dl>
    </div>
  );
}
