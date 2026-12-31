import { CountStepper } from "./ui/CountStepper";
import { diets } from "./catalog";
import { macroRange, dailyCounts, distribution } from "./plan";
import { macroLegend, macroOrder } from "./macroLegend";
import {
  compatibleProtein,
  proteinNotice,
  explainLimit,
  proteins,
} from "./onboarding";
import { HelpNote } from "./ui";
import {
  Popover,
  PopoverAnchor,
  PopoverPanel,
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
  SegmentedChoice,
  ProgressBar,
} from "./ui";
import {
  Share,
  EllipsisVertical,
  SquarePlus,
  Download,
  WifiOff,
  Database,
  Check,
} from "lucide-react";

import { translator } from "./i18n";
import { useLayoutEffect, useRef, useState } from "react";

import { calculate, rebalance, type Profile } from "./plan";
function MacroRing({first, second, colors, exact, highlighted}: Pick<ReturnType<typeof macroLegend>, "first" | "second" | "colors" | "exact"> & { highlighted?: number | null }) {
  return (
    <svg viewBox="0 0 100 100">
      {macroOrder.map((i) => (
        <circle
          key={i}
          cx="50"
          cy="50"
          r="44"
          pathLength="100"
          stroke={colors[i]}
          fill="none"
          strokeDasharray={`${exact[i]} ${100 - exact[i]}`}
          strokeDashoffset={-[0, first, second][i]}
          data-highlight={highlighted === i}
        />
      ))}
    </svg>
  );
}

function ExampleMeal({ pt }: { pt: boolean }) {
  const meal = [600, 30, 75, 20];
  const legend = macroLegend(meal, pt);
  const roles = pt
    ? ["Formação e reparo dos tecidos", "Energia para o dia", "Absorção de vitaminas"]
    : ["Tissue growth and repair", "Energy for the day", "Vitamin absorption"];
  return (
    <section className="welcome-macros">
      <strong>{pt ? "Macronutrientes de uma refeição" : "Macros in a meal"}</strong>
      <div className="example-chart">
        <div className="macro-pie">
          <MacroRing {...legend} />
          <div><strong>{legend.energy}</strong><span>kcal</span></div>
        </div>
        <dl>
          {macroOrder.map(i => (
            <div key={i}>
              <dt><i aria-hidden style={{ background: legend.colors[i] }} />{legend.labels[i]}</dt>
              <dd>{meal[i+1]} g</dd>
              <dd>{legend.shares[i]}%</dd>
              <dd>{roles[i]}</dd>
            </div>
          ))}
        </dl>
      </div>
      <p>{pt ? "Exemplo de refeição. As porcentagens mostram quanto das calorias vem de cada macro." : "Example meal. Percentages show how much of the energy comes from each macro."}</p>
    </section>
  );
}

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
export function profileIssue(
  x: Profile,
  pt: boolean,
  imperial: boolean,
): [keyof Profile, string] | null {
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
  return (
    validation() ??
    (!x.macroShares &&
    manualCarbs &&
    (!(x.carbGrams && x.carbGrams > 0) ||
      4 * (x.weight * x.protein + x.carbGrams) >= calculate(x).target[0])
      ? [
          "carbGrams",
          pt
            ? "Ajuste os carboidratos para sobrar energia para gordura"
            : "Adjust carbs to leave energy for fat",
        ]
      : null)
  );
}
export function ProfileForm({
  replay,
  food,
  skip,
  review,
  health,
  missing,
  pt,
  fields: x,
  raw: initialRaw,
  imperial,
  change: persist,
  save,
  failure,
  dirty,
}: {
  pt: boolean;
  food: (section: "preferences" | "avoid") => React.ReactNode;
  replay: boolean;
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
  const [step, setStep] = useState(!replay && (dirty || !missing) ? 1 : 0);
  const [attempted, validate] = useState(false);
  useLayoutEffect(() => {
    if (!skip) return;
    const heading = form.current?.querySelector<HTMLElement>(".welcome-title");
    heading?.focus({ preventScroll: true });
    const body = form.current?.querySelector(".profile-body");
    if (body) body.scrollTop = 0;
  }, [step]);
  // Keep typed decimals intact even after a valid edit clears the stored draft.
  const [drafts, setRaw] = useState(initialRaw);
  function change(
    fields: Profile,
    raw: Record<string, string>,
    units: boolean,
  ) {
    setRaw(raw);
    persist(fields, raw, units);
  }
  const preview = x;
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
    const updated = { ...x, [k]: valid && Number.isFinite(value) ? value : 0 };
    if (
      updated.pattern === 3 &&
      !updated.macroShares &&
      updated.carbGrams == null &&
      next.carbGrams === undefined
    ) {
      const standard = calculate({ ...updated, pattern: 0 });
      if (!standard.error) updated.carbGrams = Math.round(standard.target[2]);
    }
    change(updated, next, imperial);
  }
  const manualCarbs = x.pattern === 2 || x.pattern === 3;
  const issue = profileIssue(x, pt, imperial);
  const bmi = x.weight / (x.height / 100) ** 2;
  const { reason, target, tdee, rest, proteinWarning } = calculate(preview);
  const showProteinNote = !issue && proteinWarning;
  const correction = showProteinNote ? compatibleProtein(preview) : undefined;
  const canPlot =
    !issue && !reason && target.every((v) => Number.isFinite(v) && v > 0);
  const tr = (en: string, br: string) => (pt ? br : en);
  const note = issue
    ? issue[1]
    : reason
      ? explainLimit(preview, pt)
      : missing
        ? tr(
            "Confirm your measurements, age, activity and goal to calculate daily targets.",
            "Confirme medidas, idade, atividade e objetivo para calcular as metas diárias.",
          )
        : tr("Daily target", "Meta diária") + " " + target[0] + " kcal";
  function focusIssue() {
    if (!issue) return;
    const field = form.current?.querySelector<HTMLElement>(
      '[name="' + issue[0] + '"]',
    );
    field?.focus();
    field?.scrollIntoView({ block: "center" });
  }
  const daily = Array.from({ length: 7 }, (_, i) => dailyCounts(x, i));
  function countControl(snack: boolean) {
    const values = daily.map((v) => (snack ? v.snacks : v.mains));
    return (
      <CountStepper
        id={snack ? "nutrition-snacks" : "nutrition-count"}
        pt={pt}
        snack={snack}
        values={values}
        onChange={counts => change({
          ...x,
          ...distribution(
            snack ? daily.map(d => d.mains) : counts,
            snack ? counts : daily.map(d => d.snacks),
          ),
        }, drafts, imperial)}
      />
    );
  }
  const fmt = (n: number) =>
    n.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 2 });
  const adjustment = (pace: number) => {
    const result = calculate({ ...preview, pace });
    const amount = result.target[0];
    const difference = (amount < tdee ? "−" : "+") + fmt(Math.abs(amount - tdee)) + " kcal";
    return { amount, difference, reason: result.reason };
  };
  const paceColumns = !issue && !["profile", "goal"].includes(reason)
    ? {
        label: tr("Change", "Ajuste"),
        detail: tr("Daily difference", "Diferença diária"),
        describe: (value: string) => adjustment(Number(value)).difference,
      }
    : undefined;
  const activities: [number, string, string][] = [
    [
      1.4,
      tr("Sedentary", "Sedentária"),
      tr(
        "Mostly seated, little walking.",
        "Maior parte do dia sentado, poucos deslocamentos a pé.",
      ),
    ],
    [
      1.5,
      t("Leve · caminhadas ocasionais"),
      tr(
        "Desk work with walks and errands.",
        "Trabalho sentado, com caminhadas e tarefas do dia a dia.",
      ),
    ],
    [
      1.55,
      t("Moderada · treino regular"),
      tr(
        "Regular training plus everyday walking.",
        "Treino regular e deslocamentos a pé.",
      ),
    ],
    [
      1.75,
      t("Alta · treino intenso frequente"),
      tr(
        "Active work and frequent hard training.",
        "Trabalho ativo e treino intenso frequente.",
      ),
    ],
    [
      1.9,
      tr("Very high", "Muito alta"),
      tr(
        "Heavy physical work or prolonged intense training.",
        "Trabalho físico pesado ou treinos intensos prolongados.",
      ),
    ],
  ];
  const help: Partial<Record<keyof Profile, string>> = {
    activity: tr(
      "Choose a typical week, including everyday movement. The app multiplies estimated resting energy by this activity factor to estimate daily energy use.",
      "Considere uma semana típica, incluindo os movimentos do dia a dia. O app multiplica a energia estimada em repouso por esse fator para calcular o gasto diário.",
    ),
    pace: tr(
      "Optional. The app starts at 10%. For weight loss it subtracts calories from your estimated daily use. For gain it adds them. Maintaining weight uses 0%. A larger percentage changes the calorie target more. It cannot predict how fast your weight will change.",
      "Opcional. O app começa com 10%. Para perder peso, desconta calorias do gasto diário estimado. Para ganhar, soma. Para manter, usa 0%. Um percentual maior muda mais a meta de calorias. Isso não prevê a velocidade da mudança de peso.",
    ),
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
  };
  function field(
    k: keyof Profile,
    title: string,
    options?: [number, string][],
  ) {
    const props = {
      value: Number(x[k]) || (options ? 0 : ""),
      onValueChange: (value: string) => {
        change(
          {
            ...x,
            [k]: Number(value),
          },
          k === "protein" ? { ...drafts, proteinSelected: "yes" } : drafts,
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
              {k === "activity" && !issue && !reason && (
                <HelpNote
                  title={tr("Estimated daily use", "Gasto diário estimado")}
                >
                  {fmt(rest)} kcal × {fmt(x.activity)} ≈ {fmt(tdee)} kcal
                </HelpNote>
              )}
              {k === "protein" && (
                <HelpNote
                  title={tr("When changing this value", "Ao mudar este valor")}
                >
                  {tr(
                    "Check the preview below. With standard targets, more protein leaves less energy for carbs. You can keep a value outside the suggested range.",
                    "Veja a prévia abaixo. No padrão, mais proteína deixa menos energia para carboidratos. Você pode manter um valor fora da faixa sugerida.",
                  )}
                </HelpNote>
              )}
              {k === "carbGrams" && !issue && !reason && (
                <HelpNote title={tr("Energy split", "Distribuição de energia")}>
                  {fmt(target[2])} g × 4 kcal/g = {fmt(target[2] * 4)} kcal ·{" "}
                  {Math.round((target[2] * 400) / target[0])}%
                </HelpNote>
              )}
              {k === "pace" && paceColumns && (
                  <>
                    <HelpNote
                      title={tr("Estimated maintenance", "Para manter o peso")}
                    >
                      {fmt(tdee)} kcal {x.goal < 0 ? "−" : "+"}{" "}
                      {fmt(Math.abs(target[0] - tdee))} kcal = {fmt(target[0])}{" "}
                      kcal
                    </HelpNote>
                    <table className="activity-guide" aria-label={title}>
                      <thead>
                        <tr>
                          <th>{paceColumns.label}</th>
                          <th>{paceColumns.detail}</th>
                          <th>{tr("Target", "Meta")}</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[5, 10, 15].map((pace) => {
                          const { amount, difference, reason } = adjustment(pace);
                          return (
                            <tr
                              key={pace}
                              aria-current={
                                x.pace === pace ? "true" : undefined
                              }
                            >
                              <th scope="row">{pace}%</th>
                              <td>{difference}</td>
                              <td>
                                {reason === "energy"
                                  ? tr("Out of range", "Fora do limite")
                                  : fmt(amount) + " kcal"}
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </>
                )}
              {k === "activity" && (
                <table className="activity-guide" aria-label={title}>
                  <thead>
                    <tr>
                      <th scope="col">{tr("Level", "Nível")}</th>
                      <th scope="col">
                        {tr("Example routine", "Exemplo de rotina")}
                      </th>
                      <th scope="col">{tr("Factor", "Fator")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activities.map(([factor, label, example]) => (
                      <tr
                        key={factor}
                        aria-current={
                          x.activity === factor ? "true" : undefined
                        }
                      >
                        <th scope="row">{label.split(" · ")[0]}</th>
                        <td>{example}</td>
                        <td>×{fmt(factor)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </InfoButton>
          )}
        </div>
        {options ? (
          <Select
            columns={k === "pace" ? paceColumns : undefined}
            id={"nutrition-" + k}
            name={k}
            aria-invalid={issue?.[0] === k}
            aria-describedby={
              k === "protein" && showProteinNote ? "protein-help" : undefined
            }
            {...props}
          >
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
            onFocus={(e) => e.currentTarget.select()}
            onClick={(e) => {
              if (e.detail === 1) e.currentTarget.select();
            }}
          />
        )}
      </div>
    );
  }
  const measurements = (
    <>
      {" "}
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
    </>
  );
  const routine = (
    <>
      {field(
        "activity",
        t("Atividade habitual"),
        activities.map(([factor, label]) => [factor, label]),
      )}
      <div className="pair">
        {field("goal", t("Objetivo"), [
          [-1, t("Perder peso")],
          [0, t("Manter peso")],
          [1, t("Ganhar peso")],
        ])}
        {x.goal !== 0 &&
          field("pace", tr("Calorie adjustment", "Ajuste de calorias"), [
            [5, "5%"],
            [10, tr("10% · default", "10% · padrão")],
            [15, "15%"],
          ])}
      </div>
      <div className="pair">
        {countControl(false)}
        {countControl(true)}
      </div>
    </>
  );
  if (skip) {
    const titles = [
      tr("Welcome to MealMate", "Boas-vindas ao MealMate"),
      tr("A little about you", "Um pouco sobre você"),
      tr("Your daily routine", "Sua rotina"),
      tr("What do you enjoy?", "O que você gosta de comer?"),
      tr("What should we leave out?", "O que fica de fora?"),
    ];
    const descriptions = [
      tr(
        "Plan meals and snacks around your tastes, routine and goals.",
        "Planeje refeições e lanches de acordo com seus gostos, rotina e objetivos.",
      ),
      tr(
        "Your measurements, age and sex help estimate daily energy needs. These estimates are for adults aged 20–64. Your answers stay on this device.",
        "Peso, altura, idade e sexo ajudam a estimar a energia que você usa por dia. As estimativas são para adultos de 20 a 64 anos. Os dados ficam neste dispositivo.",
      ),
      tr(
        "Activity and your goal help us estimate portions. Choose your diet and how many meals and snacks to fit into each day.",
        "Sua atividade e seu objetivo ajudam a estimar as porções. Escolha a dieta e quantas refeições e lanches cabem no seu dia.",
      ),
      tr(
        "Choose as many favourites as you like. We’ll prioritise them when suggesting meals. Leave this blank for more variety.",
        "Marque quantas opções quiser. Vamos dar preferência a elas nas sugestões. Para variar mais, deixe em branco.",
      ),
      tr(
        "Exclude ingredients from suggestions, even if they’re in a favourite. For allergies, check labels and cross-contact risks. You can also set allergy filters in Settings.",
        "Exclua ingredientes das sugestões, mesmo nos favoritos. Em caso de alergia, confira rótulos e risco de contato cruzado. Há filtros de alergia nas configurações.",
      ),
    ];
    const last = step === titles.length - 1;
    function move(next: number) {
      validate(false);
      setStep(next);
    }
    return (
      <form
        ref={form}
        noValidate
        className="welcome-plan"
        data-step={step}
        onSubmit={(e) => {
          e.preventDefault();
          if (step === 1 && issue) {
            validate(true);
            focusIssue();
            return;
          }
          if (!last) move(step + 1);
          else save(x);
        }}
      >
        <div className="welcome-art" aria-hidden="true" />
        <div className="welcome-progress">
          <span>
            {tr("Step", "Etapa")} {step + 1} / {titles.length}
          </span>
          <ProgressBar
            value={step + 1}
            max={titles.length}
            label={tr("Setup progress", "Progresso")}
          />
        </div>
        <ControlGroup uiSize="sm" className="profile-body nutrition-fields">
          <div className="welcome-copy">
            <h3 className="welcome-title" tabIndex={-1}>
              {titles[step]}
            </h3>
            <p>{descriptions[step]}</p>
          </div>
          {step === 0 && <ExampleMeal pt={pt} />}
          {step === 1 && (
            <>
              {measurements}
              {attempted && issue && <strong role="alert">{issue[1]}</strong>}
            </>
          )}
          {step === 2 && (
            <>
              {routine}
              {field(
                "diet",
                tr("Diet", "Dieta"),
                diets.map((pair, i) => [i, pair[+pt]]),
              )}
              {reason && <p role="status">{note}</p>}
            </>
          )}
          {step >= 3 && (
            <div className="welcome-food" key={"food-" + step}>
              {food(step === 3 ? "preferences" : "avoid")}
            </div>
          )}
          {last && reason && <p>{note}</p>}
        </ControlGroup>
        {failure && (
          <small role="alert">
            {tr("Storage unavailable.", "Sem acesso ao armazenamento.")}
          </small>
        )}
        <DialogActions className="profile-actions">
          <Button
            type="button"
            variant="secondary"
            className={step === 0 ? "skip-profile" : ""}
            onClick={() => (step === 0 ? skip() : move(step - 1))}
          >
            {step === 0 ? replay ? tr("Cancel", "Cancelar") : tr("Skip", "Pular") : tr("Back", "Voltar")}
          </Button>
          <Button size="sm" type="submit">
            {last ? tr("Done", "Concluir") : tr("Next", "Avançar")}
          </Button>
        </DialogActions>
      </form>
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
        <div className="nutrition-inputs">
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
          {measurements}
          {routine}
          <div className="pair">
            {preview.macroShares ? (
              <div className="derived-protein">
                {t("Proteína (g/kg/dia)")}
                <output>
                  {x.weight && canPlot
                    ? (target[1] / x.weight).toLocaleString(
                        pt ? "pt-BR" : "en-US",
                        { maximumFractionDigits: 2 },
                      )
                    : "—"}{" "}
                  · {tr("From chart", "Pelo gráfico")}
                </output>
              </div>
            ) : (
              field(
                "protein",
                t("Proteína (g/kg/dia)"),
                proteins.map((i) => [
                  i,
                  i.toLocaleString(pt ? "pt-BR" : "en-US"),
                ]),
              )
            )}
          </div>
          {showProteinNote && (
            <div id="protein-help" className="protein-help" role="status">
              <p>{proteinNotice(preview, pt)}</p>
              {correction !== undefined && (
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    change(
                      { ...x, protein: correction },
                      { ...drafts, proteinSelected: "yes" },
                      imperial,
                    );
                    form.current
                      ?.querySelector<HTMLButtonElement>("#nutrition-protein")
                      ?.focus();
                  }}
                >
                  {tr("Use ", "Usar ")}
                  {fmt(correction)} g/kg ·{" "}
                  {fmt(Math.round(correction * x.weight))}{" "}
                  {tr("g/day", "g/dia")}
                </Button>
              )}
            </div>
          )}
        </div>
        <div className="nutrition-targets">
          {manualCarbs && !preview.macroShares && (
            <div className="pattern-fields">
              {field(
                "carbGrams",
                tr("Total carbs (g/day)", "Carboidratos (g/dia)"),
              )}
              <small>
                {x.pattern === 2
                  ? tr(
                      "Editable example. Confirm with a dietitian.",
                      "Exemplo editável. Confirme com um nutricionista.",
                    )
                  : tr("Adjust your daily total.", "Ajuste seu total diário.")}
              </small>
            </div>
          )}
          <section className="daily-preview" aria-live="polite">
            <div className="preview-heading">
              <strong>
                {tr("Estimated daily targets", "Metas diárias estimadas")}
              </strong>
              {x.weight > 0 && x.height > 0 && Number.isFinite(bmi) && (
                <span>
                  {t("IMC")}{" "}
                  {bmi.toLocaleString(pt ? "pt-BR" : "en-US", {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                </span>
              )}
            </div>
            {canPlot ? (
              <MacroChart
                key={x.pattern ?? 0}
                target={target}
                pt={pt}
                profile={preview}
                confirm={(macroShares) =>
                  change({ ...x, macroShares }, drafts, imperial)
                }
              />
            ) : (
              <div className="empty-chart">
                <span aria-hidden="true" />
                {tr(
                  "Chart unavailable for these inputs.",
                  "Gráfico indisponível para estes dados.",
                )}
              </div>
            )}
            {(issue || reason) && <p className="preview-warning">{note}</p>}
            {x.macroShares && (
              <button
                className="split-reset"
                type="button"
                onClick={() =>
                  change({ ...x, macroShares: undefined }, drafts, imperial)
                }
              >
                {tr(
                  "Restore protein and pattern settings",
                  "Restaurar proteína e padrão alimentar",
                )}
              </button>
            )}
            <div className="bmi-context">
              <strong>
                {tr("BMI is only one indicator", "O IMC é apenas um indicador")}
              </strong>
              <p>
                {tr(
                  "BMI compares weight and height. It can’t tell muscle from fat. Two people with the same BMI can have very different health needs.",
                  "O IMC relaciona peso e altura, sem distinguir músculo de gordura. Duas pessoas com o mesmo IMC podem ter condições de saúde bem diferentes.",
                )}
              </p>
            </div>
          </section>
        </div>
        {canPlot && <PatternNotes target={target} pt={pt} profile={preview} />}
      </ControlGroup>
      <DialogActions className="profile-actions">
        <div aria-live="polite">
          {failure ? (
            <strong role="alert">
              {pt ? "Sem acesso ao armazenamento." : "Storage unavailable."}
            </strong>
          ) : reason && !issue ? (
            <small>
              {tr("Manual planning only", "Somente planejamento manual")}
            </small>
          ) : dirty ? (
            <small>{pt ? "Rascunho salvo" : "Draft saved"}</small>
          ) : (
            <small>{tr("Autosave on", "Salvamento automático")}</small>
          )}
          {issue ? (
            <button className="fix" type="button" onClick={focusIssue}>
              {issue[1]}
            </button>
          ) : null}
        </div>
        <Button size="sm" type="submit">
          {tr("Done", "Concluir")}
        </Button>
      </DialogActions>
    </form>
  );
}
export function Science({
  pt,
  healthOnly = false,
}: {
  pt: boolean;
  healthOnly?: boolean;
}) {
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
      {!healthOnly && (
        <>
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
                  ? "Ao acessar o app e buscar atualizações, a hospedagem recebe dados técnicos como IP e navegador. Com internet, o player do YouTube carrega automaticamente nas receitas com vídeo. Ao carregar o player ou abrir links, serviços externos podem processar esses dados em outros países, conforme suas políticas."
                  : "Hosting receives technical details such as IP address and browser when you visit or check for updates. Online, the YouTube player loads automatically for recipes with videos. Loading the player or opening links lets external services process technical data, potentially abroad, under their own policies."}{" "}
                <a href="https://vercel.com/legal/privacy-policy">Vercel</a> ·{" "}
                <a href="https://policies.google.com/privacy">
                  Google / YouTube
                </a>
              </p>
              <p>
                {pt
                  ? "Suas refeições e seus produtos ficam neste navegador e entram no backup exportado. A busca começa nos produtos salvos e no catálogo local. Para códigos desconhecidos, o servidor do MealMate recebe o código e dados técnicos da conexão. Ele envia o código ao Open Food Facts, sem imagens da câmera, dados do perfil ou plano."
                  : "Personal meals and products stay in this browser and are included in exported backups. We check your saved products and the on-device catalog first. For unknown codes, MealMate’s server receives the code and technical connection data. It forwards the code to Open Food Facts without camera images, profile or plan."}{" "}
                <a
                  href="https://world.openfoodfacts.org/terms-of-use"
                  rel="noreferrer"
                  target="_blank"
                >
                  Open Food Facts · ODbL
                </a>
              </p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="rights">
            <AccordionTrigger>
              {pt
                ? "Direitos e orientações locais"
                : "Rights and local guidance"}
            </AccordionTrigger>
            <AccordionContent>
              <p>
                {pt
                  ? "Seus direitos legais de consumidor e de proteção de dados permanecem válidos. Conforme a lei aplicável, você pode solicitar acesso, correção ou exclusão e reclamar à autoridade competente. Consulte os canais locais."
                  : "Applicable consumer guarantees and privacy rights remain in place. Depending on local law you may request access, correction or deletion and complain to the relevant authority. See local guidance."}
              </p>
              <p>
                {pt ? "Nova Zelândia" : "New Zealand"} ·{" "}
                <a href="https://www.privacy.org.nz/privacy-principles/">OPC</a>{" "}
                ·{" "}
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
        </>
      )}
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
          {pt ? "Proteína, gordura e carboidrato" : "Protein, fat and carbs"}
        </AccordionTrigger>
        <AccordionContent>
          <p>
            {t(
              "Para adultos saudáveis, a referência de proteína é 0,8 g/kg/dia. A ",
            )}
            <a href="https://pmc.ncbi.nlm.nih.gov/articles/PMC5477153/">ISSN</a>
            {t(
              " descreve 1,4 a 2 g/kg para muitos praticantes de exercícios. O app usa 1,2 g/kg com pouca atividade e 10–30% das calorias em proteína como referências opcionais. No padrão, reservamos 25% para gordura e o restante para carboidratos. Confira as ",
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
      {!healthOnly && (
        <>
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
                <a href="https://www.food.gov.uk/print/pdf/node/4286#page=2">
                  FSA
                </a>
              </p>
            </AccordionContent>
          </AccordionItem>
          <AccordionItem value="topic-9">
            <AccordionTrigger>{t("Instalação")}</AccordionTrigger>
            <AccordionContent>
              <InstallationGuide pt={pt} />
            </AccordionContent>
          </AccordionItem>
        </>
      )}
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
    <SegmentedChoice
      className="units"
      label={pt ? "Unidades" : "Units"}
      value={imperial}
      onChange={choose}
      options={[
        [false, pt ? "Métrico · kg, cm" : "Metric · kg, cm"],
        [true, pt ? "Imperial · lb, pol" : "Imperial · lb, in"],
      ]}
    />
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

function MacroChart({
  target: original,
  pt,
  profile,
  confirm,
}: {
  target: number[];
  pt: boolean;
  profile: Profile;
  confirm: (shares: number[]) => void;
}) {
  const [active, selectMacro] = useState<number | null>(null);
  const [hovered, hover] = useState<number | null>(null);
  const [invalidText, setInvalidText] = useState("");
  const [invalid, setInvalid] = useState<"grams" | "percent" | null>(null);
  const [draft, edit] = useState<number[]>();
  const buttons = useRef<(HTMLButtonElement | null)[]>([]);
  const anchor = useRef<HTMLElement | null>(null);
  const returnFocus = useRef<HTMLButtonElement | null>(null);
  function openMacro(index: number | null) {
    if (index === null) return;
    const button = buttons.current[index];
    if (!button) return;
    returnFocus.current = button;
    anchor.current =
      button.closest(window.innerWidth >= 900 ? ".macro-chart" : "dl > div") ??
      button;
    selectMacro(index);
  }
  const target = draft
    ? calculate({ ...profile, macroShares: draft }).target
    : original;
  const highlighted = active ?? hovered;
  const close = () => {
    edit(undefined);
    setInvalid(null);
    selectMacro(null);
    hover(null);
  };
  const tr = (en: string, br: string) => (pt ? br : en);
  const { energy, first, second, labels, colors, exact } = macroLegend(
    target,
    pt,
  );
  // A tiny positive target may round to zero. Keep it editable without
  // changing the underlying gram target until the user makes an edit.
  const selected = active ?? 0;
  const base = profile.macroShares ?? macroLegend(original, pt).exact;
  const fields = (["percent", "grams"] as const).map((unit) => {
    const grams = unit === "grams";
    const { min, max, unitsPerPercent, other } = macroRange(
      base,
      selected,
      energy,
      grams,
    );
    const value = Number(
      (grams ? target[selected + 1] : exact[selected]).toFixed(1),
    );
    const adjust = (next: number) => {
      if (!Number.isFinite(next) || next < min || next > max) {
        setInvalid(unit);
        return;
      }
      setInvalid(null);
      edit(rebalance(base, selected, next / unitsPerPercent));
    };
    return {
      unit,
      min,
      max,
      other,
      value,
      adjust,
      symbol: grams ? "g" : "%",
      label: grams ? tr("Grams", "Gramas") : tr("Percentage", "Percentual"),
    };
  });
  const other = fields[0].other;
  const error = fields.find((f) => f.unit === invalid);
  const format = (n: number) =>
    n.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 1 });
  function slice(e: React.MouseEvent<HTMLDivElement>) {
    const r = e.currentTarget.getBoundingClientRect();
    const dx = e.clientX - r.left - r.width / 2,
      dy = e.clientY - r.top - r.height / 2;
    const d = Math.hypot(dx, dy) / r.width;
    if (d < 0.38 || d > 0.5) return null;
    const pct = ((Math.atan2(dx, -dy) * 50) / Math.PI + 100) % 100;
    return pct < first ? 0 : pct < second ? 1 : 2;
  }
  const commit = () => {
    if (draft) confirm(draft);
    close();
  };
  return (
    <Popover
      modal
      open={active !== null}
      onOpenChange={(open) => {
        if (!open) close();
      }}
    >
      <small className="split-hint">
        {tr(
          "Select a slice or nutrient to edit grams or percentages.",
          "Toque na fatia ou no nutriente para editar gramas ou percentuais.",
        )}
      </small>
      {active !== null && <PopoverAnchor virtualRef={anchor} />}
      <div className="macro-chart">
        <div
          className="macro-pie"
          aria-hidden="true"
          onMouseMove={(e) => hover(slice(e))}
          onMouseLeave={() => hover(null)}
          onClick={(e) => openMacro(slice(e))}
        >
          <MacroRing first={first} second={second} colors={colors} exact={exact} highlighted={highlighted} />
          <div>
            <b>{energy.toLocaleString(pt ? "pt-BR" : "en-US")}</b>
            <span>{pt ? "kcal/dia" : "kcal/day"}</span>
          </div>
        </div>
        <dl aria-label={pt ? "Distribuição das calorias" : "Share of calories"}>
          {macroOrder.map((i) => (
            <div
              key={i}
              data-highlight={highlighted === i}
              style={{ "--macro": colors[i] } as React.CSSProperties}
              onMouseEnter={() => hover(i)}
              onMouseLeave={() => hover(null)}
            >
              <dt>
                <button
                  type="button"
                  aria-expanded={active === i}
                  ref={(el) => {
                    buttons.current[i] = el;
                  }}
                  aria-haspopup="dialog"
                  onFocus={() => hover(i)}
                  onBlur={() => hover(null)}
                  onClick={() => openMacro(i)}
                  aria-label={
                    tr("Adjust ", "Ajustar ") +
                    labels[i] +
                    " " +
                    format(exact[i]) +
                    "%"
                  }
                >
                  <span aria-hidden="true" style={{ background: colors[i] }} />
                  {labels[i]}
                </button>
              </dt>
              <dd>{format(target[i + 1])} g</dd>
              <dd>{format(exact[i])}%</dd>
            </div>
          ))}
        </dl>
      </div>

      <PopoverPanel
        className="split-editor"
        aria-label={labels[selected]}
        side={
          typeof window !== "undefined" && window.innerWidth >= 900
            ? "left"
            : "bottom"
        }
        onOpenAutoFocus={(e) => {
          e.preventDefault();
          document
            .getElementById("split-percent")
            ?.focus({ preventScroll: true });
        }}
        onCloseAutoFocus={(e) => {
          e.preventDefault();
          returnFocus.current?.focus({ preventScroll: true });
        }}
        onKeyDown={(e) => {
          if (e.key === "Enter" && e.target instanceof HTMLInputElement) {
            e.preventDefault();
            if (!invalid) commit();
          }
        }}
      >
        <strong>{labels[selected]}</strong>
        {fields.map(({ unit, min, max, value, adjust, symbol, label }) => (
          <div className="split-row" key={unit}>
            <label htmlFor={"split-" + unit}>{label}</label>
            <Button
              type="button"
              variant="secondary"
              aria-label={tr("Decrease ", "Diminuir ") + label}
              disabled={value <= min}
              onClick={() =>
                adjust(Math.max(min, Number((value - 1).toFixed(1))))
              }
            >
              −
            </Button>
            <span className="percent-field">
              <Input
                id={"split-" + unit}
                type="number"
                inputMode="decimal"
                min={min}
                max={max}
                step={0.1}
                required
                aria-label={labels[selected] + " (" + symbol + ")"}
                aria-invalid={invalid === unit}
                aria-describedby={invalid === unit ? "split-error" : undefined}
                value={invalid === unit ? invalidText : value}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => {
                  const input = e.currentTarget;
                  if (!input.validity.valid) {
                    setInvalid(unit);
                    setInvalidText(input.value);
                  } else adjust(input.valueAsNumber);
                }}
              />
              <span aria-hidden="true">{symbol}</span>
            </span>
            <Button
              type="button"
              variant="secondary"
              aria-label={tr("Increase ", "Aumentar ") + label}
              disabled={value >= max}
              onClick={() =>
                adjust(Math.min(max, Number((value + 1).toFixed(1))))
              }
            >
              +
            </Button>
          </div>
        ))}
        {error && (
          <small role="alert" id="split-error">
            {tr("Use up to one decimal place.", "Use até uma casa decimal.")}{" "}
            {format(error.min)}–{format(error.max)} {error.symbol}.
          </small>
        )}
        <small>
          {tr(
            "To keep the total at 100%, we also adjust",
            "Para manter o total em 100%, ajustamos também",
          )}{" "}
          {labels[other].toLowerCase()} ({format(exact[other])}%).
        </small>
        <div className="split-actions">
          <Button
            variant="secondary"
            type="button"
            className="cancel"
            onClick={close}
          >
            {tr("Cancel", "Cancelar")}
          </Button>
          <Button size="sm" type="button" disabled={!!invalid} onClick={commit}>
            {tr("Save", "Salvar")}
          </Button>
        </div>
      </PopoverPanel>
      {profile.macroShares && (
        <small className="split-hint">
          {tr(
            "Your custom split replaces protein and carb targets until reset.",
            "A divisão personalizada substitui as metas de proteína e carboidratos até você restaurá-las.",
          )}
        </small>
      )}
    </Popover>
  );
}

function PatternNotes({
  target,
  pt,
  profile,
}: {
  target: number[];
  pt: boolean;
  profile: Profile;
}) {
  const tr = (en: string, br: string) => (pt ? br : en);
  const { exact, labels } = macroLegend(target, pt);
  const outside = [
    [15, 25],
    [45, 65],
    [20, 35],
  ].flatMap(([lo, hi], i) =>
    exact[i] < lo - 1e-7 || exact[i] > hi + 1e-7
      ? [labels[i] + " " + lo + "–" + hi + "%"]
      : [],
  );

  if (!outside.length && profile.pattern !== 2) return null;
  return (
    <div className="pattern-notes" role="status">
      {" "}
      {profile.pattern === 2 && (
        <p className="preview-warning">
          {tr(
            "Keto · Review total carbs with a dietitian. A percentage alone cannot confirm ketosis.",
            "Cetogênica · Revise os carboidratos totais com um nutricionista. O percentual não confirma cetose.",
          )}
        </p>
      )}
      {outside.length > 0 && (
        <p className="preview-warning">
          {tr(
            "Outside general adult ranges (AU/NZ). Review",
            "Fora das faixas gerais para adultos (AU/NZ). Confira",
          )}{" "}
          {outside.join(" · ")}.{" "}
          {tr(
            "Discuss a different split with a dietitian.",
            "Discuta uma divisão diferente com um nutricionista.",
          )}
        </p>
      )}
    </div>
  );
}

function InstallationGuide({ pt }: { pt: boolean }) {
  const t = (en: string, br: string) => (pt ? br : en);
  const [android, setAndroid] = useState(
    () =>
      typeof navigator !== "undefined" && /Android/i.test(navigator.userAgent),
  );
  type Browser = "Safari" | "Chrome" | "Firefox";
  const [browser, setBrowser] = useState<Browser>(
    android ? "Chrome" : "Safari",
  );
  const browsers: Browser[] = android
    ? ["Chrome", "Firefox"]
    : ["Safari", "Chrome", "Firefox"];
  const safari = browser === "Safari";
  const steps = android
    ? ([
        [
          EllipsisVertical,
          t("Open the browser menu", "Abra o menu do navegador"),
        ],
        [
          Download,
          browser === "Chrome"
            ? t(
                "Install and create shortcut or Add to Home screen",
                "Instalar e criar atalho ou Adicionar à tela inicial",
              )
            : t("Install", "Instalar"),
        ],
        [
          Check,
          browser === "Chrome"
            ? t("Choose Install", "Escolha Instalar")
            : t(
                "Add automatically or drag the icon to your home screen",
                "Adicionar automaticamente ou arraste o ícone para a tela inicial",
              ),
        ],
      ] as const)
    : ([
        [
          Share,
          safari
            ? t("Page menu → Share", "Menu da página → Compartilhar")
            : t("Address bar → Share", "Barra de endereço → Compartilhar"),
        ],
        [SquarePlus, t("Add to Home Screen", "Adicionar à Tela de Início")],
        [
          Check,
          safari
            ? t(
                "Enable Open as Web App, then tap Add",
                "Ative Abrir como App da Web e toque em Adicionar",
              )
            : t("Tap Add", "Toque em Adicionar"),
        ],
      ] as const);
  return (
    <div className="install-guide">
      <SegmentedChoice
        label={t("Device", "Dispositivo")}
        value={android}
        options={[
          [false, "iPhone"],
          [true, "Android"],
        ]}
        onChange={(next) => {
          setAndroid(next);
          if (next && safari) setBrowser("Chrome");
        }}
      />
      <SegmentedChoice
        label={t("Browser", "Navegador")}
        options={browsers.map((b) => [b, b] as const)}
        value={browser}
        onChange={setBrowser}
      />
      <div aria-live="polite">
        <ol aria-label={browser + " · " + (android ? "Android" : "iPhone")}>
          {steps.map(([Icon, text], i) => (
            <li key={i}>
              <Icon size={17} aria-hidden />
              <strong>{text}</strong>
            </li>
          ))}
        </ol>
        {!safari && (
          <p>
            {android
              ? t(
                  "A shortcut may open a browser tab. Choose Install when available.",
                  "Um atalho pode abrir uma aba. Prefira Instalar quando disponível.",
                )
              : t(
                  "Missing option or shortcut opens a tab? Try Safari.",
                  "Opção ausente ou atalho abre uma aba? Tente pelo Safari.",
                )}
          </p>
        )}
      </div>
      <aside>
        <p>
          <WifiOff size={16} aria-hidden />
          {t(
            "Open from the icon and wait for “Available offline”. Videos and links need internet.",
            "Abra pelo ícone e aguarde “Disponível offline”. Vídeos e links precisam de internet.",
          )}
        </p>
        <p>
          <Database size={16} aria-hidden />
          {t(
            "Clearing site data deletes this browser’s profile, plan and favorites.",
            "Limpar dados do site apaga o perfil, o plano e os favoritos deste navegador.",
          )}
        </p>
      </aside>
    </div>
  );
}
