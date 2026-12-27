import { Cart } from "./cart";
import { useState } from "react";
import { Printer, Snowflake } from "lucide-react";
import { dateKey, offsetDate, emptyDay, type Calendar } from "./calendar";
import { prep, grams, type Weights } from "./prep";
import { recipes } from "./food";
import { labels, type Profile } from "./plan";
import { translator } from "./i18n";
import { Plate } from "./Plate";
export type Selection = {
  first: string;
  days: number[];
  freeze: boolean;
  eaten: boolean;
};
export function MealPrep({
  calendar,
  x,
  pt,
  monday,
  selection,
  change,
  checks,
  saveChecks,
}: {
  calendar: Calendar;
  x: Profile;
  pt: boolean;
  monday: Date;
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
  const report =
    days.length >= 2
      ? prep(
          calendar,
          days.map((i) => list[i]),
          emptyDay(x).meals,
          eaten,
        )
      : null;
  const entries = (weights: Weights) =>
    Object.entries(weights).map(([k, v]) => (
      <div key={k}>
        <span>{t(k)}</span>
        <b>{f(v)}</b>
      </div>
    ));
  const perishable = [1, 3, 4, 11, 14, 15];
  const [cart, shop] = useState(false);
  const [all, expand] = useState(false);
  return (
    <section className="prep">
      <div className="spread">
        <h1>{pt ? "Preparo de marmitas" : "Meal Prep"}</h1>
        <button
          className="print"
          disabled={!report?.boxes.length}
          onClick={() => window.print()}
        >
          <Printer size={16} />
          {pt ? "Imprimir" : "Print"}
        </button>
      </div>
      <div
        className="subnav"
        role="group"
        aria-label={pt ? "Relatório" : "Report"}
      >
        <button aria-pressed={!cart} onClick={() => shop(false)}>
          {pt ? "Preparo" : "Batch cooking"}
        </button>
        <button aria-pressed={cart} onClick={() => shop(true)}>
          {pt ? "Lista de compras" : "Shopping list"}
        </button>
      </div>
      <div className="prep-controls">
        <div className="prep-line">
          <label>
            {pt ? "A partir de" : "Starting on"}
            <input
              type="date"
              value={first}
              onChange={(e) => {
                if (e.target.value)
                  change({ ...selection, first: e.target.value });
              }}
            />
          </label>
          <button
            onClick={() =>
              change({
                ...selection,
                first: dateKey(monday),
                days: [0, 1, 2, 3, 4, 5, 6],
              })
            }
          >
            {pt ? "Semana inteira" : "Whole week"}
          </button>
          <label>
            <input
              type="checkbox"
              checked={freeze}
              onChange={(e) =>
                change({ ...selection, freeze: e.target.checked })
              }
            />
            <Snowflake size={15} />
            {pt ? "Planejar congelamento" : "Plan freezing"}
          </label>
          <label>
            <input
              type="checkbox"
              checked={eaten}
              onChange={(e) =>
                change({ ...selection, eaten: e.target.checked })
              }
            />
            {pt ? "Incluir consumidas" : "Include eaten meals"}
          </label>
        </div>
        <div
          className="prep-dates"
          role="group"
          aria-label={pt ? "Selecione 2 a 7 dias" : "Choose 2 to 7 days"}
        >
          {list.map((key, i) => (
            <button
              key={key}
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
              {date(key)}
              <small>
                {calendar[key]?.meals.filter(
                  (m) => m.id >= 0 && (eaten || !m.eaten),
                ).length ?? 0}{" "}
                {pt ? "porções" : "servings"}
              </small>
            </button>
          ))}
        </div>
      </div>
      {!report ? (
        <p>{pt ? "Selecione de 2 a 7 dias." : "Choose 2 to 7 days."}</p>
      ) : (
        <>
          <div className="prep-note">
            <h2>
              {days.length} {pt ? "dias" : "days"} · {report.boxes.length}{" "}
              {pt ? "marmitas" : "containers"} · {report.batches.length}{" "}
              {pt ? "receitas" : "recipes"}
            </h2>
            <p>
              {days
                .slice()
                .sort()
                .map((i) => date(list[i]))
                .join(" · ")}{" "}
              · {start.getFullYear()}
            </p>
            {report.eaten > 0 && (
              <p>
                {pt
                  ? "Já consumidas e excluídas"
                  : "Already eaten and excluded"}{" "}
                · {report.eaten}
              </p>
            )}
            {report.gaps.length > 0 && (
              <details>
                <summary>
                  {pt ? "Horários sem prato" : "Open slots"} ·{" "}
                  {report.gaps.length}
                </summary>
                {report.gaps.map((a) => (
                  <span key={a.date + a.i}>
                    {date(a.date)} · {t(labels[a.i])}
                    <br />
                  </span>
                ))}
              </details>
            )}
            {!report.boxes.length ? (
              <p>
                {pt
                  ? "Adicione refeições ao calendário ou escolha outros dias."
                  : "Add meals to your plan or choose other dates."}
              </p>
            ) : (
              <p>
                {pt
                  ? "Uma marmita por refeição, incluindo lanches. Pese cada ingrediente no estado indicado. Arroz cozido, leguminosas cozidas, carnes prontas e soja hidratada já estão nesse estado na pesagem. Os totais somam os ingredientes antes da montagem. Água, evaporação e rendimento final não são estimados."
                  : "One container per meal, including snacks. Weigh each ingredient as listed. Weigh cooked rice, cooked legumes, prepared meats and hydrated soy after preparation. Totals are ingredient weights before assembly. Added water, evaporation and final yield are not estimated."}
              </p>
            )}
            {freeze && !cart && (
              <p className="ice">
                {pt
                  ? "Etiquete com receita, data de preparo e refeição. Resfrie em recipientes rasos e congele prontamente a −18 °C. Para arroz cozido, congele em até uma hora. Descongele na geladeira e reaqueça uma única vez até 74 °C."
                  : "Label with recipe, preparation date and meal. Cool in shallow containers and freeze promptly at −18 °C. Freeze cooked rice within an hour. Thaw in the fridge and reheat once to 74 °C."}{" "}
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
              checks={checks}
              save={saveChecks}
            />
          ) : (
            !!report.boxes.length && (
              <div className="prep-grid">
                <section>
                  <h2>{pt ? "Ingredientes totais" : "Total ingredients"}</h2>
                  <div className="weights">{entries(report.totals)}</div>
                  <strong>{f(grams(report.totals))}</strong>
                </section>
                <div>
                  <div className="spread">
                    <h2>{pt ? "Preparo em lote" : "Batch cooking"}</h2>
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
                    <details
                      className="batch"
                      key={id}
                      open={all || report.batches.length === 1}
                    >
                      <summary>
                        <Plate id={id} />
                        <b>{t(recipes[id].title)}</b>
                        <span>
                          × {boxes.length} · {f(grams(totals))}
                        </span>
                      </summary>
                      <div className="batch-body">
                        <div className="weights">{entries(totals)}</div>
                        <p>
                          {pt
                            ? "Prepare os componentes em lote e separe pelas quantidades abaixo. Se as proporções variarem, misture cada porção separadamente."
                            : "Prepare components in bulk and portion according to the weights below. If ratios differ, mix each serving separately."}{" "}
                          {t(recipes[id].steps)}
                        </p>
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
                              {Object.entries(meal.ingredients)
                                .map(
                                  ([k, v]) =>
                                    f(v) + " " + t(k).toLocaleLowerCase(locale),
                                )
                                .join(" · ")}
                            </p>
                          </section>
                        ))}
                      </div>
                    </details>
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
