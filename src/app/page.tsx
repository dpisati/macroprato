"use client";
import { Week, Swap, SymbolMark } from "../week";
import { catalog, compatible, diets } from "../catalog";
import { translator } from "../i18n";
import { useEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  ArrowRightLeft,
  CalendarDays,
  Heart,
  Flame,
  BookOpen,
  X,
  Repeat2,
  Info,
  LayoutDashboard,
  Shuffle,
} from "lucide-react";
import { Button } from "../button";
import { recipes, nutrients } from "../food";
import { Plate } from "../Plate";
import { day, calculate, demo, sum, labels, type Profile } from "../plan";
import { ProfileForm, Science } from "../settings";
const key = "plateplan.v1";
type Data = {
  draft?: { fields: Profile; raw: Record<string, string> };
  imperial?: boolean;
  pt?: boolean;
  sampleRepeat?: boolean;
  profile: Profile | null;
  favs: number[];
  swaps: Record<string, number>;
};
const empty: Data = { profile: null, favs: [], swaps: {} };
export default function Page() {
  const [data, render] = useState(empty),
    [fail, warn] = useState(false),
    [offline, cache] = useState(false);
  const pt = data.pt ?? false,
    t = translator(pt),
    locale = pt ? "pt-BR" : "en-US";
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = pt
      ? "PlatePlan • Planejamento alimentar"
      : "PlatePlan • Meal planner";
  }, [locale, pt]);
  const round = (n: number) => Math.round(n).toLocaleString(locale);
  const macros = [
    t("Energia"),
    t("Proteínas"),
    t("Carboidratos"),
    t("Gorduras"),
  ];
  const nav = [t("Meu plano"), t("Receitas"), t("Favoritos")];
  const dates = [
    t("Seg"),
    t("Ter"),
    t("Qua"),
    t("Qui"),
    t("Sex"),
    t("Sáb"),
    t("Dom"),
  ];
  const [weekly, view] = useState(false);
  const [tab, go] = useState(0),
    [d, choose] = useState(0),
    [monday, start] = useState(new Date(2026, 0, 5)),
    [modal, show] = useState(""),
    [item, select] = useState(0),
    [slot, swap] = useState(-1);
  useEffect(() => {
    const date = new Date(),
      idx = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - idx);
    start(date);
    choose(idx);
    try {
      const raw = localStorage.getItem(key);
      if (raw) render({ ...empty, ...JSON.parse(raw) });
    } catch {
      warn(true);
    }

    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js")
        .then(() => navigator.serviceWorker.ready)
        .then(() => cache(true))
        .catch(() => cache(false));
  }, []);
  // Synchronous writes also cover closing the tab before the next effect.
  function set(next: Data, confirm = false) {
    try {
      localStorage.setItem(key, JSON.stringify(next));
      warn(false);
    } catch {
      warn(true);
      if (confirm) return false;
    }
    render(next);
    return true;
  }
  const { profile, favs, swaps } = data,
    x = profile
      ? { ...demo, ...profile }
      : { ...demo, repeat: data.sampleRepeat ?? false };
  const { target, tdee, error: blocked } = calculate(x);
  const meals = blocked ? [] : day(x, d, swaps),
    totals = sum(meals);
  const date = (offset: number) =>
    new Date(
      monday.getFullYear(),
      monday.getMonth(),
      monday.getDate() + offset,
    );
  const short = (n: number) =>
    date(n)
      .toLocaleDateString(locale, { day: "numeric", month: "short" })
      .replace(" de ", " ")
      .replace(".", "");
  const favorite = (id: number) => (
    <button
      className="icon"
      aria-label={t("Favoritar ") + t(recipes[id].title)}
      aria-pressed={favs.includes(id)}
      onClick={() =>
        set({
          ...data,
          favs: favs.includes(id)
            ? favs.filter((a) => a !== id)
            : [...favs, id],
        })
      }
    >
      <Heart size={19} fill={favs.includes(id) ? "#ed795f" : "none"} />
    </button>
  );
  const meal = meals.find((m) => m.i === slot);
  const r = recipes[item],
    ingredients = meal?.ingredients ?? r.ingredients;
  const detail = (id: number, i = -1) => {
    swap(i);
    select(id);
    show("recipe");
  };
  const library = () => (
    <div className="library">
      {recipes.map((a, id) =>
        !compatible(id, x.diet) || (tab === 2 && !favs.includes(id)) ? null : (
          <article key={id}>
            <button onClick={() => detail(id)}>
              <Plate id={id} />
              <span>
                <b>{t(a.title)}</b>
                <small>
                  {a.min} min · {round(nutrients(a.ingredients)[1])}
                  {t(" g de proteína")}
                </small>
              </span>
            </button>
            {favorite(id)}
          </article>
        ),
      )}
    </div>
  );
  function apply(id: number, all: boolean) {
    if (!meal || !compatible(id, x.diet)) return;
    if (x.repeat && !all) {
      // Expand the repeated menu before changing one cell. Other days keep their portions.
      const expanded: Record<string, number> = {};
      for (let n = 0; n < 7; n++)
        for (const m of meals) expanded[n + "-" + m.i] = m.id;
      expanded[d + "-" + meal.i] = id;
      set({
        ...data,
        swaps: expanded,
        profile: profile ? { ...x, repeat: false } : null,
        sampleRepeat: false,
      });
    } else set({ ...data, swaps: { ...swaps, [meal.key]: id } });
    show("");
  }
  const repeat = () =>
    set({
      ...data,
      profile: profile ? { ...x, repeat: !x.repeat } : null,
      sampleRepeat: !x.repeat,
      swaps: x.repeat
        ? {}
        : Object.fromEntries(meals.map((m) => ["0-" + m.i, m.id])),
    });
  const switcher = (
    <div
      className="view-switch"
      role="group"
      aria-label={pt ? "Visualização" : "View"}
    >
      <button aria-pressed={!weekly} onClick={() => view(false)}>
        {pt ? "Dia" : "Day"}
      </button>
      <button aria-pressed={weekly} onClick={() => view(true)}>
        {pt ? "Semana" : "Week"}
      </button>
    </div>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <button className="logo" onClick={() => go(0)}>
            <img src="/icon.svg" width="40" alt="" />
            PlatePlan
          </button>
          <nav>
            {[LayoutDashboard, BookOpen, Heart].map((Icon, i) => (
              <button
                key={i}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => go(i)}
              >
                <Icon size={18} />
                {nav[i]}
              </button>
            ))}
          </nav>
          <div className="tools">
            <div
              className="lang"
              role="group"
              aria-label={pt ? "Idioma" : "Language"}
            >
              {["EN", "PT"].map((lang, i) => (
                <button
                  key={lang}
                  lang={i ? "pt-BR" : "en"}
                  aria-pressed={pt === !!i}
                  onClick={() => set({ ...data, pt: !!i })}
                >
                  {lang}
                </button>
              ))}
            </div>
            <Button onClick={() => show("profile")}>
              {profile
                ? pt
                  ? "Editar perfil"
                  : "Edit profile"
                : pt
                  ? "Criar meu perfil"
                  : "Set up my profile"}
            </Button>
          </div>
        </div>
      </header>
      <main className="wrap">
        {fail && (
          <p role="alert">
            {t("Armazenamento indisponível. As alterações podem ser perdidas.")}
          </p>
        )}
        {tab === 0 && blocked ? (
          <section className="empty limited">
            <h2>
              {t("IMC")}{" "}
              {(x.weight / (x.height / 100) ** 2).toLocaleString(locale, {
                minimumFractionDigits: 1,
                maximumFractionDigits: 1,
              })}
            </h2>
            <p>
              {blocked.startsWith("Revise") || blocked.startsWith("Meta")
                ? t(blocked)
                : pt
                  ? "Perfil salvo. Metas automáticas indisponíveis para este perfil."
                  : "Profile saved. Automatic targets are unavailable for this profile."}
            </p>
            <Button onClick={() => go(1)}>{t("Explorar receitas")}</Button>
          </section>
        ) : tab === 0 && weekly ? (
          <Week
            switcher={switcher}
            pt={pt}
            x={x}
            d={d}
            swaps={swaps}
            favs={favs}
            dates={dates}
            date={date}
            repeat={repeat}
            select={(n) => {
              choose(n);
              view(false);
            }}
            open={(n, i, id) => {
              choose(n);
              detail(id, i);
            }}
          />
        ) : tab === 0 ? (
          <div className="columns">
            <aside>
              <section className="summary">
                <div className="spread">
                  <h2>{t("Resumo diário")}</h2>
                  <button
                    aria-label={t("Entenda os cálculos")}
                    onClick={() => show("info")}
                  >
                    <Info size={19} />
                  </button>
                </div>
                <div
                  className="ring"
                  style={{
                    background:
                      "conic-gradient(#d9fa8d " +
                      Math.min(100, (totals[0] / target[0]) * 100) +
                      "%,#ffffff26 0)",
                  }}
                >
                  <div>
                    <Flame size={24} />
                    <strong>{round(totals[0])}</strong>
                    <small>
                      {t("de ")}
                      {round(target[0])} kcal
                    </small>
                  </div>
                </div>
                <p className="status">
                  {Math.abs(Math.round(totals[0]) - Math.round(target[0]))}
                  {t(" kcal de diferença")}
                </p>
                {macros.slice(1).map((a, i) => (
                  <div className={"macro color" + i} key={a}>
                    <div className="spread">
                      <span>{a}</span>
                      <span>
                        <b>{round(totals[i + 1])}</b> / {round(target[i + 1])} g
                      </span>
                    </div>
                    <div className="track">
                      <div
                        style={{
                          width:
                            Math.min(
                              100,
                              (totals[i + 1] / target[i + 1]) * 100,
                            ) + "%",
                        }}
                      />
                    </div>
                  </div>
                ))}
                <div className="spread burn">
                  <span>{t("Gasto estimado")}</span>
                  <b>
                    {round(tdee)}
                    {t(" kcal/dia")}
                  </b>
                </div>
              </section>
              <div className="notice">
                <span>
                  <b>
                    {profile
                      ? [t("Perder peso"), t("Manter peso"), t("Ganhar peso")][
                          x.goal + 1
                        ]
                      : t("Perfil de exemplo")}
                  </b>
                  <small>
                    {profile
                      ? x.count +
                        (pt ? " refeições por dia" : " meals per day") +
                        " · " +
                        diets[x.diet][+pt]
                      : t("Personalize suas metas para começar.")}
                  </small>
                </span>
              </div>
            </aside>
            <section className="plan">
              <div className="spread toolbar">
                {switcher}
                <h2>
                  <CalendarDays size={21} />
                  {short(0)}
                  {t(" a ")}
                  {short(6)}
                </h2>
                <button
                  className="toggle"
                  onClick={repeat}
                  aria-pressed={x.repeat}
                >
                  {x.repeat ? <Repeat2 size={16} /> : <Shuffle size={16} />}
                  {t("Repetir dia")}
                  <span />
                </button>
              </div>
              <div className="days">
                {dates.map((a, i) => (
                  <button
                    key={a}
                    aria-pressed={d === i}
                    onClick={() => choose(i)}
                  >
                    {a}
                    <b>{date(i).getDate()}</b>
                  </button>
                ))}
              </div>
              <div className="spread">
                <h2>{t("Refeições do dia")}</h2>
              </div>
              {meals.map((m) => (
                <article key={m.i}>
                  <button className="meal" onClick={() => detail(m.id, m.i)}>
                    <Plate id={m.id} />
                    <span>
                      <small>
                        {t(labels[m.i])} · {m.percent}%
                      </small>
                      <b className="dish-title">
                        <SymbolMark pt={pt} kind={catalog[m.id].primary} />
                        {t(recipes[m.id].title)}
                      </b>
                      <small className="mini">
                        {["P", "C", t("G")].map((a, i) => (
                          <span key={a} className={"color" + i}>
                            {round(m.total[i + 1])}g {a}
                          </span>
                        ))}
                      </small>
                    </span>
                    <strong>
                      {round(m.total[0])} <em>kcal</em>
                    </strong>
                  </button>
                  {favorite(m.id)}
                  <button
                    className="icon"
                    aria-label={t("Trocar ") + t(labels[m.i])}
                    onClick={() => {
                      swap(m.i);
                      show("swap");
                    }}
                  >
                    <ArrowRightLeft size={18} />
                  </button>
                </article>
              ))}
            </section>
          </div>
        ) : (
          <>
            {tab === 2 && favs.some((id) => !compatible(id, x.diet)) && (
              <p className="hidden-note">
                {pt
                  ? "Favoritos fora da sua alimentação estão ocultos."
                  : "Favorites outside your diet are hidden."}
              </p>
            )}
            {tab === 2 && !favs.some((id) => compatible(id, x.diet)) ? (
              <section className="empty">
                <Heart />
                <h2>{t("Salve seus pratos preferidos")}</h2>
                <p>
                  {t("Toque no coração de uma receita para encontrá-la aqui.")}
                </p>
                <Button onClick={() => go(1)}>{t("Explorar receitas")}</Button>
              </section>
            ) : (
              library()
            )}
          </>
        )}
        <footer>
          <button onClick={() => show("info")}>
            {t("Como calculamos · Fontes científicas")}
          </button>
          <span>
            {offline ? t("Disponível offline") : t("Dados neste navegador")}
            {t(" · Sem login")}
          </span>
        </footer>
      </main>
      <Dialog.Root open={!!modal} onOpenChange={(v) => !v && show("")}>
        <Dialog.Portal>
          <Dialog.Overlay className="overlay" />
          <Dialog.Content
            className={modal === "profile" ? "dialog profile-dialog" : "dialog"}
            aria-describedby={undefined}
          >
            <div className="spread">
              <Dialog.Title>
                {
                  (
                    {
                      recipe: t(r.title),
                      swap: t("Trocar refeição"),
                      profile: t("Meu perfil"),
                      info: t("Método e fontes"),
                      week: t("Minha semana"),
                    } as Record<string, string>
                  )[modal]
                }
              </Dialog.Title>
              <Dialog.Close aria-label={t("Fechar")}>
                <X />
              </Dialog.Close>
            </div>
            {modal === "profile" && (
              <ProfileForm
                pt={pt}
                fields={data.draft?.fields ?? { ...x, risk: profile ? x.risk : -1 }}
                raw={data.draft?.raw ?? {}}
                imperial={!!data.imperial}
                failure={fail}
                dirty={!!data.draft}
                change={(fields, raw, imperial) =>
                  set({ ...data, imperial, draft: { fields, raw } })
                }
                save={(profile) => {
                  if (
                    !set(
                      {
                        ...data,
                        draft: undefined,
                        profile: { ...demo, ...profile, repeat: x.repeat },
                        swaps:
                          profile.count === x.count
                            ? Object.fromEntries(
                                Object.entries(swaps).filter(([, id]) =>
                                  compatible(id, profile.diet),
                                ),
                              )
                            : {},
                      },
                      true,
                    )
                  )
                    return;
                  show("");
                  go(0);
                }}
              />
            )}
            {modal === "info" && <Science pt={pt} />}
            {modal === "swap" && (
              <Swap
                x={x}
                pt={pt}
                favs={favs}
                slot={slot}
                favorite={favorite}
                apply={apply}
                weekday={dates[d]}
              />
            )}
            {modal === "recipe" && (
              <>
                <div className="intro">
                  <Plate id={item} />
                  <span>
                    <b>{meal ? t("1 porção ajustada") : t("1 porção base")}</b>
                    <small>
                      {r.min}
                      {t(" min de preparo")}
                    </small>
                  </span>
                  {favorite(item)}
                </div>
                {meal && (
                  <button className="swap-link" onClick={() => show("swap")}>
                    <ArrowRightLeft size={16} />
                    {t("Trocar refeição")} · {dates[d]} {date(d).getDate()}
                  </button>
                )}
                <div className="facts">
                  {nutrients(ingredients).map((v, k) => (
                    <span key={k}>
                      {macros[k]}
                      <b>
                        {round(v)} {k ? "g" : "kcal"}
                      </b>
                    </span>
                  ))}
                </div>
                {meal && (
                  <p>
                    {t("Meta desta refeição · ")}
                    {meal.aim
                      .map(
                        (v, k) =>
                          round(v) + [" kcal", " g P", " g C", t(" g G")][k],
                      )
                      .join(" · ")}
                  </p>
                )}
                <h3>{t("Ingredientes")}</h3>
                {Object.entries(ingredients).map(([a, g]) => (
                  <div className="spread row" key={a}>
                    {t(a)}
                    <b>{g} g</b>
                  </div>
                ))}
                <h3>{t("Preparo")}</h3>
                <p>{t(r.steps)}</p>
                <p>
                  {catalog[item].level === 2
                    ? pt
                      ? "Use ingredientes veganos e confira os rótulos."
                      : "Use vegan ingredients and check labels."
                    : t(
                        "Pesos conforme indicado. Para frações de ovo, bata antes de pesar e cozinhe completamente. Confira os alergênicos nos rótulos.",
                      )}
                </p>
                <a
                  target="_blank"
                  rel="noreferrer"
                  href={"https://www.receiteria.com.br/receita/" + r.slug + "/"}
                >
                  {t("Inspiração no Receiteria ↗")}
                </a>
                <p>
                  {t(
                    "Versão adaptada. Tempos com ingredientes pré-cozidos quando indicado. Macros estimados.",
                  )}
                </p>
              </>
            )}
          </Dialog.Content>
        </Dialog.Portal>
      </Dialog.Root>
    </>
  );
}
