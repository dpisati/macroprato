import { useTabState, indexList } from "./navigation";
import { SegmentedChoice } from "./ui";
import { macroLegend, inMacroOrder, progressPie } from "./macroLegend";
import { Directions } from "./Directions";
import { useId, useRef, useSyncExternalStore } from "react";
import { Quantity } from "./Quantity";

import videos from "./videos.json";
import { RecipeVideo } from "./Video";
import { containsFruit, recipeQuery } from "./search";
import { RecipeSearch } from "./ui";
import { MatchMode } from "./MatchMode";
import { selectable, proteinFirst, matchesTags } from "./catalog";
import { MultiSelect } from "./ui";
import { Pill, ToggleButton } from "./ui";
import { TodayBadge } from "./ui/date";
import { dateKey } from "./calendar";
import type { Meal } from "./calendar";
import { useState, type ReactNode } from "react";
import {
  SlidersHorizontal,
  Plus,
  Pencil,
  Apple,
  Citrus,
  Utensils,
  Fish,
  Beef,
  Drumstick,
  Leaf,
  Egg,
  Heart,
} from "lucide-react";
import {
  allCatalog as catalog,
  kinds,
  groups,
  groupFor,
  matching,
  tags,
  diets,
} from "./catalog";
import { labels, sum, type Profile } from "./plan";
import { allRecipes as recipes, nutrients } from "./food";
import { translator } from "./i18n";
import { Plate } from "./Plate";
const highlightLabels = [...kinds, ["Fruit", "Fruta"]];
const symbols = [Apple, Utensils, Fish, Beef, Drumstick, Leaf, Egg, Citrus];
export function SymbolMark({ kind, pt }: { kind: number; pt: boolean }) {
  const Icon = symbols[kind];
  return (
    <span
      className={"mark k" + kind}
      role="img"
      aria-label={highlightLabels[kind][+pt]}
    >
      <Icon size={17} aria-hidden />
    </span>
  );
}
type Common = { pt: boolean; x: Profile; favs: number[] };
function DayNutrition({
  compact,
  target,
  total,
  pt,
  date,
}: {
  compact: boolean;
  target?: number[];
  total: number[];
  pt: boolean;
  date: string;
}) {
  const { energy, gradient, labels, shares } = macroLegend(total, pt);
  const progress = compact ? progressPie(total, target) : null;
  const available = !!energy || !!progress;
  const [offset, show] = useState<number | null>(null);
  const id = useId();
  const dismissOnClick = useRef(false);
  const kcal = Math.round(energy);
  const title = date + " · " + kcal + " kcal";
  function reveal(el: HTMLButtonElement) {
    const r = el.getBoundingClientRect(),
      center = r.left + r.width / 2;
    show(Math.max(132, Math.min(window.innerWidth - 132, center)) - center);
  }
  return (
    <div className="week-nutrition">
      <button
        type="button"
        className="week-pie"
        disabled={!available}
        aria-label={
          compact
            ? title +
              (pt ? " · Ver macros planejados" : " · View planned macros")
            : title
        }
        aria-describedby={offset !== null ? id : undefined}
        onPointerDown={() => {
          dismissOnClick.current = compact && offset !== null;
        }}
        onMouseEnter={(e) => {
          if (!compact) reveal(e.currentTarget);
        }}
        onMouseLeave={() => {
          if (!compact) show(null);
        }}
        onFocus={(e) => reveal(e.currentTarget)}
        onClick={(e) => {
          if (e.detail && dismissOnClick.current) {
            dismissOnClick.current = false;
            show(null);
            return;
          }
          e.currentTarget.focus({ preventScroll: true });
          reveal(e.currentTarget);
        }}
        onBlur={() => show(null)}
        onKeyDown={(e) => {
          if (e.key === "Escape") show(null);
        }}
      >
        <span
          className="week-disc"
          style={{ background: progress?.gradient ?? gradient }}
          aria-hidden
        />
        <b className="week-calories">
          <span>{kcal}</span>
          <small> kcal</small>
        </b>
      </button>
      {!compact &&
        inMacroOrder(labels, (label, i) => {
          const grams = total[i + 1],
            goal = target?.[i + 1],
            pct = goal && goal > 0 ? Math.round((100 * grams) / goal) : null;
          const text =
            label +
            " · " +
            Math.round(grams) +
            " g" +
            (pct === null
              ? ""
              : " / " + Math.round(goal!) + " g · " + pct + "%");
          return (
            <span
              className="week-meter"
              key={i}
              data-nutrient={i + 1}
              title={text}
              aria-label={text}
              role="img"
            >
              <small>{label[0]}</small>
              {Math.round(grams)}
              <small>g</small>
              {pct !== null && (
                <>
                  <em>{pct}%</em>
                  <i className="week-track">
                    <i style={{ width: Math.min(100, pct) + "%" }} />
                  </i>
                </>
              )}
            </span>
          );
        })}
      {offset !== null && available && (
        <div
          id={id}
          role="tooltip"
          className="week-breakdown"
          style={{ marginLeft: offset }}
        >
          <strong>{title}</strong>
          {compact && (
            <small>
              {progress
                ? pt
                  ? "Planejado · % da meta diária"
                  : "Planned · % of daily target"
                : pt
                  ? "Planejado · % das calorias"
                  : "Planned · % of calories"}
            </small>
          )}
          {inMacroOrder(labels, (label, i) => {
            const pct = progress?.percentages[i] ?? shares[i];
            return (
              <div key={i} data-nutrient={i + 1}>
                <span>{label}</span>
                <b>
                  {Math.round(total[i + 1])}
                  {progress && target
                    ? " / " + Math.round(target[i + 1])
                    : ""}{" "}
                  g
                </b>
                <b>{pct}%</b>
                {progress && (
                  <i className="week-track" aria-hidden>
                    <i style={{ width: Math.min(100, pct) + "%" }} />
                  </i>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
const desktopWeek = "(min-width: 761px)";
function observeDesktopWeek(change: () => void) {
  const media = window.matchMedia(desktopWeek);
  media.addEventListener("change", change);
  return () => media.removeEventListener("change", change);
}
export function Week({
  targets,
  today,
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
  actions: (m: Meal, day: number, cell?: boolean) => ReactNode;
  today: string;
  showVideo: boolean;
  plans: Meal[][];
  targets?: number[][];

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
  const inline = useSyncExternalStore(
    observeDesktopWeek,
    () => window.matchMedia(desktopWeek).matches,
    () => false,
  );
  const [highlight, accent] = useTabState<number[]>("highlight", [], indexList);
  const [preview, previewTag] = useState<number | null>(null);
  const visibleTags = preview === null ? highlight : [...highlight, preview];
  const [hover, inspect] = useState<[number, number] | null>(null);
  const [pin, pinMeal] = useState<[number, number] | null>(null);
  const [col, which] = pin ??
    hover ?? [d, plans[d].find((m) => m.id >= 0)?.i ?? rows[0]];
  const [eatenOnly, setEatenOnly] = useTabState("weekEaten", false);
  const current = plans[col].find((m) => m.i === which) ?? plans[col][0];
  const active = recipes[current.id];
  const beside = inline && !!videos[current.id];
  const media = active && showVideo && (
    <RecipeVideo id={current.id} pt={pt} title={t(active.title)} />
  );
  const amount = (n: number) =>
    Math.round(n).toLocaleString(pt ? "pt-BR" : "en-US");
  return (
    <section className="matrix">
      <div className="spread matrix-filter">
        {!inline && (
          <button
            className="legend-trigger"
            popoverTarget="week-legend"
            aria-label={pt ? "Destaques" : "Highlights"}
          >
            <SlidersHorizontal size={15} />
            <span>{pt ? "Destaques" : "Highlights"}</span>
            {highlight.length > 0 && <b>{highlight.length}</b>}
          </button>
        )}
        <div
          id={inline ? "weekly-highlights" : "week-legend"}
          popover={inline ? undefined : "auto"}
          className="keyline"
          aria-label={pt ? "Legenda" : "Legend"}
          role="group"
        >
          {!inline && (
            <strong>{pt ? "Destacar pratos" : "Highlight meals"}</strong>
          )}
          {highlightLabels.map((pair, i) => (
            <Pill
              key={i}
              aria-label={pair[lang]}
              aria-pressed={highlight.includes(i)}
              className={"k" + i}
              onPointerEnter={(e) => {
                if (inline && e.pointerType === "mouse") previewTag(i);
              }}
              onPointerLeave={() => previewTag(null)}
              onPointerCancel={() => previewTag(null)}
              onFocus={(e) => {
                if (inline && e.currentTarget.matches(":focus-visible"))
                  previewTag(i);
              }}
              onBlur={() => previewTag(null)}
              onClick={() => {
                previewTag(null);
                accent(
                  highlight.includes(i)
                    ? highlight.filter((v) => v !== i)
                    : [...highlight, i],
                );
              }}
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
          {!inline && (
            <>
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
            </>
          )}
        </div>
        <div className="week-tools" data-ui="equal-actions">
          {fillButton}
        </div>
      </div>
      <table aria-label={pt ? "Cardápio semanal" : "Weekly menu"}>
        <thead>
          <tr>
            <th>{pt ? "Refeição" : "Meal"}</th>
            {dates.map((a, n) => (
              <th scope="col" key={a}>
                <button
                  aria-current={dateKey(date(n)) === today ? "date" : undefined}
                  aria-pressed={d === n}
                  onClick={() => select(n)}
                >
                  {a} <b>{date(n).getDate()}</b>
                  {dateKey(date(n)) === today && <TodayBadge pt={pt} />}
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
                  <td key={n} className="meal-cell">
                    <button
                      className={"tile k" + catalog[m.id].primary}
                      data-highlight={
                        !visibleTags.length
                          ? undefined
                          : visibleTags.some((tag) =>
                                tag === kinds.length
                                  ? containsFruit(a.ingredients)
                                  : catalog[m.id].tags.includes(tag),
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
                    {inline && actions(m, n, true)}
                  </td>
                );
              })}
            </tr>
          ))}
        </tbody>
        <tfoot data-nutrient="0">
          <tr>
            <th scope="row">
              <div className="week-nutrition">
                <b>kcal</b>
                {inMacroOrder(
                  macroLegend([0, 0, 0, 0], pt).labels,
                  (label, i) => (
                    <span key={label} data-nutrient={i + 1}>
                      {label}
                    </span>
                  ),
                )}
              </div>
            </th>
            {plans.map((list, n) => (
              <td key={n}>
                <DayNutrition
                  compact={!inline}
                  target={targets?.[n]}
                  total={sum(
                    inline && eatenOnly ? list.filter((m) => m.eaten) : list,
                  )}
                  pt={pt}
                  date={dates[n] + " " + date(n).getDate()}
                />
              </td>
            ))}
          </tr>
        </tfoot>
      </table>
      {inline && (
        <div className="week-modes">
          <span>
            {targets
              ? pt
                ? "Barras · % da meta diária"
                : "Bars · % of daily target"
              : pt
                ? "Totais do dia"
                : "Daily totals"}
          </span>
          <SegmentedChoice<boolean>
            label={pt ? "Totais da semana" : "Weekly totals"}
            value={eatenOnly}
            onChange={setEatenOnly}
            options={[
              [false, pt ? "Planejado" : "Planned"],
              [true, pt ? "Consumido" : "Eaten"],
            ]}
          />
        </div>
      )}
      <div className="week-preview" data-columns={beside ? 2 : 1}>
        <div className="week-copy">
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
                      {inMacroOrder(current.total, (v, i) => (
                        <span key={i} data-nutrient={i}>
                          {i > 0 ? " · " : ""}
                          {amount(v) +
                            [" kcal", "g P", "g C", "g " + t("G")][i]}
                        </span>
                      ))}{" "}
                    </small>
                  </span>
                </>
              ) : (
                <b>
                  {dates[col]} · {t(labels[current.i])} ·{" "}
                  {pt ? "Adicionar" : "Add"}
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
                  {Object.values(current.ingredients).reduce(
                    (n, g) => n + g,
                    0,
                  )}{" "}
                  g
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
                <div className="week-steps">
                  <h3>{t("Preparo")}</h3>
                  <Directions id={current.id} pt={pt} />
                </div>
                {!beside && media}
              </div>
            </details>
          )}
        </div>
        {beside && media}
      </div>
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
  const pool = selectable(x.diet)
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
        <div className="spread">
          <b role="status">
            <button className="diet-edit" onClick={editDiet}>
              {x.diet === 0
                ? pt
                  ? "Onívora"
                  : "Omnivore"
                : diets[x.diet][lang]}{" "}
              <Pencil size={13} />
            </button>
            <span className="sr-only">
              {pt ? "Resultados" : "Results"} · {results.length}
            </span>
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
                    {a.personal
                      ? pt
                        ? "Minha refeição"
                        : "My meal"
                      : a.min + " min"}{" "}
                    ·{" "}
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
