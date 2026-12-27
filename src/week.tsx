import { Quantity } from "./Quantity";

import { RecipeVideo } from "./Video";
import { recipeQuery } from "./search";
import { RecipeSearch } from "./ui";
import { MatchMode } from "./MatchMode";
import { proteinFirst, matchesTags } from "./catalog";
import { MultiSelect } from "./ui";
import { Pill, ToggleButton } from "./ui";
import type { Meal } from "./calendar";
import { useState, type ReactNode } from "react";
import {
  SlidersHorizontal,
  Plus,
  Pencil,
  Apple,
  Utensils,
  Fish,
  Beef,
  Drumstick,
  Leaf,
  Egg,
  Heart,
} from "lucide-react";
import {
  catalog,
  kinds,
  groups,
  groupFor,
  matching,
  tags,
  diets,
} from "./catalog";
import { labels, sum, type Profile } from "./plan";
import { recipes, nutrients } from "./food";
import { translator } from "./i18n";
import { Plate } from "./Plate";
const symbols = [Apple, Utensils, Fish, Beef, Drumstick, Leaf, Egg];
export function SymbolMark({ kind, pt }: { kind: number; pt: boolean }) {
  const Icon = symbols[kind];
  return (
    <span className={"mark k" + kind} role="img" aria-label={kinds[kind][+pt]}>
      <Icon size={17} aria-hidden />
    </span>
  );
}
type Common = { pt: boolean; x: Profile; favs: number[] };
export function Week({
  showVideo,
  actions,
  fillButton,
  plans,
  pt,
  x,
  favs,

  d,
  dates,
  date,
  open,
  select,
}: Common & {
  fillButton: ReactNode;
  actions: (m: Meal, day: number) => ReactNode;
  showVideo: boolean;
  plans: Meal[][];

  d: number;
  dates: string[];
  date: (d: number) => Date;
  open: (d: number, i: number, id: number) => void;
  select: (d: number) => void;
}) {
  const t = translator(pt),
    lang = +pt;
  const rows = [...new Set(plans.flatMap((list) => list.map((m) => m.i)))].sort(
    (a, b) => a - b,
  );
  const [highlight, accent] = useState<number[]>([]);
  const [hover, inspect] = useState<[number, number] | null>(null);
  const [pin, pinMeal] = useState<[number, number] | null>(null);
  const [col, which] = pin ??
    hover ?? [d, plans[d].find((m) => m.id >= 0)?.i ?? rows[0]];
  const current = plans[col].find((m) => m.i === which) ?? plans[col][0];
  const active = recipes[current.id];
  const amount = (n: number) =>
    Math.round(n).toLocaleString(pt ? "pt-BR" : "en-US");
  return (
    <section className="matrix">
      <div className="spread matrix-filter">
        <button
          className="legend-trigger"
          popoverTarget="week-legend"
          aria-label={pt ? "Destaques" : "Highlights"}
        >
          <SlidersHorizontal size={15} />
          <span>{pt ? "Destaques" : "Highlights"}</span>
          {highlight.length > 0 && <b>{highlight.length}</b>}
        </button>
        <div
          id="week-legend"
          popover="auto"
          className="keyline"
          aria-label={pt ? "Legenda" : "Legend"}
          role="group"
        >
          <strong>{pt ? "Destacar pratos" : "Highlight meals"}</strong>
          {kinds.map((pair, i) => (
            <Pill
              key={i}
              aria-label={pair[lang]}
              aria-pressed={highlight.includes(i)}
              className={"k" + i}
              onClick={() =>
                accent(
                  highlight.includes(i)
                    ? highlight.filter((v) => v !== i)
                    : [...highlight, i],
                )
              }
            >
              <SymbolMark kind={i} pt={pt} />
              {pair[lang]}
            </Pill>
          ))}
          <button
            className="reset-highlights"
            disabled={highlight.length === 0}
            onClick={() => accent([])}
          >
            {pt ? "Limpar" : "Clear"}
          </button>
          <p>
            {pt
              ? "Toque no prato para ver a receita, trocar ou favoritar."
              : "Tap a meal to see details, swap it or save it."}
          </p>
          <button
            data-primary
            popoverTarget="week-legend"
            popoverTargetAction="hide"
          >
            {pt ? "Pronto" : "Done"}
          </button>
        </div>
        <div className="week-tools">{fillButton}</div>
      </div>
      <table aria-label={pt ? "Cardápio semanal" : "Weekly menu"}>
        <thead>
          <tr>
            <th>{pt ? "Refeição" : "Meal"}</th>
            {dates.map((a, n) => (
              <th scope="col" key={a}>
                <button aria-pressed={d === n} onClick={() => select(n)}>
                  {a} <b>{date(n).getDate()}</b>
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <th scope="row">{t(labels[r])}</th>
              {plans.map((meals, n) => {
                const m = meals.find((meal) => meal.i === r);
                if (!m) return <td key={n}>—</td>;
                if (m.id < 0)
                  return (
                    <td key={n}>
                      <button
                        className="tile vacant"
                        aria-label={[
                          dates[n],
                          t(labels[r]),
                          m.time ?? "",
                          pt ? "Adicionar" : "Add",
                        ].join(" ")}
                        onFocus={() => {
                          pinMeal(null);
                          inspect([n, r]);
                        }}
                        onMouseEnter={() => inspect([n, r])}
                        onClick={() => open(n, r, -1)}
                      >
                        <Plus size={16} strokeWidth={1.6} aria-hidden />
                        {m.time && <time>{m.time}</time>}
                      </button>
                    </td>
                  );
                const a = recipes[m.id],
                  title = t(a.title),
                  fav = favs.includes(m.id);
                return (
                  <td key={n}>
                    <button
                      className={"tile k" + catalog[m.id].primary}
                      data-highlight={
                        !highlight.length
                          ? undefined
                          : highlight.some((tag) =>
                                catalog[m.id].tags.includes(tag),
                              )
                            ? "on"
                            : "off"
                      }
                      aria-label={[
                        dates[n],
                        t(labels[m.i]),
                        m.time ?? "",
                        title,
                        kinds[catalog[m.id].primary][lang],
                        amount(m.total[0]) + " kcal",
                        fav ? "♥" : "",
                        m.eaten ? (pt ? "Consumido" : "Eaten") : "",
                      ].join(" ")}
                      onMouseEnter={() => inspect([n, r])}
                      onFocus={() => {
                        pinMeal(null);
                        inspect([n, r]);
                      }}
                      aria-pressed={col === n && which === r}
                      onClick={() => pinMeal([n, r])}
                    >
                      <SymbolMark kind={catalog[m.id].primary} pt={pt} />
                      <span>{title}</span>
                      {m.time && <time>{m.time}</time>}
                      {m.eaten && (
                        <b
                          className="tick"
                          aria-label={pt ? "Consumido" : "Eaten"}
                        >
                          ✓
                        </b>
                      )}
                      {fav && (
                        <Heart className="pin" size={12} fill="currentColor" />
                      )}
                    </button>
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot data-nutrient="0">
          <tr>
            <th scope="row">kcal</th>
            {plans.map((list, n) => (
              <td key={n}>{amount(sum(list)[0])}</td>
            ))}
          </tr>
        </tfoot>
      </table>
      <div className="peek" aria-live="polite">
        <button
          className="peek-open"
          onClick={() => open(col, current.i, current.id)}
        >
          {active ? (
            <>
              <Plate id={current.id} />
              <span>
                <small>
                  {dates[col]} · {t(labels[current.i])} · {active.min} min
                </small>
                <b>{t(active.title)}</b>
                <small>
                  {current.total.map((v, i) => (
                    <span key={i} data-nutrient={i}>
                      {i > 0 ? " · " : ""}
                      {amount(v) + [" kcal", "g P", "g C", "g " + t("G")][i]}
                    </span>
                  ))}{" "}
                </small>
              </span>
            </>
          ) : (
            <b>
              {dates[col]} · {t(labels[current.i])} · {pt ? "Adicionar" : "Add"}
            </b>
          )}
        </button>
        {active && actions(current, col)}
      </div>
      {active && (
        <details
          key={col + "-" + current.i + "-" + current.id}
          open
          className="week-detail"
        >
          <summary>
            {pt ? "Detalhes da refeição" : "Meal details"}{" "}
            <span>
              {Object.values(current.ingredients).reduce((n, g) => n + g, 0)} g
            </span>
          </summary>
          <div className="details-layout">
            <div className="week-ingredients">
              {Object.entries(current.ingredients).map(([name, g]) => (
                <div key={name}>
                  <span>{t(name)}</span>
                  <strong>
                    <Quantity food={name} grams={g} pt={pt} />
                  </strong>
                  <span className="ingredient-kcal" data-nutrient="0">
                    {amount(nutrients({ [name]: g })[0])} kcal
                  </span>
                </div>
              ))}
            </div>
            {showVideo && (
              <RecipeVideo id={current.id} pt={pt} title={t(active.title)} />
            )}
          </div>
        </details>
      )}
    </section>
  );
}
export function Swap({
  editDiet,
  pt,
  x,
  favs,
  slot,
  extra,
  favorite,
  apply,
}: Common & {
  editDiet: () => void;
  slot: number;
  extra?: boolean;
  favorite: (id: number) => ReactNode;
  apply: (id: number) => void;
}) {
  const [any, setAny] = useState(true);
  const [group, filter] = useState(extra ? [] : [groupFor(slot)]),
    [selected, change] = useState<number[]>([]),
    [only, star] = useState(false);
  const lang = +pt,
    t = translator(pt);
  const pool = matching(x.diet, -1)
    .filter(
      (id) =>
        !group.length || catalog[id].groups.some((g) => group.includes(g)),
    )
    .filter((id) => !only || favs.includes(id));
  const [query, search] = useState("");
  const matches = recipeQuery(query);
  const available = tags.flatMap((_, i) =>
    matching(x.diet, -1, [i]).length ? [i] : [],
  );
  const applied = selected.length === available.length ? [] : selected;
  const results = proteinFirst(
    pool.filter((id) => matches(id) && matchesTags(id, applied, any)),
    x.likes,
    0,
  );
  return (
    <>
      <div className="filterbox">
        {extra && (
          <small>
            {pt ? "Só neste dia" : "This day only"} · {t(labels[slot])}
          </small>
        )}
        <div className="spread">
          <b role="status">
            <button className="diet-edit" onClick={editDiet}>
              {diets[x.diet][lang]} <Pencil size={13} />
            </button>{" "}
            · {results.length}
          </b>
          <button
            className="link"
            onClick={() => {
              search("");
              filter([]);
              change([]);
              star(false);
              setAny(true);
            }}
          >
            {pt ? "Limpar" : "Reset"}
          </button>
        </div>
        <RecipeSearch pt={pt} value={query} onChange={search} />
        <div className="swap-controls">
          <MultiSelect
            label={pt ? "Tipo de refeição" : "Meal type"}
            all={pt ? "Todas" : "All meals"}
            pt={pt}
            options={groups.map((g) => g[lang])}
            value={group}
            onChange={filter}
          />
          <MultiSelect
            compact
            label={pt ? "Ingredientes e pratos" : "Ingredients and dishes"}
            all={pt ? "Filtros" : "Filters"}
            pt={pt}
            options={available.map((i) => tags[i][lang])}
            value={selected.map((i) => available.indexOf(i))}
            onChange={(values) => {
              if (values.length === available.length) setAny(true);
              change(values.map((i) => available[i]));
            }}
          />
          <ToggleButton
            className="favorites-only"
            aria-label={t("Favoritos")}
            title={t("Favoritos")}
            aria-pressed={only}
            onClick={() => {
              star(!only);
            }}
          >
            <Heart size={17} fill={only ? "currentColor" : "none"} />
          </ToggleButton>
        </div>
      </div>
      {applied.length > 1 && <MatchMode pt={pt} any={any} change={setAny} />}
      {!!applied.length && (
        <div className="chips applied">
          {selected.map((i) => (
            <Pill
              key={i}
              aria-label={(pt ? "Remover " : "Remove ") + tags[i][lang]}
              onClick={() => change(selected.filter((a) => a !== i))}
            >
              {tags[i][lang]} <span aria-hidden>×</span>
            </Pill>
          ))}
        </div>
      )}
      {!results.length && (
        <p>
          {!only
            ? pt
              ? "Nenhuma receita encontrada. Tente outro termo ou limpe os filtros."
              : "No recipes found. Try another search or reset filters."
            : pt
              ? "Nenhum favorito compatível. Limpe os filtros."
              : "No matching favorites. Reset filters to see more."}
        </p>
      )}
      <div className="library">
        {results.map((id) => {
          const a = recipes[id];
          return (
            <article key={id}>
              <button onClick={() => apply(id)}>
                <Plate id={id} />
                <span>
                  <b>{t(a.title)}</b>
                  <small>
                    {a.min} min ·{" "}
                    <strong data-nutrient="1">
                      {Math.round(nutrients(a.ingredients)[1])}
                      {t(" g de proteína")}
                    </strong>
                  </small>
                </span>
              </button>
              {favorite(id)}
            </article>
          );
        })}
      </div>
    </>
  );
}
