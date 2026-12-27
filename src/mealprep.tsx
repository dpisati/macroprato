import { inMacroOrder } from "./macroLegend";
import { HelpNote } from "./ui";
import { Quantity, PortionList } from "./Quantity";
import { measure } from "./measure";
import { AccordionRow } from "./ui";
import { PrintReport } from "./PrintReport";
import { Button, DateField } from "./ui";
import { DialogActions } from "./ui";
import { InfoButton, Checkbox, Segmented, ToggleButton } from "./ui";
import { Directions } from "./Directions";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, X, ChefHat, CalendarDays } from "lucide-react";
import { Cart } from "./cart";
import { useState } from "react";
import { Printer, Utensils } from "lucide-react";
import { dateKey, offsetDate, emptyDay, type Calendar } from "./calendar";
import { prep, boxKey, stages, grams, type Weights } from "./prep";
import { allRecipes as recipes } from "./food";
import { labels, type Profile } from "./plan";
import { translator } from "./i18n";
import { Plate } from "./Plate";
export type Selection = {
  first: string;
  days: number[];
  freeze: boolean;
  eaten: boolean;
  excluded?: string[];
  finished?: Record<string, string>;
  custom?: boolean;
  defaultWeek?: string;
};
export function MealPrep({
  cart,
  shop,
  calendar,
  x,
  pt,
  selection,
  change,
  checks,
  saveChecks,
}: {
  cart: boolean;
  shop: (value: boolean) => void;
  calendar: Calendar;
  x: Profile;
  pt: boolean;
  selection: Selection;
  change: (s: Selection) => void;
  checks: Weights;
  saveChecks: (checks: Weights) => void;
}) {
  const { first, days, freeze, eaten } = selection;
  const t = translator(pt),
    locale = pt ? "pt-BR" : "en-US";
  const f = (n: number) => n.toLocaleString(locale) + " g";
  const start = new Date(first + "T12:00:00");
  const list = Array.from({ length: 7 }, (_, i) =>
    dateKey(offsetDate(start, i)),
  );
  const date = (key: string) =>
    new Date(key + "T12:00:00").toLocaleDateString(locale, {
      weekday: "short",
      month: "short",
      day: "numeric",
    });
  const eatenCount = days.reduce(
    (count, i) =>
      count +
      (calendar[list[i]]?.meals.filter((m) => m.id >= 0 && m.eaten).length ??
        0),
    0,
  );
  const available =
    days.length >= 2
      ? prep(
          calendar,
          days.map((i) => list[i]),
          (date) => emptyDay(x, date).meals,
          eaten,
        )
      : null;
  const excluded = selection.excluded ?? [];
  const report =
    available && excluded.length
      ? prep(
          calendar,
          days.map((i) => list[i]),
          (date) => emptyDay(x, date).meals,
          eaten,
          excluded,
        )
      : available;
  const full = list.every((_, i) => days.includes(i));
  const selected = (ids: string[], checked: boolean) => {
    const next = new Set(excluded);
    for (const k of ids) {
      if (checked) next.delete(k);
      else next.add(k);
    }
    change({ ...selection, excluded: [...next] });
  };
  const perishable = [
    1, 3, 4, 11, 14, 15, 26, 27, 29, 35, 36, 37, 38, 39, 42, 45, 46,
  ];
  const [byRecipe, setByRecipe] = useState(false);
  const [detail, setDetail] = useState("");
  const peek =
    available?.boxes.find((b) => boxKey(b.date, b.meal) === detail) ??
    available?.boxes[0];

  const [focus, pick] = useState("");
  const operations = stages(report?.batches ?? [], pt);
  const op = operations.find((r) => "food:" + r.food === focus);
  const dish = report?.batches.find((b) => "recipe:" + b.id === focus);
  const finished = selection.finished ?? {};
  const signature = (key: string) =>
    JSON.stringify(
      report?.boxes.flatMap(({ date, meal }) => {
        const food = key.slice(5);
        if (key.startsWith("food:"))
          return meal.ingredients[food]
            ? [[boxKey(date, meal), meal.ingredients[food]]]
            : [];
        return key === "recipe:" + meal.id
          ? [
              [
                boxKey(date, meal),
                grams(meal.ingredients),
                JSON.stringify(meal.ingredients),
              ],
            ]
          : [];
      }),
    );
  const complete = (key: string) => finished[key] === signature(key);
  const launch = (key: string, name: string, subtitle: string, id?: number) => (
    <button
      className="cook-now"
      aria-label={(pt ? "Preparar " : "Prepare ") + name}
      aria-pressed={complete(key)}
      data-done={complete(key)}
      onClick={() => pick(key)}
    >
      {complete(key) ? (
        <Check size={17} />
      ) : id !== undefined ? (
        <Plate id={id} />
      ) : (
        <ChefHat size={17} />
      )}
      <span>
        {name}
        <small>{subtitle}</small>
      </span>
    </button>
  );
  const [all, expand] = useState(false);
  return (
    <section className="prep">
      {report && (
        <PrintReport
          pt={pt}
          report={report}
          cart={cart}
          dates={days.map((i) => list[i]).sort()}
          checks={checks}
          first={first}
          freeze={selection.freeze}
        />
      )}
      <div className="prep-heading">
        <Segmented
          className="subnav"
          role="group"
          aria-label={pt ? "Relatório" : "Report"}
        >
          <ToggleButton aria-pressed={cart} onClick={() => shop(true)}>
            {pt ? "Compras" : "Shopping list"}
          </ToggleButton>
          <ToggleButton aria-pressed={!cart} onClick={() => shop(false)}>
            {pt ? "Preparo" : "Meal prep"}
          </ToggleButton>
        </Segmented>
        <button
          className="print"
          aria-label={pt ? "Imprimir" : "Print"}
          disabled={!report?.boxes.length}
          onClick={() => window.print()}
        >
          <Printer size={16} />
          <span>{pt ? "Imprimir" : "Print"}</span>
        </button>
      </div>

      <div key={String(cart)} className="prep-period prep-panel">
        <AccordionRow
          label={
            <span className="period-label">
              <CalendarDays size={18} aria-hidden />
              <strong>
                {full
                  ? pt
                    ? "Semana inteira"
                    : "Full week"
                  : days.length + (pt ? " dias" : " days")}
              </strong>
              <span>
                {new Intl.DateTimeFormat(locale, {
                  month: "short",
                  day: "numeric",
                }).formatRange(start, offsetDate(start, 6))}
              </span>
            </span>
          }
        >
          <p className="prep-guide">
            {pt
              ? "Escolha a data inicial e marque de 2 a 7 dias. Mudar a data ou tocar em Semana inteira seleciona novamente todos os dias e refeições."
              : "Choose a start date and select 2 to 7 days. Changing the start date or choosing Full week selects all seven days and their meals again."}
          </p>
          <div className="prep-controls" id="date-controls">
            <div className="prep-line">
              <label>
                {pt ? "A partir de" : "Starting on"}
                <DateField
                  label={pt ? "A partir de" : "Starting on"}
                  pt={pt}
                  value={first}
                  onChange={(v) =>
                    change({
                      ...selection,
                      first: v,
                      custom: true,
                      excluded: [],
                      days: [0, 1, 2, 3, 4, 5, 6],
                    })
                  }
                />
              </label>
              <Button
                variant={full ? "secondary" : "outline"}
                size="plan"
                className="full-week"
                aria-label={pt ? "Semana inteira" : "Full week"}
                aria-pressed={full}
                onClick={() =>
                  change({
                    ...selection,

                    custom: true,
                    excluded: [],
                    days: [0, 1, 2, 3, 4, 5, 6],
                  })
                }
              >
                {pt ? "Semana inteira" : "Full week"}
              </Button>
              {!cart && (
                <label>
                  <Checkbox
                    checked={freeze}
                    onChange={(e) =>
                      change({ ...selection, freeze: e.target.checked })
                    }
                  />

                  {pt ? "Dicas para congelar" : "Freezing tips"}
                </label>
              )}
              {eatenCount > 0 && (
                <label>
                  <Checkbox
                    checked={eaten}
                    onChange={(e) =>
                      change({ ...selection, eaten: e.target.checked })
                    }
                  />
                  {pt ? "Incluir consumidas" : "Include eaten"} ({eatenCount})
                </label>
              )}
              {freeze && !cart && (
                <p className="storage-tip">
                  {pt
                    ? "Separe as porções cozidas em potes rasos. Leve à geladeira as que vai usar logo e congele as dos próximos dias. Monte saladas e adicione guarnições frescas ao servir."
                    : "Divide cooked food into shallow containers. Refrigerate portions you’ll eat soon and freeze those for later days. Assemble salads and add fresh toppings when serving."}{" "}
                  <a
                    href="https://www.mpi.govt.nz/food-safety-home/preparing-and-storing-food-safely-at-home/safe-food-preparation-cooking-and-storage-at-home"
                    target="_blank"
                    rel="noreferrer"
                  >
                    NZ Food Safety
                  </a>
                </p>
              )}
            </div>
            <div
              className="prep-dates"
              role="group"
              aria-label={pt ? "Selecione 2 a 7 dias" : "Choose 2 to 7 days"}
            >
              {list.map((key, i) => (
                <button
                  key={key}
                  aria-current={
                    key === dateKey(new Date()) ? "date" : undefined
                  }
                  aria-pressed={days.includes(i)}
                  onClick={() =>
                    change({
                      ...selection,
                      days: days.includes(i)
                        ? days.filter((n) => n !== i)
                        : [...days, i],
                    })
                  }
                >
                  <span className="prep-long">{date(key)}</span>
                  <span className="prep-short">
                    {new Date(key + "T12:00:00")
                      .toLocaleDateString(locale, { weekday: "short" })
                      .replace(".", "")}
                    <b>{Number(key.slice(-2))}</b>
                  </span>
                  <small>
                    {(() => {
                      const n =
                        calendar[key]?.meals.filter(
                          (m) =>
                            m.id >= 0 &&
                            (eaten || !m.eaten) &&
                            !excluded.includes(boxKey(key, m)),
                        ).length ?? 0;
                      return (
                        n +
                        " " +
                        (pt
                          ? n === 1
                            ? "porção"
                            : "porções"
                          : n === 1
                            ? "serving"
                            : "servings")
                      );
                    })()}
                  </small>
                </button>
              ))}
            </div>
          </div>
        </AccordionRow>
      </div>
      <Dialog.Root
        open={!!(dish || op)}
        onOpenChange={(v) => {
          if (!v) pick("");
        }}
      >
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content
            className="dialog cook-mode"
            aria-describedby={undefined}
          >
            <div className="spread">
              <Dialog.Title>
                {op ? t(op.food) : dish ? t(recipes[dish.id].title) : ""}
              </Dialog.Title>
              <Dialog.Close aria-label={t("Fechar")}>
                <X size={19} />
              </Dialog.Close>
            </div>
            <div className="cook-body">
              {op && (
                <>
                  <h2>
                    <Quantity food={op.food} grams={op.total} pt={pt} />
                  </h2>
                  <p>
                    {op.start
                      ? op.start +
                        " · " +
                        (pt ? "peso após o preparo" : "prepared weight")
                      : pt
                        ? "Pese no estado indicado e separe por receita."
                        : "Weigh as listed and divide by recipe."}
                  </p>
                  {op.parts.map((part) => (
                    <section className="batch-part" key={part.method}>
                      <h3>
                        {op.start &&
                        ["portion", "hydrate"].includes(part.method)
                          ? pt
                            ? "Dividir"
                            : "Divide"
                          : part.action}{" "}
                        · <Quantity food={op.food} grams={part.total} pt={pt} />
                      </h3>
                      {part.uses.map((u) => (
                        <div key={u.id}>
                          <b>
                            <span>{t(recipes[u.id].title)}</span>
                            <span>
                              <Quantity food={op.food} grams={u.g} pt={pt} />
                            </span>
                          </b>
                          {report?.batches
                            .find((b) => b.id === u.id)
                            ?.boxes.map(({ date: k, meal }) => (
                              <p key={k + meal.i}>
                                <span>
                                  {date(k)} · {t(labels[meal.i])}
                                </span>
                                <span>
                                  <Quantity
                                    food={op.food}
                                    grams={meal.ingredients[op.food]}
                                    pt={pt}
                                  />
                                </span>
                              </p>
                            ))}
                        </div>
                      ))}
                    </section>
                  ))}
                </>
              )}
              {dish && (
                <>
                  <h2>
                    {f(grams(dish.totals))} · {dish.boxes.length}{" "}
                    {pt ? "marmitas" : "containers"}
                  </h2>
                  <div className="weights">
                    {Object.entries(dish.totals).map(([name, g]) => (
                      <div key={name}>
                        <span>{t(name)}</span>
                        <b>
                          <Quantity food={name} grams={g} pt={pt} />
                        </b>
                      </div>
                    ))}
                  </div>
                  <Directions id={dish.id} pt={pt} />
                  {dish.boxes.map(({ date: k, meal, weight }) => (
                    <section key={k + meal.i}>
                      <b>
                        {date(k)} · {t(labels[meal.i])} · {f(weight)}
                      </b>
                      <p>
                        <PortionList items={meal.ingredients} pt={pt} />
                      </p>
                    </section>
                  ))}
                </>
              )}
            </div>
            <DialogActions className="cook-actions">
              <Dialog.Close>{pt ? "Voltar" : "Back"}</Dialog.Close>
              <button
                data-primary={!complete(focus) || undefined}
                onClick={() => {
                  const next = { ...finished };
                  if (complete(focus)) delete next[focus];
                  else next[focus] = signature(focus);
                  change({ ...selection, finished: next });
                  pick("");
                }}
              >
                {complete(focus)
                  ? pt
                    ? "Desfazer"
                    : "Undo"
                  : pt
                    ? "Concluir"
                    : "Done"}
              </button>
            </DialogActions>
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
      {!report ? (
        <p>{pt ? "Selecione de 2 a 7 dias." : "Choose 2 to 7 days."}</p>
      ) : (
        <>
          {!!available?.boxes.length && (
            <div className="choose-prep prep-panel" key={String(cart) + first}>
              <AccordionRow
                label={
                  <span className="period-label">
                    <Utensils size={18} aria-hidden />
                    <strong>
                      {pt ? "Escolher refeições" : "Choose meals"}
                    </strong>
                    <span>
                      {report.boxes.length}/{available.boxes.length}
                    </span>
                  </span>
                }
              >
                <p className="prep-guide">
                  {pt
                    ? "Toque nas refeições ou agrupe por receita para escolher várias de uma vez. A seleção atualiza as quantidades de compras e preparo sem alterar o plano."
                    : "Select individual meals or group by recipe to pick several at once. Shopping and prep quantities update together. Your meal plan stays unchanged."}
                </p>
                <div className="choice-tools">
                  <button
                    onClick={() =>
                      selected(
                        available.boxes.map((b) => boxKey(b.date, b.meal)),
                        true,
                      )
                    }
                  >
                    {pt ? "Todas" : "Select all"}
                  </button>
                  <button
                    onClick={() =>
                      selected(
                        available.boxes.map((b) => boxKey(b.date, b.meal)),
                        false,
                      )
                    }
                  >
                    {pt ? "Nenhuma" : "Clear selection"}
                  </button>
                  <button
                    type="button"
                    aria-pressed={byRecipe}
                    onClick={() => setByRecipe(!byRecipe)}
                  >
                    {byRecipe
                      ? pt
                        ? "Semana"
                        : "Week"
                      : pt
                        ? "Por receita"
                        : "By recipe"}
                  </button>
                </div>
                {!byRecipe && (
                  <div className="prep-calendar">
                    {list.map((key, i) => (
                      <span
                        key={key}
                        aria-current={
                          key === dateKey(new Date()) ? "date" : undefined
                        }
                        data-off={!days.includes(i)}
                      >
                        {new Date(key + "T12:00:00")
                          .toLocaleDateString(locale, { weekday: "short" })
                          .replace(".", "")}{" "}
                        <b>{Number(key.slice(-2))}</b>
                      </span>
                    ))}
                    {Array.from(new Set(available.boxes.map((b) => b.meal.i)))
                      .sort((a, b) => a - b)
                      .flatMap((slot) =>
                        list.map((key) => {
                          const b = available.boxes.find(
                            (v) => v.date === key && v.meal.i === slot,
                          );
                          if (!b)
                            return (
                              <span aria-hidden="true" key={key + slot}>
                                —
                              </span>
                            );
                          const k = boxKey(key, b.meal),
                            active = !excluded.includes(k);
                          const label = [
                            date(key),
                            t(labels[slot]),
                            t(recipes[b.meal.id].title),
                            f(b.weight),
                          ].join(" · ");
                          return (
                            <button
                              type="button"
                              key={k}
                              aria-label={label}
                              title={label}
                              aria-pressed={active}
                              onFocus={() => setDetail(k)}
                              onMouseEnter={() => setDetail(k)}
                              onClick={() => {
                                setDetail(k);
                                selected([k], !active);
                              }}
                            >
                              <Plate id={b.meal.id} />
                              <span>{t(recipes[b.meal.id].title)}</span>
                              {active && <Check size={14} />}
                            </button>
                          );
                        }),
                      )}
                  </div>
                )}
                {!byRecipe && peek && (
                  <div className="peek prep-hint" role="status">
                    <Plate id={peek.meal.id} />
                    <div>
                      <small>
                        {date(peek.date)} · {t(labels[peek.meal.i])} ·{" "}
                        {f(peek.weight)}
                      </small>
                      <b>{t(recipes[peek.meal.id].title)}</b>
                      <small>
                        {inMacroOrder(peek.meal.total, (v, i) => (
                          <span key={i} data-nutrient={i}>
                            {i > 0 ? " · " : ""}
                            {Math.round(v) +
                              [" kcal", "g P", "g C", "g " + t("G")][i]}
                          </span>
                        ))}
                      </small>
                    </div>
                  </div>
                )}
                {byRecipe && (
                  <div className="choice-list">
                    {available.batches.map(({ id, boxes }) => {
                      const ids = boxes.map((b) => boxKey(b.date, b.meal));
                      const n = ids.filter((k) => !excluded.includes(k)).length;
                      return (
                        <fieldset key={id}>
                          <legend>
                            <label>
                              <Checkbox
                                checked={n === ids.length}
                                indeterminate={n > 0 && n < ids.length}
                                onChange={(e) =>
                                  selected(ids, e.target.checked)
                                }
                              />
                              {t(recipes[id].title)} · {n}/{ids.length}
                            </label>
                          </legend>
                          {boxes.map((b) => {
                            const k = boxKey(b.date, b.meal);
                            return (
                              <label key={k}>
                                <Checkbox
                                  checked={!excluded.includes(k)}
                                  onChange={(e) =>
                                    selected([k], e.target.checked)
                                  }
                                />
                                {date(b.date)} · {t(labels[b.meal.i])} ·{" "}
                                {f(b.weight)}
                              </label>
                            );
                          })}
                        </fieldset>
                      );
                    })}
                  </div>
                )}
              </AccordionRow>
            </div>
          )}
          <div className="prep-note" hidden={cart && !!report.boxes.length}>
            <h2>
              {days.length} {pt ? "dias" : "days"} · {report.boxes.length}{" "}
              {pt
                ? report.boxes.length === 1
                  ? "marmita"
                  : "marmitas"
                : report.boxes.length === 1
                  ? "container"
                  : "containers"}{" "}
              · {report.batches.length}{" "}
              {pt
                ? report.batches.length === 1
                  ? "receita"
                  : "receitas"
                : report.batches.length === 1
                  ? "recipe"
                  : "recipes"}
              {!cart && report.boxes.length > 0 && (
                <InfoButton
                  pt={pt}
                  label={pt ? "Como pesar" : "Weighing ingredients"}
                >
                  <p>
                    {pt
                      ? "Pese no estado indicado, antes de montar. O peso final pode variar. Separe as porções antes de misturar."
                      : "Weigh as listed before assembly. Final weight may vary. Portion before mixing."}
                  </p>
                  {report.batches.slice(0, 1).map((b) => (
                    <HelpNote title={t(recipes[b.id].title)} key={b.id}>
                      {Object.entries(b.totals)
                        .slice(0, 2)
                        .map(([name, g]) => (
                          <p key={name}>
                            {t(name)} ·{" "}
                            {b.boxes
                              .map((box) =>
                                measure(
                                  name,
                                  box.meal.ingredients[name] ?? 0,
                                  pt,
                                  false,
                                ),
                              )
                              .join(" + ")}
                            {b.boxes.length > 1 &&
                              " ≈ " + measure(name, g, pt, false)}
                          </p>
                        ))}
                      {pt
                        ? "Cada valor corresponde a uma marmita selecionada. Use as porções individuais, pois elas podem variar."
                        : "Each amount represents one selected container. Follow individual portions as they can differ."}
                    </HelpNote>
                  ))}
                </InfoButton>
              )}
            </h2>
            {report.eaten > 0 && (
              <p>
                {pt
                  ? "Já consumidas e excluídas"
                  : "Already eaten and excluded"}{" "}
                · {report.eaten}
              </p>
            )}
            {report.gaps.length > 0 && (
              <AccordionRow
                label={
                  <>
                    {pt ? "Horários sem prato" : "Open slots"} ·{" "}
                    {report.gaps.length}
                  </>
                }
              >
                {report.gaps.map((a) => (
                  <span key={a.date + a.i}>
                    {date(a.date)} · {t(labels[a.i])}
                    <br />
                  </span>
                ))}
              </AccordionRow>
            )}
            {!report.boxes.length ? (
              <p>
                {available?.boxes.length
                  ? pt
                    ? "Selecione ao menos uma refeição."
                    : "Select at least one meal."
                  : pt
                    ? "Adicione refeições ou escolha outros dias."
                    : "Add meals or choose other dates."}
              </p>
            ) : null}
            {!!report.boxes.length && (
              <p className="context-note">
                {pt
                  ? "Confira alérgenos nos rótulos. O calendário não indica validade. Refrigere logo em potes rasos e congele as porções para os próximos dias. Veja Preparo semanal em Sobre."
                  : "Check allergen labels. Plan dates do not indicate shelf life. Chill promptly in shallow containers and freeze portions for later days. See Weekly meal prep in About."}
              </p>
            )}
            {freeze && !cart && (
              <p className="ice">
                {pt
                  ? "Etiquete com receita, data de preparo e refeição. Resfrie em recipientes rasos e congele prontamente a −18 °C. Para arroz cozido, congele em até uma hora. Descongele na geladeira e reaqueça uma única vez acima de 75 °C."
                  : "Label with recipe, preparation date and meal. Cool in shallow containers and freeze promptly at −18 °C. Freeze cooked rice within an hour. Thaw in the fridge and reheat once to above 75 °C."}{" "}
                <a href="https://www.foodsafety.gov/keep-food-safe/4-steps-to-food-safety">
                  FoodSafety.gov
                </a>{" "}
                ·{" "}
                <a href="https://www.food.gov.uk/print/pdf/node/4286#page=2">
                  FSA
                </a>
              </p>
            )}
          </div>
          {!!report.boxes.length && cart ? (
            <Cart
              pt={pt}
              dates={days.map((i) => list[i])}
              items={report.totals}
              first={first}
              batches={report.batches}
              checks={checks}
              save={saveChecks}
            />
          ) : (
            !!report.boxes.length && (
              <div className="prep-grid">
                <section>
                  <h2>{pt ? "1 · Preparar juntos" : "1 · Prep together"}</h2>
                  {operations.map(({ food, total, start, parts }) => (
                    <div className="food-stage" key={food}>
                      {launch(
                        "food:" + food,
                        t(food),
                        start ?? parts.map((p) => p.action).join(" · "),
                      )}
                      <details className="operation" open={all}>
                        <summary
                          aria-label={
                            t(food) + " · " + measure(food, total, pt)
                          }
                        >
                          {" "}
                          <b>
                            <Quantity food={food} grams={total} pt={pt} />
                          </b>
                        </summary>
                        {parts.map(({ method, action, uses, total: g }) => (
                          <div key={method}>
                            {(parts.length > 1 ||
                              (start &&
                                method !== "portion" &&
                                method !== "hydrate")) && (
                              <b>
                                {action} ·{" "}
                                <Quantity food={food} grams={g} pt={pt} />
                              </b>
                            )}
                            {uses.map((u) => (
                              <div key={u.id}>
                                <span>{t(recipes[u.id].title)}</span>
                                <b>
                                  <Quantity food={food} grams={u.g} pt={pt} />
                                </b>
                              </div>
                            ))}
                          </div>
                        ))}
                      </details>
                    </div>
                  ))}
                </section>
                <div>
                  <div className="spread">
                    <h2>
                      {pt
                        ? "2 · Finalizar e dividir"
                        : "2 · Finish and portion"}
                    </h2>
                    <button className="link" onClick={() => expand(!all)}>
                      {all
                        ? pt
                          ? "Recolher"
                          : "Collapse"
                        : pt
                          ? "Expandir"
                          : "Expand all"}
                    </button>
                  </div>
                  {report.batches.map(({ id, totals, boxes }) => (
                    <div className="recipe-stage" key={id}>
                      {launch(
                        "recipe:" + id,
                        t(recipes[id].title),
                        boxes.length +
                          " " +
                          (pt
                            ? boxes.length === 1
                              ? "porção"
                              : "porções"
                            : boxes.length === 1
                              ? "serving"
                              : "servings"),
                        id,
                      )}
                      <details
                        className="batch"
                        open={all || report.batches.length === 1}
                      >
                        <summary
                          aria-label={
                            t(recipes[id].title) + " · " + f(grams(totals))
                          }
                        >
                          {" "}
                          <b>{f(grams(totals))}</b>
                        </summary>
                        <div className="batch-body">
                          <Directions id={id} pt={pt} />
                          {freeze && !cart && (
                            <p className="ice">
                              {perishable.includes(id)
                                ? pt
                                  ? "Monte na hora. Mantenha os itens frescos separados."
                                  : "Assemble fresh. Keep fresh components separate."
                                : pt
                                  ? "Separe as porções antes de congelar. Adicione guarnições frescas ao servir."
                                  : "Portion before freezing. Add fresh toppings when serving."}
                            </p>
                          )}
                          {boxes.map(({ date: key, meal, weight }) => (
                            <section className="box" key={key + meal.i}>
                              <b>
                                {date(key)} · {t(labels[meal.i])} · {f(weight)}
                              </b>
                              <p>
                                <PortionList items={meal.ingredients} pt={pt} />
                              </p>
                            </section>
                          ))}
                        </div>
                      </details>
                    </div>
                  ))}
                </div>
              </div>
            )
          )}
        </>
      )}
    </section>
  );
}
