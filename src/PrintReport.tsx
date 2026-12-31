import { Quantity, PortionList } from "./Quantity";
import { measure } from "./measure";
import {
  shopping,
  shoppingName,
  purchaseStatus,
  departments,
  approximateUnits,
} from "./shopping";
import { prep, stages, type Weights } from "./prep";
import { labels } from "./plan";
import { allRecipes as recipes } from "./food";
import { translator } from "./i18n";
import { Directions } from "./Directions";
export function PrintReport({
  report,
  pt,
  cart,
  dates,
  checks,
  first,
  freeze,
}: {
  report: ReturnType<typeof prep>;
  pt: boolean;
  cart: boolean;
  dates: string[];
  checks: Weights;
  first: string;
  freeze: boolean;
}) {
  const lang = pt ? "pt-BR" : "en-US",
    t = translator(pt),
    g = (n: number) => n.toLocaleString(lang) + " g";
  const date = (key: string) =>
    new Date(key + "T12:00:00").toLocaleDateString(lang, {
      weekday: "short",
      day: "numeric",
      month: "short",
    });
  const rows = shopping(report.totals, dates);
  return (
    <div className="paper">
      <div className="paper-brand">
        <img src="/icon.svg?heart=2" alt="" width={32} height={32} />
        MealMate <small>{dates[0]?.slice(0, 4)}</small>
      </div>
      <h1>
        {cart
          ? pt
            ? "Lista de compras"
            : "Shopping list"
          : pt
            ? "Preparo da semana"
            : "Meal prep"}
      </h1>
      <p>
        {pt
          ? "Confira alérgenos e evite contato cruzado. As datas do plano não representam validade. Refrigere logo e congele porções para os próximos dias."
          : "Check allergens and prevent cross-contact. Plan dates do not indicate shelf life. Chill promptly and freeze portions for later days."}
      </p>
      <div className="paper-summary">
        {dates.map(date).join("   ·   ")}
        <div>
          {report.boxes.length} {pt ? "porções" : "servings"} · {rows.length}{" "}
          {pt ? "ingredientes" : "ingredients"}
          {report.gaps.length > 0 &&
            " · " +
              report.gaps.length +
              (pt ? " horários vazios" : " open slots")}
        </div>
      </div>
      {cart ? (
        <>
          <p>
            {pt
              ? "≈ Peso cru ou seco estimado. Confira tamanhos e rendimentos."
              : "≈ Estimated raw or dry weight. Check sizes and yields."}
          </p>
          <div className="paper-list">
            {departments.map((names, i) => {
              const group = rows.filter((r) => r.group === i);
              return !group.length ? null : (
                <section data-dept={i} key={i}>
                  <h3>{names[+pt]}</h3>
                  {group.map((r) => {
                    const status = purchaseStatus(r, checks, first),
                      units = approximateUnits(r.ingredient, r.buy, pt);
                    return (
                      <div className="paper-line" key={r.key}>
                        <i>{status.done ? "✓" : ""}</i>
                        <span>
                          {r.factor ? r.factor[pt ? 2 : 1] : shoppingName(r.ingredient, pt, t)}

                          {!!status.more && (
                            <small>
                              {pt ? " Faltam " : " Need "}
                              <Quantity
                                food={r.ingredient}
                                grams={status.more}
                                pt={pt}
                              />
                            </small>
                          )}
                        </span>
                        <b>
                          <Quantity
                            food={r.ingredient}
                            grams={r.buy}
                            pt={pt}
                            units={units?.text ?? ""}
                            approx={!!r.factor}
                          />
                        </b>
                      </div>
                    );
                  })}
                </section>
              );
            })}
          </div>
        </>
      ) : (
        <>
          <h2>{pt ? "01   Preparar juntos" : "01   Prep together"}</h2>
          <div className="paper-list">
            {stages(report.batches, pt).map((op) => (
              <section key={op.food}>
                <h3>
                  {t(op.food)}
                  <b>
                    <Quantity food={op.food} grams={op.total} pt={pt} />
                  </b>
                </h3>

                {op.parts.map((part) => (
                  <div key={part.method}>
                    <strong>
                      {op.start ? op.start + " · " : ""}
                      {part.action}
                      {op.parts.length > 1 &&
                        " · " + measure(op.food, part.total, pt, false)}
                    </strong>
                    {part.uses.map((u) => (
                      <div className="paper-line" key={u.id}>
                        <span>{t(recipes[u.id].title)}</span>
                        {part.uses.length > 1 && (
                          <b>
                            <Quantity food={op.food} grams={u.g} pt={pt} />
                          </b>
                        )}
                      </div>
                    ))}
                  </div>
                ))}
              </section>
            ))}
          </div>
          <h2>{pt ? "02   Finalizar e dividir" : "02   Finish and portion"}</h2>
          <p>
            {pt
              ? "Pesos dos ingredientes conforme indicado, antes da finalização."
              : "Ingredient weights as listed, before final assembly."}
            {freeze &&
              (pt
                ? " Separe as saladas e guarnições frescas antes de congelar."
                : " Set fresh salads and garnishes aside before freezing.")}
          </p>
          {report.batches.map((batch) => (
            <section className="paper-dish" key={batch.id}>
              <h3>
                {t(recipes[batch.id].title)}
                <b>× {batch.boxes.length}</b>
              </h3>
              <Directions id={batch.id} pt={pt} amounts={batch.totals} />
              {batch.boxes.map(({ date: key, meal, weight }) => (
                <div className="paper-line" key={key + meal.i}>
                  <span>
                    <strong>
                      {date(key)} · {t(labels[meal.i])}
                    </strong>
                    <PortionList items={meal.ingredients} pt={pt} />
                  </span>
                  <b>{g(weight)}</b>
                </div>
              ))}
            </section>
          ))}
        </>
      )}
    </div>
  );
}
