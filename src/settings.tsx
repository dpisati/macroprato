import { translator } from "./i18n";
import { useLayoutEffect, useRef } from "react";
import { Button } from "./button";
import { calculate, type Profile } from "./plan";
export function ProfileForm({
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
  const { error, target } = calculate(x);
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
    change(
      { ...x, [k]: valid && Number.isFinite(value) ? value : 0 },
      { ...drafts, [k]: v },
      imperial,
    );
  }
  function validation(): [keyof Profile, string] | null {
    const bmi = x.weight / (x.height / 100) ** 2;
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
    if (bmi < 18.5 || bmi >= 30)
      return [
        "weight",
        pt
          ? "IMC fora de 18,5 a <30. Consulte nutricionista."
          : "BMI outside 18.5 to <30. Consult a dietitian.",
      ];
    if ((x.goal < 0 && bmi < 20) || (x.goal > 0 && bmi >= 25))
      return [
        "goal",
        pt
          ? "Para este IMC, escolha manter."
          : "Choose maintenance for this BMI.",
      ];
    if (x.risk !== 0)
      return [
        "risk",
        x.risk === -1
          ? pt
            ? "Responda à triagem de saúde."
            : "Answer the health question."
          : pt
            ? "Procure orientação individual."
            : "Seek individual guidance.",
      ];
    if (error) {
      if (error.startsWith("Revise")) {
        if (x.activity < 1.55 && x.protein > 1.2)
          return [
            "protein",
            pt
              ? "Use até 1,2 g/kg nesta atividade."
              : "Use up to 1.2 g/kg at this activity level.",
          ];
        const low = x.weight * x.protein * 4 < target[0] * 0.1;
        return [
          "protein",
          low
            ? pt
              ? "Aumente a proteína."
              : "Increase protein."
            : pt
              ? "Reduza a proteína."
              : "Reduce protein.",
        ];
      }
      return [
        x.goal ? "pace" : "activity",
        pt
          ? "Meta fora do limite. Revise o ritmo ou a atividade."
          : "Target out of range. Review pace or activity.",
      ];
    }
    return null;
  }
  const issue = validation();
  function focusIssue() {
    if (!issue) return;
    const field = form.current?.querySelector<HTMLElement>(
      '[name="' + issue[0] + '"]',
    );
    field?.focus();
    field?.scrollIntoView({ block: "center" });
  }
  function field(
    k: keyof Profile,
    title: string,
    options?: [number, string][],
  ) {
    const props = {
      value: Number(x[k]) || (options ? 0 : ""),
      onChange: (e: { target: { value: string } }) =>
        change({ ...x, [k]: Number(e.target.value) }, drafts, imperial),
    };
    return (
      <label>
        {title}
        {options ? (
          <select name={k} aria-invalid={issue?.[0] === k} {...props}>
            {options.map(([n, l]) => (
              <option key={n} value={n}>
                {l}
              </option>
            ))}
          </select>
        ) : (
          <input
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
        else if (!error) save(x);
      }}
    >
      <div className="profile-body">
        <div
          role="group"
          className="units"
          aria-label={pt ? "Unidades" : "Units"}
        >
          {[
            pt ? "Métrico · kg, cm" : "Metric · kg, cm",
            pt ? "Imperial · lb, pol" : "Imperial · lb, in",
          ].map((text, i) => (
            <button
              key={i}
              type="button"
              aria-pressed={imperial === !!i}
              onClick={() => {
                if (imperial !== !!i) {
                  change(
                    x,
                    Object.fromEntries(
                      Object.entries(drafts).filter(
                        ([key]) => key === "age" || !x[key as keyof Profile],
                      ),
                    ),
                    !!i,
                  );
                }
              }}
            >
              {text}
            </button>
          ))}
        </div>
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
          {field(
            "count",
            t("Refeições por dia"),
            [3, 4, 5, 6].map((i) => [i, String(i)]),
          )}
          {field(
            "protein",
            t("Proteína (g/kg/dia)"),
            [0.8, 1, 1.2, 1.4, 1.6, 1.8, 2].map((i) => [
              i,
              i.toLocaleString(pt ? "pt-BR" : "en-US"),
            ]),
          )}
        </div>
        {field(
          "risk",
          pt
            ? "Gestação, lactação, diabetes, doença renal, transtorno alimentar ou dieta médica?"
            : "Pregnancy, nursing, diabetes, kidney disease, eating disorder or medical diet?",
          [
            [-1, t("Selecione para continuar")],
            [0, t("Nenhuma dessas condições")],
            [1, t("Sim ou tenho dúvida")],
          ],
        )}
      </div>
      <div className="profile-actions">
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
              {pt ? "Meta " : "Target "}
              {target[0]} kcal
            </span>
          )}
        </div>
        <Button type="submit">{t("Salvar perfil")}</Button>
      </div>
    </form>
  );
}
export function Science({ pt }: { pt: boolean }) {
  const t = translator(pt);
  return (
    <>
      <h3>{t("Energia e atividade")}</h3>
      <p>
        {t("A equação de ")}
        <a href="https://pubmed.ncbi.nlm.nih.gov/2305711/">Mifflin–St Jeor</a>
        {t(
          " estima o repouso em kcal/dia com 10 × kg + 6,25 × cm − 5 × idade, somando 5 para homens ou subtraindo 161 para mulheres. Multiplicamos por 1,4 / 1,5 / 1,55 / 1,75 / 1,9 conforme a atividade. São aproximações do app, inspiradas na escala do ",
        )}
        <a href="https://www.niddk.nih.gov/bwp">NIDDK</a>.
      </p>
      <h3>{t("Limites do planejador")}</h3>
      <p>
        {t("Usamos o ")}
        <a href="https://www.cdc.gov/bmi/adult-calculator/bmi-categories.html">
          {t("IMC")}
        </a>
        {t(
          " apenas como triagem. Por cautela, aceitamos 18,5 a menos de 30, perda a partir de 20 e ganho abaixo de 25. O ajuste de 5–15% tem teto de 500 kcal. Bloqueamos metas abaixo do repouso ou de 1.200 kcal (F) / 1.500 kcal (M), e acima de 4.000. São regras do produto, sem garantia de segurança individual ou ritmo de mudança de peso. Procure orientação profissional, especialmente em condições clínicas.",
        )}
      </p>
      <h3>{t("Proteína, carboidrato e gordura")}</h3>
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
      <h3>{t("Preparo semanal")}</h3>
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
      <h3>{t("Instalação")}</h3>
      <p>
        {t(
          "Em produção, abra o menu do navegador e escolha instalar ou adicionar à tela de início. Aguarde “Disponível offline”. Links externos exigem internet. Limpar os dados deste site remove o perfil e os favoritos.",
        )}
      </p>
    </>
  );
}
