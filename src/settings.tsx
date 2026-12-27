import {
  Accordion,
  AccordionTrigger,
  AccordionContent,
  AccordionItem,
  DialogActions,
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

import { calculate, type Profile } from "./plan";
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
  const issue = validation();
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
  function field(
    k: keyof Profile,
    title: string,
    options?: [number, string][],
  ) {
    const props = {
      value: k === "count" && mixed ? "" : Number(x[k]) || (options ? 0 : ""),
      onChange: (e: { target: { value: string } }) =>
        change(
          {
            ...x,
            [k]: Number(e.target.value),
            ...(k === "count" ? { weekly: undefined, counts: undefined } : {}),
          },
          drafts,
          imperial,
        ),
    };
    return (
      <label>
        {title}
        {options ? (
          <Select name={k} aria-invalid={issue?.[0] === k} {...props}>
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
      </label>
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
              " descreve 1,4 a 2 g/kg para muitos praticantes de exercícios. O app restringe a até 1,2 com pouca atividade. Reservamos 25% das calorias para gordura, 10–30% para proteína e o restante para carboidratos, dentro das ",
            )}
            <a href="https://www.canada.ca/en/health-canada/services/food-nutrition/healthy-eating/dietary-reference-intakes/tables/reference-values-macronutrients.html">
              {t("faixas de referência")}
            </a>
            .
          </p>
          <p>
            {t(
              "O resumo mostra o planejado, não o consumo. Usamos valores típicos aproximados por 100 g, sem validação por marca. Consulte o ",
            )}
            <a href="https://fdc.nal.usda.gov/">FoodData Central</a>
            {t(
              " e rótulos. Cada grama de proteína ou carboidrato conta 4 kcal e de gordura, 9. A divisão por refeição é uma convenção. Porções priorizam calorias, e os macros reais do plano podem divergir das metas. Não avaliamos micronutrientes ou alergias.",
            )}
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="topic-7">
        <AccordionTrigger>{t("Preparo semanal")}</AccordionTrigger>
        <AccordionContent>
          <p>
            <a href="https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety">
              {t("Refrigere rapidamente")}
            </a>
            {t(
              " em recipientes rasos, em até duas horas ou uma hora acima de 32 °C. Mantenha a até 4 °C. Para ",
            )}
            <a href="https://www.foodsafety.gov/food-safety-charts/cold-food-storage-charts">
              {t("sobras de carnes cozidas")}
            </a>
            {t(
              ", o prazo usual é de 3 a 4 dias. Congele antecipadamente o restante.",
            )}
          </p>
        </AccordionContent>
      </AccordionItem>
      <AccordionItem value="topic-9">
        <AccordionTrigger>{t("Instalação")}</AccordionTrigger>
        <AccordionContent>
          <p>
            {t(
              "Em produção, abra o menu do navegador e escolha instalar ou adicionar à tela de início. Aguarde “Disponível offline”. Links externos exigem internet. Limpar os dados deste site remove o perfil e os favoritos.",
            )}
          </p>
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
