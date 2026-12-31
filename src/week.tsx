import * as Dialog from "@radix-ui/react-dialog";
import { MacroBadges } from "./ui/MacroBadges";
import { useTabState, indexList } from "./navigation";
import { ActionButton, Button, Modal, SegmentedChoice } from "./ui";
import { macroLegend, inMacroOrder, progressPie } from "./macroLegend";
import { Directions } from "./Directions";
import { useId, useRef, useLayoutEffect, useSyncExternalStore } from "react";
import { IngredientPortion } from "./Quantity";

import { recipeVideoId, RecipeVideo } from "./Video";
import { containsFruit, recipeQuery } from "./search";
import { RecipeSearch } from "./ui";
import { MatchMode } from "./MatchMode";
import { selectable, proteinFirst, matchesTags } from "./catalog";
import { Select } from "./ui";
import { Pill, ToggleButton } from "./ui";
import { TodayBadge } from "./ui/date";
import { dateKey } from "./calendar";
import type { Meal } from "./calendar";
import { useState, type ReactNode } from "react";
import {
  SlidersHorizontal,
  X,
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
  tagOrder,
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
  openDay,
  compact,
  eaten,
  target,
  total,
  pt,
  date,
}: {
  openDay: () => void;
  compact: boolean;
  eaten: boolean;
  target?: number[];
  total: number[];
  pt: boolean;
  date: string;
}) {
  const { energy, gradient, labels, shares } = macroLegend(total, pt);
  const progress = progressPie(total, target);
  const available = !!energy || !!progress;
  const [offset, show] = useState<number | null>(null);
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const kcal = Math.round(energy);
  const mode = eaten
    ? pt
      ? "Consumido"
      : "Eaten"
    : pt
      ? "Planejado"
      : "Planned";
  const title = date + " · " + kcal + " kcal";
  function reveal(el: HTMLButtonElement) {
    const r = el.getBoundingClientRect(),
      center = r.left + r.width / 2;
    const inset = parseFloat(getComputedStyle(el).getPropertyValue("--breakdown-width")) / 2 + 10;
    show(Math.max(inset, Math.min(window.innerWidth - inset, center)) - center);
  }
  const breakdown = offset !== null && available && (
    <div
      id={id}
      role={compact ? undefined : "tooltip"}
      className="week-breakdown"
      style={compact ? undefined : { marginLeft: offset ?? 0 }}
    >
      <strong>{title}</strong>
      <small>
        {mode} ·{" "}
        {progress
          ? pt
            ? "% da meta diária"
            : "% of daily target"
          : pt
            ? "% das calorias"
            : "% of calories"}
      </small>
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
  );
  return (
    <div className="week-nutrition">
      <button
        type="button"
        ref={trigger}
        className="week-pie"
        aria-label={
          title + " · " + mode + " · " + (compact && available
            ? pt ? "Ver macronutrientes" : "View macros"
            : pt ? "Abrir dia" : "Open day")
        }
        aria-haspopup={compact && available ? "dialog" : undefined}
        aria-describedby={!compact && offset !== null && available ? id : undefined}
        onMouseEnter={(e) => {
          if (!compact) reveal(e.currentTarget);
        }}
        onMouseLeave={() => {
          if (!compact) show(null);
        }}
        onFocus={(e) => { if (!compact) reveal(e.currentTarget); }}
        onClick={(e) => {
          // A first touch on the chart reveals its breakdown. The number always opens the day.
          if (
            !compact ||
            !available ||
            (e.target instanceof Element && e.target.closest(".week-calories"))
          ) {
            openDay();
            return;
          }
          e.currentTarget.focus({ preventScroll: true });
          show(0);
        }}
        onBlur={() => { if (!compact) show(null); }}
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
      {offset !== null && available && (compact ? (
        <Dialog.Root open onOpenChange={open => !open && show(null)}>
          <Modal className="week-macro-dialog" overlayClassName="overlay week-macro-overlay"
            onCloseAutoFocus={event => {
              event.preventDefault();
              trigger.current?.focus({ preventScroll: true });
            }}>
            <Dialog.Title className="sr-only">{title}</Dialog.Title>
            <div>
              {breakdown}
              <div className="week-macro-actions">
                <Dialog.Close asChild>
                  <Button variant="secondary">{pt ? "Fechar" : "Close"}</Button>
                </Dialog.Close>
                <Button onClick={() => { show(null); openDay(); }}>
                  {pt ? "Abrir dia" : "Open day"}
                </Button>
              </div>
            </div>
          </Modal>
        </Dialog.Root>
      ) : breakdown)}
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
  removeEmpty,
  activate,
  targets,
  today,
  showVideo,
  actions,
  fillButton,
  macroActions,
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
  removeEmpty: (day: number, slot: number) => void;
  activate: (day: number) => void;
  fillButton: ReactNode;
  macroActions: ReactNode;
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
  // A custom order can differ by day. Never label a snack as lunch.
  const rows = Array.from(
    { length: Math.max(...plans.map((p) => p.length)) },
    (_, i) => i,
  );
  const labelFor = (r: number) => {
    const slots = new Set(plans.flatMap((p) => (p[r] ? [p[r].i] : [])));
    return slots.size === 1 ? t(labels[[...slots][0]]) : "#" + (r + 1);
  };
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
  const [col, which] = (pin?.[0] === d ? pin : null) ??
    hover ?? [d, plans[d].find((m) => m.id >= 0)?.i ?? plans[d][0].i];
  const [eatenOnly, setEatenOnly] = useTabState("weekEaten", false);
  const current = plans[col].find((m) => m.i === which) ?? plans[col][0];
  const active = recipes[current.id];
  const beside = inline && !!recipeVideoId(current.id, pt);
  const media = active && showVideo && (
    <RecipeVideo id={current.id} pt={pt} title={t(active.title)} />
  );
  const amount = (n: number) =>
    Math.round(n).toLocaleString(pt ? "pt-BR" : "en-US");
  const table = useRef<HTMLTableElement>(null);
  const todayColumn = plans.findIndex((_, n) => dateKey(date(n)) === today);
  useLayoutEffect(() => {
    const grid = table.current;
    const header = grid?.querySelector<HTMLElement>('thead button[aria-current="date"]');
    // The footer also includes table spacing and the mobile bottom gutter.
    const chart = grid?.tFoot?.querySelector<HTMLElement>("[data-today] .week-pie");
    if (!grid || !header || !chart) return;
    const measure = () => {
      const height = chart.getBoundingClientRect().bottom - header.getBoundingClientRect().top;
      header.style.setProperty("--today-height", height + "px");
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(grid);
    observer.observe(header);
    observer.observe(chart);
    return () => {
      observer.disconnect();
      header.style.removeProperty("--today-height");
    };
  }, [todayColumn, inline]);

  const legend = useRef<HTMLDivElement>(null);
  const [visible, setVisible] = useState(highlightLabels.length);
  const extra = highlightLabels.length - visible;
  const hasSelection = highlight.length > 0;
  useLayoutEffect(() => {
    const row = legend.current;
    if (!inline || !row) return;
    const buttons = Array.from(row.querySelectorAll<HTMLButtonElement>(":scope > button"));
    const clear = buttons.pop()!;
    const more = buttons.pop()!;
    const measure = () => {
      const gap = parseFloat(getComputedStyle(row).columnGap);
      const room = row.clientWidth - (clear.disabled ? 0 : clear.offsetWidth + gap);
      const widths = buttons.map(button => button.getBoundingClientRect().width);
      let used = widths.reduce((sum, w) => sum + w + gap, 0);
      if (used - gap > room) {
        while (widths.length && used + more.offsetWidth > room) {
          used -= widths.pop()! + gap;
        }
      }
      setVisible(widths.length);
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(row);
    buttons.forEach(button => observer.observe(button));
    observer.observe(more);
    observer.observe(clear);
    return () => observer.disconnect();
  }, [inline, pt, hasSelection]);
  const renderTag = (i: number, menu = false) => {
    const pair = highlightLabels[i];
    return (
      <Pill
        key={i}
        data-overflow={inline && !menu && i >= visible || undefined}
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
    );
  };
  return (
    <section className="matrix">
      <div className="spread matrix-filter">
        {!inline && (
          <button
            className="legend-trigger"
            popoverTarget="week-legend"
            aria-label={pt ? "Destaques" : "Highlights"}
          >
            <SlidersHorizontal size={19} />
            <span>{pt ? "Destaques" : "Highlights"}</span>
            {highlight.length > 0 && <b>{highlight.length}</b>}
          </button>
        )}
        <div
          ref={legend}
          id={inline ? "weekly-highlights" : "week-legend"}
          popover={inline ? undefined : "auto"}
          className="keyline"
          aria-label={pt ? "Legenda" : "Legend"}
          role="group"
        >
          {!inline && (
            <strong>{pt ? "Destacar pratos" : "Highlight meals"}</strong>
          )}
          {highlightLabels.map((_, i) => renderTag(i))}
          {inline && (
            <Pill
              className="more-highlights"
              data-overflow={!extra || undefined}
              popoverTarget="week-legend"
              aria-controls="week-legend"
            >
              +{extra || highlightLabels.length} {pt ? "mais" : "More"}
            </Pill>
          )}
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
        {inline && extra > 0 && (
          <div id="week-legend" popover="auto" className="keyline">
            <strong>{pt ? "Destaques" : "Highlights"}</strong>
            {highlightLabels.map((_, i) => i >= visible && renderTag(i, true))}
            <button data-primary popoverTarget="week-legend" popoverTargetAction="hide">
              {pt ? "Pronto" : "Done"}
            </button>
          </div>
        )}
        <div className="week-tools" data-ui="equal-actions">
          {fillButton}
        </div>
      </div>
      <table ref={table} aria-label={pt ? "Cardápio semanal" : "Weekly menu"}>
        <thead>
          <tr>
            <th>{pt ? "Refeição" : "Meal"}</th>
            {dates.map((a, n) => (
              <th scope="col" key={a}>
                <button
                  aria-current={n === todayColumn ? "date" : undefined}
                  aria-pressed={d === n}
                  onClick={() => select(n)}
                >
                  {a} <b>{date(n).getDate()}</b>
                  {n === todayColumn && <TodayBadge pt={pt} />}
                </button>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r}>
              <th scope="row">{labelFor(r)}</th>
              {plans.map((meals, n) => {
                const m = meals[r];
                if (!m) return <td key={n} className="no-slot"><span>—</span></td>;
                if (m.id < 0)
                  return (
                    <td key={n} className="open-slot">
                      <button
                        className="tile vacant"
                        aria-label={[
                          dates[n],
                          t(labels[m.i]),
                          m.time ?? "",
                          pt ? "Adicionar" : "Add",
                        ].join(" ")}
                        onFocus={() => {
                          pinMeal(null);
                          inspect([n, m.i]);
                        }}
                        onMouseEnter={() => inspect([n, m.i])}
                        onClick={() => open(n, m.i, -1)}
                      >
                        <Plus size={16} strokeWidth={1.6} aria-hidden />
                        {m.time && <time>{m.time}</time>}
                      </button>
                      {meals.length > 1 && (
                        <ActionButton
                          className="remove-slot"
                          aria-label={[pt ? "Remover horário vazio" : "Remove empty slot", dates[n], t(labels[m.i])].join(" · ")}
                          data-hint={pt ? "Remover horário vazio" : "Remove empty slot"}
                          onClick={() => {
                            pinMeal(null);
                            inspect(null);
                            removeEmpty(n, m.i);
                          }}
                        >
                          <X size={14} aria-hidden />
                        </ActionButton>
                      )}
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
                      onMouseEnter={() => inspect([n, m.i])}
                      onFocus={() => {
                        pinMeal(null);
                        inspect([n, m.i]);
                      }}
                      aria-pressed={col === n && which === m.i}
                      onClick={() => {
                        activate(n);
                        pinMeal([n, m.i]);
                      }}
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
              </div>
            </th>
            {plans.map((list, n) => (
              <td key={n} data-today={n === todayColumn || undefined}>
                <DayNutrition
                  openDay={() => select(n)}
                  compact={!inline}
                  eaten={inline && eatenOnly}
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
      <div className="week-toolbar-bottom">
        {macroActions && <div className="week-actions">{macroActions}</div>}
        {inline && (
          <div className="week-modes">
            <span>
              {targets
                ? pt
                  ? "Tom claro · falta para a meta"
                  : "Lighter shade · remaining to target"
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
      </div>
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
                      <IngredientPortion
                        label={t(name)}
                        food={name}
                        grams={g}
                        pt={pt}
                      />
                      <span className="ingredient-kcal" data-nutrient="0">
                        {amount(nutrients({ [name]: g })[0])} kcal
                      </span>
                    </div>
                  ))}
                </div>
                <div className="week-steps">
                  <h3>{t("Preparo")}</h3>
                  <Directions
                    id={current.id}
                    pt={pt}
                    amounts={current.ingredients}
                  />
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
  customise,
  manual,
  preview,
  editDiet,
  pt,
  x,
  favs,
  slot,
  extra,
  favorite,
  apply,
}: Common & {
  customise: (id: number) => void;
  manual: ReactNode;
  preview: (id: number) => number[] | undefined;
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
  const pool = selectable(x.diet, x.avoid)
    .filter(
      (id) =>
        !group.length || catalog[id].groups.some((g) => group.includes(g)),
    )
    .filter((id) => !only || favs.includes(id));
  const [query, search] = useState("");
  const matches = recipeQuery(query);
  const available = tagOrder.flatMap((i) =>
    matching(x.diet, -1, [i], x.avoid).length ? [i] : [],
  );
  const applied = selected.length === available.length ? [] : selected;
  const results = proteinFirst(
    pool.filter((id) => matches(id) && matchesTags(id, applied, any)),
    x.likes,
    0,
    x.preferredFoods,
  );
  if (group.length === 1 && group[0] === 1)
    results.sort(
      (a, b) => Number(!!recipes[b].simple) - Number(!!recipes[a].simple),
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
          <Select
            multiple
            label={pt ? "Tipo de refeição" : "Meal type"}
            all={pt ? "Todas" : "All meals"}
            pt={pt}
            options={groups.map((g) => g[lang])}
            value={group}
            onChange={filter}
          />
          <Select
            multiple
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
      {manual && <div className="manual-entry">{manual}</div>}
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
          const total = preview(id) ?? nutrients(a.ingredients);
          return (
            <article key={id}>
              <button className="meal-option" onClick={() => apply(id)}>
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
                    <strong data-nutrient="0">
                      {Math.round(total[0]).toLocaleString(
                        pt ? "pt-BR" : "en-US",
                      )}{" "}
                      kcal
                    </strong>
                  </small>
                </span>
                <MacroBadges total={total} pt={pt} />
              </button>
              <div className="option-actions">
                {favorite(id)}
                <ActionButton aria-label={(pt ? "Personalizar refeição" : "Customise meal") + " · " + t(a.title)}
                  data-hint={pt ? "Personalizar refeição" : "Customise meal"} onClick={() => customise(id)}>
                  <Pencil size={17} />
                </ActionButton>
              </div>
            </article>
          );
        })}
      </div>
    </>
  );
}
