import { weekCounts, calculate } from "./plan";
import { Languages, Ruler, HeartPulse } from "lucide-react";
import {
  Accordion,
  AccordionTrigger,
  AccordionContent,
  AccordionItem,
} from "./accordion";
import { Units, useFormViewport } from "./settings";
import { Button } from "./button";
import { useState, type ReactNode } from "react";
import type { Profile } from "./plan";
import { Camera, Upload, ChevronRight, Search, UserRound } from "lucide-react";
import { translator } from "./i18n";
import { recipes, nutrients } from "./food";
import { matching, catalog, tags, groups } from "./catalog";
import { Plate } from "./Plate";
export type Person = {
  photo?: string;
  first?: string;
  last?: string;
  avatar?: number;
};
const avatars = ["", "🥑", "🥕", "🍓", "🍋", "🍉", "🥦", "🍒"];
export function Avatar({
  index = 0,
  photo,
}: {
  index?: number;
  photo?: string;
}) {
  return (
    <span className={"avatar a" + index} aria-hidden>
      {photo ? (
        <img src={photo} alt="" />
      ) : (
        avatars[index] || <UserRound size={16} />
      )}
    </span>
  );
}
export function Identity({
  pt,
  person: initial,
  profile,
  imperial,

  save,
  cancel,
  failure,
  nutrition,
}: {
  pt: boolean;
  person: Person;
  profile: Profile | null;
  imperial: boolean;

  save: (person: Person) => void;
  cancel: () => void;
  failure: boolean;
  nutrition: () => void;
}) {
  const t = translator(pt);
  const [person, change] = useState(initial);
  const form = useFormViewport();
  const [options, expand] = useState(false),
    [busy, loading] = useState(false),
    [invalid, invalidFile] = useState(false);
  const fmt = (n: number) =>
    n.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 1 });
  async function upload(file?: File) {
    if (!file) return;
    loading(true);
    invalidFile(false);
    try {
      if (
        !["image/jpeg", "image/png", "image/webp"].includes(file.type) ||
        file.size > 10 * 1024 * 1024
      )
        throw Error();
      const source = await createImageBitmap(file);
      try {
        const size = Math.min(source.width, source.height);
        const canvas = document.createElement("canvas");
        canvas.width = canvas.height = 256;
        const ctx = canvas.getContext("2d");
        if (!ctx || !size) throw Error();
        ctx.fillStyle = "#ebf4e1";
        ctx.fillRect(0, 0, 256, 256);
        ctx.drawImage(
          source,
          (source.width - size) / 2,
          (source.height - size) / 2,
          size,
          size,
          0,
          0,
          256,
          256,
        );
        const photo = canvas.toDataURL("image/jpeg", 0.87);
        change((old) => ({ ...old, photo }));
      } finally {
        source.close();
      }
    } catch {
      invalidFile(true);
    } finally {
      loading(false);
    }
  }

  return (
    <form
      ref={form}
      onSubmit={(event) => {
        event.preventDefault();
        save(person);
      }}
    >
      <div className="identity profile-body">
        <section className="bio">
          <button
            className="portrait"
            type="button"
            aria-expanded={options}
            aria-label={pt ? "Alterar avatar" : "Change avatar"}
            onClick={() => expand(!options)}
          >
            <Avatar photo={person.photo} index={person.avatar} />
            <Camera size={20} />
          </button>
          <div>
            <b>
              {[person.first, person.last].filter(Boolean).join(" ") ||
                (pt ? "Meu perfil" : "My Profile")}
            </b>
            {profile ? (
              <>
                <small>
                  {profile.age} {pt ? "anos" : "years"} ·{" "}
                  {fmt(profile.weight / (imperial ? 0.45359237 : 1))}{" "}
                  {imperial ? "lb" : "kg"} ·{" "}
                  {fmt(profile.height / (imperial ? 2.54 : 1))}{" "}
                  {imperial ? (pt ? "pol" : "in") : "cm"}
                </small>
                <span>
                  {t("IMC")}{" "}
                  {(
                    profile.weight /
                    (profile.height / 100) ** 2
                  ).toLocaleString(pt ? "pt-BR" : "en-US", {
                    minimumFractionDigits: 1,
                    maximumFractionDigits: 1,
                  })}
                </span>
              </>
            ) : (
              <small>
                {pt
                  ? "Complete o perfil nutricional para ver o resumo."
                  : "Complete your nutrition profile to see your summary."}
              </small>
            )}
          </div>
        </section>
        {options && (
          <div className="photo-options">
            <label className="upload">
              <Upload size={15} />
              {pt ? "Carregar foto" : "Upload photo"}
              <input
                type="file"
                aria-label={pt ? "Carregar foto" : "Upload photo"}
                accept="image/png,image/jpeg,image/webp"
                disabled={busy}
                onChange={(event) => {
                  upload(event.target.files?.[0]);
                  event.target.value = "";
                }}
              />
            </label>
            <small>
              {pt
                ? "JPG, PNG ou WebP até 10 MB. Só neste dispositivo."
                : "JPG, PNG or WebP up to 10 MB. On this device only."}
            </small>
            {invalid && (
              <p role="alert">
                {pt
                  ? "Imagem inválida. Selecione outro arquivo."
                  : "Invalid image. Choose another file."}
              </p>
            )}
            <div className="avatars" role="group" aria-label="Avatar">
              {avatars.map((_, i) => (
                <button
                  type="button"
                  key={i}
                  aria-label={"Avatar " + (i + 1)}
                  disabled={busy}
                  aria-pressed={!person.photo && (person.avatar ?? 0) === i}
                  onClick={() => {
                    invalidFile(false);
                    change({ ...person, avatar: i, photo: undefined });
                  }}
                >
                  <Avatar index={i} />
                </button>
              ))}
            </div>
          </div>
        )}
        <div className="pair">
          {(["first", "last"] as const).map((k, i) => (
            <label key={k}>
              {(pt ? ["Nome", "Sobrenome"] : ["First name", "Last name"])[i]}
              <input
                value={person[k] ?? ""}
                maxLength={60}
                autoComplete={i ? "family-name" : "given-name"}
                onFocus={(e) => e.currentTarget.select()}
                onClick={(e) => {
                  if (e.detail === 1) e.currentTarget.select();
                }}
                onChange={(e) => change({ ...person, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>

        <button type="button" className="nutrition-link" onClick={nutrition}>
          <span>
            {pt ? "Perfil nutricional" : "Nutrition profile"}
            <small>
              {pt
                ? "Peso, altura, idade, alimentação e metas"
                : "Weight, height, age, diet and goals"}
            </small>
          </span>
          <ChevronRight size={19} />
        </button>
      </div>
      <div className="profile-actions identity-actions">
        {failure && (
          <small role="alert">
            {pt
              ? "Sem espaço ou acesso ao armazenamento."
              : "Storage full or unavailable."}
          </small>
        )}
        <button type="button" className="cancel" onClick={cancel}>
          {pt ? "Cancelar" : "Cancel"}
        </button>
        <Button disabled={busy} type="submit">
          {pt ? "Salvar" : "Save"}
        </Button>
      </div>
    </form>
  );
}
const normalize = (value: string) =>
  value.normalize("NFD").replace(/\p{M}/gu, "").toLowerCase().trim();
export function Library({
  pt,
  diet,
  favorite,
  open,
  favs,
}: {
  pt: boolean;
  diet: number;
  favorite: (id: number) => ReactNode;
  open: (id: number) => void;
  favs?: number[];
}) {
  const t = translator(pt),
    lang = +pt;
  const [q, search] = useState(""),
    [min, minimum] = useState(""),
    [group, filter] = useState(-1),
    [chosen, pick] = useState<number[]>([]);
  const reset = () => {
    search("");
    minimum("");
    filter(-1);
    pick([]);
  };
  const pool = matching(diet, group).filter((id) => !favs || favs.includes(id));
  const results = pool.filter((id) => {
    const a = recipes[id];
    const content = normalize(
      [a.title, ...Object.keys(a.ingredients)]
        .flatMap((s) => [s, translator(false)(s)])
        .join(" "),
    );
    return (
      normalize(q)
        .split(/\s+/)
        .every((v) => content.includes(v)) &&
      nutrients(a.ingredients)[1] >= Number(min) &&
      chosen.every((i) => catalog[id].tags.includes(i))
    );
  });
  return (
    <>
      <section className="search-panel">
        <div className="search-inputs">
          <label>
            {pt ? "Nome ou ingrediente" : "Name or ingredient"}
            <span>
              <Search size={16} />
              <input
                type="search"
                value={q}
                onChange={(e) => search(e.target.value)}
                placeholder={pt ? "Ex. frango, aveia…" : "Try chicken, oats…"}
              />
            </span>
          </label>
          <label>
            {pt ? "Proteína mín. (g/porção)" : "Min protein (g/serving)"}
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="any"
              placeholder="0"
              value={min}
              onChange={(e) =>
                minimum(
                  e.target.value === ""
                    ? ""
                    : String(Math.max(0, Number(e.target.value))),
                )
              }
            />
          </label>
          <button className="link" onClick={reset}>
            {pt ? "Limpar filtros" : "Clear filters"}
          </button>
        </div>
        <div className="chips">
          {[["All", "Todas"], ...groups].map((pair, i) => (
            <button
              key={i}
              aria-pressed={group === i - 1}
              onClick={() => {
                filter(i - 1);
                pick([]);
              }}
            >
              {pair[lang]}
            </button>
          ))}
        </div>
        <div className="chips elements">
          {tags.map((pair, i) =>
            chosen.includes(i) ||
            results.some((id) => catalog[id].tags.includes(i)) ? (
              <button
                key={i}
                aria-pressed={chosen.includes(i)}
                onClick={() =>
                  pick(
                    chosen.includes(i)
                      ? chosen.filter((k) => k !== i)
                      : [...chosen, i],
                  )
                }
              >
                {pair[lang]}
              </button>
            ) : null,
          )}
        </div>
      </section>
      <p className="count" role="status">
        {results.length
          ? results.length + (pt ? " resultados" : " results")
          : pt
            ? "Nenhuma receita encontrada. Tente outros filtros."
            : "No recipes found. Try different filters."}
      </p>
      <div className="library">
        {results.map((id) => {
          const a = recipes[id];
          return (
            <article key={id}>
              <button onClick={() => open(id)}>
                <Plate id={id} />
                <span>
                  <b>{t(a.title)}</b>
                  <small>
                    {a.min} min ·{" "}
                    <strong data-nutrient="1">
                      {nutrients(a.ingredients)[1].toLocaleString(
                        pt ? "pt-BR" : "en-US",
                        { maximumFractionDigits: 1 },
                      )}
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

type Preferences = { risk: number; likes: number[] };
export function Options({
  weekly,
  profile,
  edit,
  editing,
  pt,
  diet,
  preferences,
  imperial,
  save,
  cancel,
  failure,
  children,
}: {
  pt: boolean;
  diet: number;
  weekly: number;
  profile: Profile | null;
  edit: () => void;
  editing: boolean;
  preferences: Preferences;
  imperial: boolean;
  save: (p: Preferences, i: boolean, language: boolean, weekly: number) => void;
  cancel: () => void;
  failure: boolean;
  children: ReactNode;
}) {
  const [prefs, update] = useState(preferences);
  const [language, setLanguage] = useState(pt);
  const [section, openSection] = useState(0);
  const names = pt
    ? ["Geral", "Alimentação", "Saúde", "Sobre"]
    : ["General", "Food", "Health", "About"];
  const [pendingUnits, choose] = useState<boolean>();
  const units = pendingUnits ?? imperial;
  const [pendingCount, setCount] = useState<number>();
  const total = pendingCount ?? weekly;
  const fmt = (v: number) =>
    v.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 1 });
  const nutrition = profile ? calculate(profile) : null;

  const form = useFormViewport();
  const t = translator(pt);
  if (editing) return null;
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        save(prefs, units, language, total);
      }}
    >
      <div
        className="settings-tabs"
        role="tablist"
        aria-label={pt ? "Configurações" : "Settings"}
      >
        {names.map((name, i) => (
          <button
            type="button"
            id={"tab-" + i}
            key={i}
            role="tab"
            aria-controls={"panel-" + i}
            aria-selected={section === i}
            tabIndex={i === section ? 0 : -1}
            onClick={() => openSection(i)}
            onKeyDown={(e) => {
              const next = (
                {
                  Home: 0,
                  End: 3,
                  ArrowRight: (i + 1) % 4,
                  ArrowLeft: (i + 3) % 4,
                } as Record<string, number>
              )[e.key];
              if (next === undefined) return;
              e.preventDefault();
              openSection(next);
              document.getElementById("tab-" + next)?.focus();
            }}
          >
            {name}
          </button>
        ))}
      </div>
      <div className="profile-body options-body" key={section}>
        <div
          role="tabpanel"
          id="panel-0"
          aria-labelledby="tab-0"
          hidden={section !== 0}
          tabIndex={0}
        >
          {" "}
          <label className="option-line">
            <span>
              <Languages size={19} />
              {pt ? "Idioma" : "Language"}
            </span>
            <select
              name="language"
              value={language ? "pt" : "en"}
              onChange={(e) => setLanguage(e.target.value === "pt")}
            >
              <option value="en">English</option>
              <option value="pt">Português</option>
            </select>
          </label>
          <div className="option-line">
            <span>
              <Ruler size={19} />
              {pt ? "Sistema de medidas" : "Measurement system"}
            </span>
            <Units pt={pt} imperial={units} choose={choose} />
          </div>
          <button
            type="button"
            className="nutrition-link settings-profile"
            onClick={edit}
          >
            <HeartPulse size={19} />
            <span>
              {pt ? "Perfil nutricional" : "Nutrition profile"}
              <small>
                {profile ? (
                  <>
                    {fmt(profile.weight / (units ? 0.45359237 : 1))}{" "}
                    {units ? "lb" : "kg"} ·{" "}
                    {fmt(profile.height / (units ? 2.54 : 1))}{" "}
                    {units ? (pt ? "pol" : "in") : "cm"} ·{" "}
                    {
                      [t("Perder peso"), t("Manter peso"), t("Ganhar peso")][
                        profile.goal + 1
                      ]
                    }
                    {nutrition && !nutrition.error
                      ? " · " + fmt(nutrition.target[0]) + t(" kcal/dia")
                      : ""}
                  </>
                ) : pt ? (
                  "Definir medidas e metas"
                ) : (
                  "Set measurements and goals"
                )}
              </small>
            </span>
            <ChevronRight size={18} />
          </button>
        </div>
        <div
          role="tabpanel"
          id="panel-1"
          aria-labelledby="tab-1"
          hidden={section !== 1}
          tabIndex={0}
        >
          {" "}
          <label className="meal-count">
            {pt ? "Refeições por semana" : "Meals per week"}
            <select
              name="weekly"
              value={total}
              onChange={(e) => setCount(Number(e.target.value))}
            >
              {Array.from({ length: 22 }, (_, i) => (
                <option key={i} value={i + 21}>
                  {i + 21}
                </option>
              ))}
            </select>
          </label>
          <div className="distribution">
            {weekCounts(total).map((n, i) => (
              <span key={i}>
                {t(["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i])}
                <b>{n}</b>
              </span>
            ))}
          </div>
          <small>
            {pt
              ? "Horários manuais e refeições consumidas são preservados."
              : "Manual slots and eaten meals are kept."}
          </small>
          <Accordion
            className="likes"
            type="single"
            collapsible
            defaultValue="preferences"
          >
            <AccordionItem value="preferences">
              <AccordionTrigger>
                {pt ? "Preferências para preencher" : "Fill preferences"} ·{" "}
                {prefs.likes.length}
              </AccordionTrigger>
              <AccordionContent>
                <div className="chips elements">
                  {tags.map((tag, i) => {
                    if (!matching(diet, -1, [i]).length) return null;
                    const active = prefs.likes.includes(i);
                    return (
                      <button
                        key={i}
                        type="button"
                        aria-pressed={active}
                        onClick={() =>
                          update({
                            ...prefs,
                            likes: active
                              ? prefs.likes.filter((v) => v !== i)
                              : [...prefs.likes, i],
                          })
                        }
                      >
                        {tag[+pt]}
                      </button>
                    );
                  })}
                </div>
              </AccordionContent>
            </AccordionItem>
          </Accordion>
        </div>
        <div
          role="tabpanel"
          id="panel-2"
          aria-labelledby="tab-2"
          hidden={section !== 2}
          tabIndex={0}
        >
          {" "}
          <div className="screening">
            <label htmlFor="health">
              {pt ? "Alguma condição de saúde?" : "Any health conditions?"}
            </label>
            <details>
              <summary>{pt ? "Ver lista" : "View list"}</summary>
              <p id="conditions">
                {pt
                  ? "Gestação, lactação, diabetes, doença renal, transtorno alimentar ou dieta médica."
                  : "Pregnancy, nursing, diabetes, kidney disease, an eating disorder or a prescribed diet."}
              </p>
            </details>
          </div>
          <select
            id="health"
            aria-describedby="conditions"
            name="risk"
            value={prefs.risk}
            onChange={(e) => update({ ...prefs, risk: Number(e.target.value) })}
          >
            <option value={-1}>{t("Selecione para continuar")}</option>
            <option value={0}>{t("Nenhuma dessas condições")}</option>
            <option value={1}>{t("Sim ou tenho dúvida")}</option>
          </select>
        </div>
        <div
          role="tabpanel"
          id="panel-3"
          aria-labelledby="tab-3"
          hidden={section !== 3}
          tabIndex={0}
        >
          {children}
        </div>
      </div>{" "}
      <div className="profile-actions identity-actions">
        {failure && (
          <small role="alert">
            {pt
              ? "Sem espaço ou acesso ao armazenamento."
              : "Storage full or unavailable."}
          </small>
        )}
        <button type="button" className="cancel" onClick={cancel}>
          {pt ? "Cancelar" : "Cancel"}
        </button>
        <Button type="submit">{pt ? "Salvar" : "Save"}</Button>
      </div>
    </form>
  );
}
