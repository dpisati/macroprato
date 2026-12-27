import { useState, type ReactNode } from "react";
import {
  Apple,
  Utensils,
  Fish,
  Beef,
  Drumstick,
  Leaf,
  Egg,
  Heart,
  Repeat2,
  ArrowRightLeft,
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
import { labels, day, sum, type Profile } from "./plan";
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
  switcher,
  pt,
  x,
  favs,
  swaps,
  d,
  dates,
  date,
  open,
  select,
  repeat,
}: Common & {
  switcher: ReactNode;
  swaps: Record<string, number>;
  d: number;
  dates: string[];
  date: (d: number) => Date;
  open: (d: number, i: number, id: number) => void;
  select: (d: number) => void;
  repeat: () => void;
}) {
  const t = translator(pt),
    lang = +pt;
  const plans = dates.map((_, n) => day(x, n, swaps));
  const [hover, inspect] = useState<[number, number] | null>(null);
  const [col, row] = hover ?? [d, 0];
  const current = plans[col][row] ?? plans[col][0];
  const active = recipes[current.id];
  const amount = (n: number) =>
    Math.round(n).toLocaleString(pt ? "pt-BR" : "en-US");
  return (
    <section className="matrix">
      <div className="spread toolbar">
        {switcher}
        <h2>
          {date(0).toLocaleDateString(pt ? "pt-BR" : "en-US", {
            day: "numeric",
            month: "short",
          })}{" "}
          –{" "}
          {date(6).toLocaleDateString(pt ? "pt-BR" : "en-US", {
            day: "numeric",
            month: "short",
          })}
        </h2>
        <button className="toggle" onClick={repeat} aria-pressed={x.repeat}>
          <Repeat2 size={16} />
          {t("Repetir dia")}
          <span />
        </button>
      </div>
      <div
        className="keyline"
        aria-label={pt ? "Legenda" : "Legend"}
        role="group"
      >
        {kinds.map((pair, i) => (
          <span key={i}>
            <SymbolMark kind={i} pt={pt} />
            {pair[lang]}
          </span>
        ))}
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
          {plans[0].map((first, r) => (
            <tr key={first.i}>
              <th scope="row">{t(labels[first.i])}</th>
              {plans.map((meals, n) => {
                const m = meals[r],
                  a = recipes[m.id],
                  title = t(a.title),
                  fav = favs.includes(m.id);
                return (
                  <td key={n}>
                    <button
                      className={"tile k" + catalog[m.id].primary}
                      aria-label={[
                        dates[n],
                        t(labels[m.i]),
                        title,
                        kinds[catalog[m.id].primary][lang],
                        amount(m.total[0]) + " kcal",
                        fav ? "♥" : "",
                      ].join(" ")}
                      onMouseEnter={() => inspect([n, r])}
                      onFocus={() => inspect([n, r])}
                      onClick={() => open(n, m.i, m.id)}
                    >
                      <SymbolMark kind={catalog[m.id].primary} pt={pt} />
                      <span>{title}</span>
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
        <tfoot>
          <tr>
            <th scope="row">kcal</th>
            {plans.map((list, n) => (
              <td key={n}>{amount(sum(list)[0])}</td>
            ))}
          </tr>
        </tfoot>
      </table>
      <div className="peek" aria-live="polite">
        <Plate id={current.id} />
        <div>
          <small>
            {dates[col]} · {t(labels[current.i])} · {active.min} min
          </small>
          <b>{t(active.title)}</b>
          <small>
            {current.total
              .map(
                (v, i) => amount(v) + [" kcal", "g P", "g C", "g " + t("G")][i],
              )
              .join(" · ")}
          </small>
        </div>
        <button
          className="icon"
          aria-label={pt ? "Abrir prato" : "Open dish"}
          onClick={() => open(col, current.i, current.id)}
        >
          <ArrowRightLeft size={17} />
        </button>
      </div>
      <p>
        {pt
          ? "Toque no prato para ver a receita, trocar ou favoritar."
          : "Tap a dish for details, swaps and favorites."}
      </p>
    </section>
  );
}
export function Swap({
  pt,
  x,
  favs,
  slot,
  favorite,
  apply,
  weekday,
}: Common & {
  slot: number;
  favorite: (id: number) => ReactNode;
  apply: (id: number, all: boolean) => void;
  weekday: string;
}) {
  const [group, filter] = useState(groupFor(slot)),
    [selected, change] = useState<number[]>([]),
    [only, star] = useState(false),
    [all, scope] = useState(x.repeat);
  const lang = +pt,
    t = translator(pt);
  const pool = matching(x.diet, group).filter(
    (id) => !only || favs.includes(id),
  );
  const results = pool.filter((id) =>
    selected.every((f) => catalog[id].tags.includes(f)),
  );
  return (
    <>
      <div className="filterbox">
        <div className="spread">
          <b>
            {diets[x.diet][lang]} · {results.length}
          </b>
          <button
            className="link"
            onClick={() => {
              filter(-1);
              change([]);
              star(false);
            }}
          >
            {pt ? "Limpar" : "Reset"}
          </button>
        </div>
        {x.repeat && (
          <div className="units">
            <button aria-pressed={!all} onClick={() => scope(false)}>
              {pt ? "Só " : "Only "}
              {weekday}
            </button>
            <button aria-pressed={all} onClick={() => scope(true)}>
              {pt ? "Semana inteira" : "All week"}
            </button>
          </div>
        )}
        <div
          className="chips"
          role="group"
          aria-label={pt ? "Tipo de refeição" : "Meal type"}
        >
          {[...groups, ["All", "Todas"]].map((g, i) => {
            const num = i === 4 ? -1 : i;
            return (
              <button
                key={i}
                aria-pressed={group === num}
                onClick={() => {
                  filter(num);
                  change([]);
                }}
              >
                {g[lang]}
              </button>
            );
          })}
        </div>
        <div
          className="chips elements"
          role="group"
          aria-label={pt ? "Ingredientes e pratos" : "Ingredients and dishes"}
        >
          <button
            aria-pressed={only}
            onClick={() => {
              star(!only);
              change([]);
            }}
          >
            <Heart size={13} />
            {t("Favoritos")}
          </button>
          {tags.map((tag, i) =>
            selected.includes(i) ||
            results.some((id) => catalog[id].tags.includes(i)) ? (
              <button
                key={i}
                aria-pressed={selected.includes(i)}
                onClick={() =>
                  change(
                    selected.includes(i)
                      ? selected.filter((a) => a !== i)
                      : [...selected, i],
                  )
                }
              >
                {tag[lang]}
              </button>
            ) : null,
          )}
        </div>
      </div>
      {!results.length && (
        <p>
          {pt
            ? "Nenhum favorito compatível. Limpe os filtros."
            : "No matching favorites. Reset filters to see more."}
        </p>
      )}
      <div className="library">
        {results.map((id) => {
          const a = recipes[id];
          return (
            <article key={id}>
              <button onClick={() => apply(id, all)}>
                <SymbolMark pt={pt} kind={catalog[id].primary} />
                <span>
                  <b>{t(a.title)}</b>
                  <small>
                    {a.min} min · {Math.round(nutrients(a.ingredients)[1])}
                    {t(" g de proteína")}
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
