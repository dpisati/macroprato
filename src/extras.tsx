import { Modal } from "./ui";
import { useTabState, indexList } from "./navigation";

import * as Dialog from "@radix-ui/react-dialog";
import { CloseButton } from "./ui";
import { AlertSetting, type Alerts } from "./timing";
import { recipeQuery } from "./search";
import { MatchMode } from "./MatchMode";
import { diets, matchesTags } from "./catalog";
import { DialogActions, RecipeSearch } from "./ui";
import {
  InfoButton,
  ActionButton,
  Select,
  Button,
  Segmented,
  SegmentedChoice,
  ToggleButton,
  Pill,
} from "./ui";
import { createPortal } from "react-dom";
import { Sun, Moon, Plus, Languages, Ruler, HeartPulse } from "lucide-react";
import {
  Accordion,
  AccordionTrigger,
  AccordionContent,
  AccordionItem,
} from "./ui";
import { Science, Units, useFormViewport } from "./settings";

import { useRef, useState, type ReactNode } from "react";
import type { Profile } from "./plan";
import {
  SlidersHorizontal,
  Camera,
  Upload,
  ChevronRight,
  UserRound,
} from "lucide-react";
import { translator } from "./i18n";
import { allergyOptions, avoidOptions } from "./avoid";
import { allRecipes as recipes, nutrients, builtInFoods } from "./food";
import {
  proteinFirst,
  matching,
  allCatalog as catalog,
  tags,
  groups,
} from "./catalog";
import { Plate } from "./Plate";
export function BmiLink({
  profile,
  pt,
  open,
}: {
  profile: Profile;
  pt: boolean;
  open: () => void;
}) {
  const title = pt ? "Perfil nutricional" : "Nutrition profile";
  return (
    <button
      type="button"
      className="bmi-link"
      aria-haspopup="dialog"
      title={title}
      onClick={open}
    >
      {pt ? "IMC" : "BMI"}{" "}
      {(profile.weight / (profile.height / 100) ** 2).toLocaleString(
        pt ? "pt-BR" : "en-US",
        { minimumFractionDigits: 1, maximumFractionDigits: 1 },
      )}
      <ChevronRight size={15} aria-hidden />
      <span className="sr-only">{title}</span>
    </button>
  );
}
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
  transfer,
  pt,
  person,
  profile,
  imperial,

  save,
  close,
  failure,
  nutrition,
}: {
  pt: boolean;
  transfer: ReactNode;
  person: Person;
  profile: Profile | null;
  imperial: boolean;

  save: (person: Person) => void;
  close: () => void;
  failure: boolean;
  nutrition: () => void;
}) {
  const t = translator(pt);
  const latest = useRef({ person, save });
  latest.current = { person, save };
  const inputVersion = useRef(0);
  const form = useFormViewport();
  const [options, expand] = useState(false),
    [busy, loading] = useState(false),
    [invalid, invalidFile] = useState(false);
  const fmt = (n: number) =>
    n.toLocaleString(pt ? "pt-BR" : "en-US", { maximumFractionDigits: 1 });
  async function upload(file?: File) {
    if (!file) return;
    const version = ++inputVersion.current;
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
        if (form.current && inputVersion.current === version)
          latest.current.save({ ...latest.current.person, photo });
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
        if (!busy) close();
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
                <BmiLink profile={profile} pt={pt} open={nutrition} />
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
                    inputVersion.current++;
                    save({ ...person, avatar: i, photo: undefined });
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
                onChange={(e) => save({ ...person, [k]: e.target.value })}
              />
            </label>
          ))}
        </div>

        <button type="button" className="nutrition-link" onClick={nutrition}>
          <HeartPulse size={19} aria-hidden />
          <span>
            {pt ? "Perfil nutricional" : "Nutrition profile"}
            <small>
              {pt
                ? "Peso, altura, idade e metas"
                : "Weight, height, age and goals"}
            </small>
          </span>
          <ChevronRight size={19} />
        </button>
        {transfer}
      </div>
      <AutoSaveFooter pt={pt} failure={failure} busy={busy} />
    </form>
  );
}
import { CreateMeal } from "./CreateMeal";
import type { CustomMeal } from "./custom";
import { selectable } from "./catalog";
export function Library({
  create,
  custom,
  avoid,
  preferredFoods,
  likes,
  pt,
  diet,
  favorite,
  open,
  add,
  favs,
}: {
  pt: boolean;
  avoid?: string[];
  preferredFoods?: string[];
  likes: number[];
  diet: number;
  create: (meal: CustomMeal) => boolean;
  custom: CustomMeal[];
  favorite: (id: number) => ReactNode;
  open: (id: number) => void;
  add: (id: number) => void;
  favs?: number[];
}) {
  const t = translator(pt),
    lang = +pt;
  const scope = favs ? "favorites." : "library.";
  const [q, search] = useTabState(scope + "query", ""),
    [min, minimum] = useTabState(scope + "min", ""),
    [group, filter] = useTabState<number[]>(scope + "group", [], indexList),
    [chosen, pick] = useTabState<number[]>(scope + "tags", [], indexList);
  const [any, setAny] = useTabState(scope + "any", true);
  const active = chosen.length + Number(Number(min) > 0);
  const reset = () => {
    search("");
    minimum("");
    setAny(true);
    filter([]);
    pick([]);
  };
  const [own, setOwn] = useState(false);
  const [saved, setSaved] = useState("");
  const pool = selectable(diet, avoid)
    .filter((id) => !own || recipes[id].personal)
    .filter(
      (id) =>
        !group.length || catalog[id].groups.some((g) => group.includes(g)),
    )
    .filter((id) => !favs || favs.includes(id));
  const matches = recipeQuery(q);
  const results = proteinFirst(
    pool.filter((id) => {
      const a = recipes[id];
      return (
        matches(id) &&
        nutrients(a.ingredients)[1] >= Number(min) &&
        matchesTags(id, chosen, any)
      );
    }),
    likes,
    1,
    preferredFoods,
  );
  return (
    <>
      <section className="search-panel finder">
        <div className="finder-row">
          <RecipeSearch pt={pt} value={q} onChange={search} />
          <Select
            multiple
            label={pt ? "Tipo de refeição" : "Meal type"}
            all={pt ? "Todas" : "All meals"}
            pt={pt}
            options={groups.map((g) => g[lang])}
            value={group}
            onChange={filter}
          />
          <Dialog.Root>
            <Dialog.Trigger className="filter-toggle">
              <SlidersHorizontal size={16} />
              {pt ? "Filtros" : "Filters"}
              {active > 0 && <b>{active}</b>}
            </Dialog.Trigger>
            <Modal
              overlayClassName="overlay filter-backdrop"
              className="filter-sheet"
            >
              <div className="filter-heading">
                <Dialog.Title>{pt ? "Filtros" : "Filters"}</Dialog.Title>
                <CloseButton label={pt ? "Fechar" : "Close"} />
              </div>
              <div id="recipe-filters">
                <div className="filter-rule">
                  <label>
                    <span className="wide-label">
                      {pt
                        ? "Proteína mínima por porção"
                        : "Min protein per serving"}
                    </span>
                    <span className="short-label" aria-hidden>
                      {pt ? "Prot. mín." : "Min protein"}
                    </span>
                    <input
                      aria-label={
                        pt
                          ? "Proteína mínima por porção"
                          : "Min protein per serving"
                      }
                      type="number"
                      min={0}
                      step="any"
                      inputMode="decimal"
                      placeholder="0"
                      value={min}
                      onChange={(e) =>
                        minimum(
                          e.target.value === ""
                            ? ""
                            : String(Math.max(0, Number(e.target.value))),
                        )
                      }
                    />{" "}
                    g
                  </label>
                  <MatchMode pt={pt} any={any} change={setAny} />
                </div>
                <div className="chips elements">
                  {tags.map((pair, i) =>
                    chosen.includes(i) ||
                    matching(diet, -1, [i], avoid).length > 0 ? (
                      <Pill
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
                      </Pill>
                    ) : null,
                  )}
                </div>
              </div>
              <DialogActions className="filter-actions">
                <Button
                  variant="secondary"
                  type="button"
                  className="cancel"
                  onClick={() => {
                    minimum("");
                    setAny(true);
                    pick([]);
                  }}
                >
                  {pt ? "Limpar" : "Clear"}
                </Button>
                <Dialog.Close asChild>
                  <Button className="apply-filters">
                    {pt ? "Ver resultados" : "Show results"} · {results.length}
                  </Button>
                </Dialog.Close>
              </DialogActions>
            </Modal>
          </Dialog.Root>
          {!favs && (
            <div className="create-tools">
              {!!custom.length && (
                <Button
                  variant="secondary"
                  aria-pressed={own}
                  onClick={() => {
                    setOwn(!own);
                    setSaved("");
                  }}
                >
                  {own
                    ? pt
                      ? "Todas"
                      : "Show all"
                    : pt
                      ? "Minhas"
                      : "My meals"}
                </Button>
              )}
              <CreateMeal
                pt={pt}
                meals={custom}
                diet={diet}
                save={(meal) => {
                  if (!create(meal)) return false;
                  reset();
                  setOwn(true);
                  setSaved(meal.title);
                  return true;
                }}
              />
            </div>
          )}
        </div>
        {!favs && saved && (
          <small role="status">
            {pt ? "Salvo" : "Saved"} · {saved}
          </small>
        )}
        {(active > 0 || q || group.length > 0) && (
          <button className="link reset-search" onClick={reset}>
            {pt ? "Limpar filtros" : "Clear filters"}
          </button>
        )}
      </section>
      <p className={results.length ? "sr-only" : "count"} role="status">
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
                    {a.personal
                      ? pt
                        ? "Minha refeição"
                        : "My meal"
                      : a.min + " min"}{" "}
                    ·{" "}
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
              <ActionButton
                className="schedule-add"
                aria-label={
                  (pt ? "Adicionar ao plano" : "Add to plan") +
                  " · " +
                  t(a.title)
                }
                onClick={() => add(id)}
              >
                <Plus size={17} />
              </ActionButton>
            </article>
          );
        })}
      </div>
    </>
  );
}

type Preferences = {
  risk: number;
  likes: number[];
  allergies?: string[];
  preferredFoods?: string[];
  avoid?: string[];
};
export type Appearance = boolean | "system";
export function Options({
  transfer,
  pattern,
  dark,
  alerts,
  paused,
  counts,
  snacks,
  slot,
  edit,
  editing,
  pt,
  diet,
  preferences,
  imperial,
  save,
  close,
  failure,
  children,
}: {
  pt: boolean;
  transfer: ReactNode;
  pattern: number;
  diet: number;
  counts: number[];
  snacks: number[];
  slot: HTMLDivElement | null;
  alerts: Alerts;
  dark: Appearance;
  paused: boolean;
  edit: () => void;
  editing: boolean;
  preferences: Preferences;
  imperial: boolean;
  save: (
    p: Preferences,
    i: boolean,
    language: boolean,
    counts: number[],
    snacks: number[],
    paused: boolean,
    dark: Appearance,
    diet: number,
    pattern: number,
  ) => void;
  close: () => void;
  failure: boolean;
  children: ReactNode;
}) {
  const prefs = preferences,
    days = counts,
    units = imperial;
  const current = {
    prefs,
    units,
    language: pt,
    days,
    snacks,
    paused,
    dark,
    diet,
    pattern,
  };
  function change(patch: Partial<typeof current>) {
    const v = { ...current, ...patch };
    save(
      v.prefs,
      v.units,
      v.language,
      v.days,
      v.snacks,
      v.paused,
      v.dark,
      v.diet,
      v.pattern,
    );
  }
  const preferredFoods = prefs.preferredFoods ?? [];
  function togglePreferred(key: string) {
    if (key)
      update({
        ...prefs,
        preferredFoods: preferredFoods.includes(key)
          ? preferredFoods.filter((k) => k !== key)
          : [...preferredFoods, key],
      });
  }
  const allergies = prefs.allergies ?? [];
  const avoid = prefs.avoid ?? [];
  function toggleAvoid(key: string) {
    if (!key) return;
    update({
      ...prefs,
      avoid: avoid.includes(key)
        ? avoid.filter((k) => k !== key)
        : [...avoid, key],
    });
  }
  const update = (prefs: Preferences) => change({ prefs });
  const setCount = (days: number[]) => change({ days });
  const conditions = pt
    ? "Gestação, lactação, diabetes, doença renal, transtorno alimentar ou dieta médica."
    : "Pregnancy, nursing, diabetes, kidney disease, an eating disorder or a prescribed diet.";
  const [section, openSection] = useState(0);
  const names = pt
    ? ["Geral", "Alimentação", "Saúde", "Sobre"]
    : ["General", "Food", "Health", "About"];
  const uniform = days.every((n) => n === days[0]);
  const snackUniform = snacks.every((n) => n === snacks[0]);
  const numbers = [1, 2, 3].map((n) => (
    <option key={n} value={n}>
      {n}
    </option>
  ));
  const form = useFormViewport();
  const t = translator(pt);
  function ingredientPicker(exclude: boolean) {
    const ingredients = [...builtInFoods]
      .filter(
        (k) =>
          exclude || preferredFoods.includes(k) || !avoid.includes("food:" + k),
      )
      .sort((a, b) => t(a).localeCompare(t(b), pt ? "pt" : "en"));
    const selected = new Set(
      exclude
        ? avoid.filter((k) => k.startsWith("food:")).map((k) => k.slice(5))
        : preferredFoods,
    );
    return (
      <Select
        multiple
        label={
          exclude
            ? pt
              ? "Ingredientes a evitar"
              : "Ingredients to avoid"
            : pt
              ? "Ingredientes preferidos"
              : "Preferred ingredients"
        }
        all={pt ? "Adicionar outro ingrediente" : "Add another ingredient"}
        compact
        selectAll={false}
        pt={pt}
        options={ingredients.map(t)}
        value={ingredients.flatMap((k, i) => (selected.has(k) ? [i] : []))}
        onChange={(indices) => {
          const foods = indices.map((i) => ingredients[i]);
          if (exclude)
            update({
              ...prefs,
              avoid: [
                ...avoid.filter((k) => !k.startsWith("food:")),
                ...foods.map((k) => "food:" + k),
              ],
            });
          else update({ ...prefs, preferredFoods: foods });
        }}
      />
    );
  }

  if (editing) return null;
  return (
    <form
      ref={form}
      onSubmit={(e) => {
        e.preventDefault();
        close();
      }}
    >
      {slot &&
        createPortal(
          <Button
            size="sm"
            variant="secondary"
            aria-label={pt ? "Perfil nutricional" : "Nutrition profile"}
            type="button"
            className="settings-profile"
            onClick={edit}
          >
            <HeartPulse size={19} />
            <span className="nutrition-full">
              {pt ? "Perfil nutricional" : "Nutrition profile"}
            </span>
            <span className="nutrition-short">
              {pt ? "Nutrição" : "Nutrition"}
            </span>
          </Button>,
          slot,
        )}
      <Segmented
        className="settings-tabs"
        role="tablist"
        aria-label={pt ? "Configurações" : "Settings"}
      >
        {names.map((name, i) => (
          <ToggleButton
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
          </ToggleButton>
        ))}
      </Segmented>
      <div className="profile-body options-body" key={section}>
        <div
          role="tabpanel"
          id="panel-0"
          aria-labelledby="tab-0"
          inert={section !== 0}
          aria-hidden={section !== 0}
          tabIndex={0}
        >
          {" "}
          <div className="app-options">
            <div className="option-line language">
              <span>
                <Languages size={19} />
                {pt ? "Idioma" : "Language"}
              </span>
              <SegmentedChoice<boolean>
                label={pt ? "Idioma" : "Language"}
                value={pt}
                onChange={(language) => change({ language })}
                options={[
                  [
                    false,
                    <>
                      <svg
                        className="language-flag"
                        viewBox="0 0 28 20"
                        preserveAspectRatio="xMidYMid slice"
                        aria-hidden="true"
                      >
                        <rect width="28" height="20" fill="white" />
                        <path
                          d="M0 0.77H28M0 3.85H28M0 6.92H28M0 10H28M0 13.08H28M0 16.15H28M0 19.23H28"
                          stroke="#b22234"
                          strokeWidth="1.54"
                        />
                        <rect width="12" height="10.77" fill="#3c3b6e" />
                        <path
                          d="M1 2H11M1 5H11M1 8H11"
                          stroke="white"
                          strokeDasharray="1 2"
                        />
                      </svg>
                      English
                    </>,
                  ],
                  [
                    true,
                    <>
                      <svg
                        className="language-flag"
                        viewBox="0 0 28 20"
                        preserveAspectRatio="xMidYMid slice"
                        aria-hidden="true"
                      >
                        <rect width="28" height="20" fill="#009739" />
                        <path d="M2 10 14 2 26 10 14 18Z" fill="#ffdf00" />
                        <circle cx="14" cy="10" r="5" fill="#002776" />
                        <path
                          d="M9.3 8.5Q15 8.2 18.5 12"
                          stroke="white"
                          fill="none"
                        />
                      </svg>
                      Português
                    </>,
                  ],
                ]}
              />
            </div>
            <div className="option-line appearance">
              <span>
                {dark === true ? <Moon size={19} /> : <Sun size={19} />}
                {pt ? "Aparência" : "Appearance"}
              </span>
              <SegmentedChoice<boolean | "system">
                label={pt ? "Aparência" : "Appearance"}
                value={dark}
                onChange={(dark) => change({ dark })}
                options={[
                  [false, pt ? "Claro" : "Light"],
                  [true, pt ? "Escuro" : "Dark"],
                  ["system", pt ? "Sistema" : "System"],
                ]}
              />
            </div>
            <div className="option-line">
              <span>
                <Ruler size={19} />
                {pt ? "Sistema de medidas" : "Measurement system"}
              </span>
              <Units
                pt={pt}
                imperial={units}
                choose={(units) => change({ units })}
              />
            </div>
          </div>
          {transfer}
          <AlertSetting
            alerts={alerts}
            paused={paused}
            change={(paused) => change({ paused })}
            pt={pt}
          />
        </div>
        <div
          role="tabpanel"
          id="panel-1"
          aria-labelledby="tab-1"
          hidden={section !== 1}
          tabIndex={0}
        >
          {" "}
          <div className="food-settings counts-settings">
            <label className="meal-count">
              {pt ? "Refeições por dia" : "Meals per day"}
              <Select
                name="daily"
                value={uniform ? days[0] : ""}
                onValueChange={(value) =>
                  setCount(Array(7).fill(Number(value)))
                }
              >
                <option value="" disabled>
                  {pt ? "Personalizado" : "Custom"}
                </option>
                {[1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {pt ? "Todos" : "All days"} · {n}
                  </option>
                ))}
              </Select>
            </label>
            <label className="meal-count">
              {pt ? "Lanches por dia" : "Snacks per day"}
              <Select
                name="snacks"
                value={snackUniform ? snacks[0] : ""}
                onValueChange={(v) =>
                  change({ snacks: Array(7).fill(Number(v)) })
                }
              >
                <option disabled value="">
                  {pt ? "Personalizado" : "Custom"}
                </option>
                {[0, 1, 2, 3].map((n) => (
                  <option key={n} value={n}>
                    {pt ? "Todos" : "All days"} · {n}
                  </option>
                ))}
              </Select>
            </label>
            <div className="food-field">
              <div className="food-heading">
                <label htmlFor="food-diet">{pt ? "Dieta" : "Diet"}</label>
                <InfoButton pt={pt} label={pt ? "Dieta" : "Diet"}>
                  <p>
                    {pt
                      ? "Mudar a dieta remove refeições incompatíveis ainda não consumidas de hoje em diante."
                      : "Changing diet removes incompatible uneaten meals from today onward."}
                  </p>
                </InfoButton>
              </div>
              <Select
                id="food-diet"
                name="diet"
                value={diet}
                onValueChange={(value) => change({ diet: Number(value) })}
              >
                {diets.map((pair, i) => (
                  <option value={i} key={i}>
                    {pair[+pt]}
                  </option>
                ))}
              </Select>
            </div>
            <div className="food-field">
              <div className="food-heading">
                <label htmlFor="food-pattern">
                  {pt ? "Padrão alimentar" : "Eating pattern"}
                </label>
                <InfoButton
                  pt={pt}
                  label={pt ? "Padrão alimentar" : "Eating pattern"}
                >
                  <p>
                    {pt
                      ? "O padrão mediterrâneo prioriza peixes e leguminosas quando permitidos. Para cetogênico e personalizado, ajuste os carboidratos no perfil nutricional."
                      : "Mediterranean favors fish and legumes when allowed. For Keto or Custom, adjust carbs in your nutrition profile."}
                  </p>
                </InfoButton>
              </div>
              <Select
                id="food-pattern"
                name="pattern"
                value={pattern}
                onValueChange={(value) => change({ pattern: Number(value) })}
              >
                {(pt
                  ? ["Padrão", "Mediterrânea", "Cetogênica", "Personalizado"]
                  : ["Standard", "Mediterranean", "Keto", "Custom"]
                ).map((v, i) => (
                  <option key={i} value={i}>
                    {v}
                  </option>
                ))}
              </Select>
            </div>
          </div>
          <div className="count-caption">{pt ? "Refeições" : "Meals"}</div>
          <div className="distribution">
            {days.map((n, i) => (
              <label key={i}>
                {t(["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i])}
                <Select
                  compact
                  name={"day-" + i}
                  value={n}
                  onValueChange={(value) =>
                    setCount(days.map((v, j) => (i === j ? Number(value) : v)))
                  }
                >
                  {numbers}
                </Select>
              </label>
            ))}
          </div>
          <div className="count-caption">{pt ? "Lanches" : "Snacks"}</div>
          <div className="distribution">
            {snacks.map((n, i) => (
              <label key={i}>
                {t(["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i])}
                <Select
                  compact
                  name={"snack-" + i}
                  aria-label={
                    (pt ? "Lanches" : "Snacks") +
                    " · " +
                    t(["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i])
                  }
                  value={n}
                  onValueChange={(v) =>
                    change({
                      snacks: snacks.map((a, j) => (i === j ? Number(v) : a)),
                    })
                  }
                >
                  <option value={0}>0</option>
                  {numbers}
                </Select>
              </label>
            ))}
          </div>
          <Accordion
            className="food-sections"
            type="multiple"
            defaultValue={["preferences", "avoid"]}
          >
            <AccordionItem className="likes" value="preferences">
              <div className="food-heading">
                <AccordionTrigger>
                  {pt ? "Preferências alimentares" : "Food preferences"} ·{" "}
                  {prefs.likes.length + preferredFoods.length}
                </AccordionTrigger>
                <InfoButton
                  pt={pt}
                  label={pt ? "Preferências alimentares" : "Food preferences"}
                >
                  <p>
                    {pt
                      ? "Marque categorias ou ingredientes para priorizá-los nas sugestões. Restrições e alergias têm prioridade."
                      : "Choose categories or ingredients to favor in suggestions. Exclusions and allergies take priority."}
                  </p>
                </InfoButton>
              </div>
              <AccordionContent>
                <div className="avoid-fields">
                  {ingredientPicker(false)}
                  <div className="chips elements">
                    {tags.map((tag, i) => {
                      if (!matching(diet, -1, [i]).length) return null;
                      const active = prefs.likes.includes(i);
                      return (
                        <Pill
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
                        </Pill>
                      );
                    })}
                    {preferredFoods.map((k) => (
                      <Pill
                        key={k}
                        aria-pressed
                        onClick={() => togglePreferred(k)}
                      >
                        {t(k)} ×
                      </Pill>
                    ))}
                  </div>
                </div>
              </AccordionContent>
            </AccordionItem>
            <AccordionItem className="likes avoid-food" value="avoid">
              <div className="food-heading">
                <AccordionTrigger>
                  {pt ? "Alimentos a evitar" : "Foods to avoid"} ·{" "}
                  {avoid.length}
                </AccordionTrigger>
                <InfoButton
                  pt={pt}
                  label={pt ? "Alimentos a evitar" : "Foods to avoid"}
                >
                  {" "}
                  <p>
                    {pt
                      ? "Marque o que não gosta ou não pode comer. Isso filtra receitas e novas sugestões, mesmo entre favoritos. Seu plano atual não muda."
                      : "Select foods you dislike or can’t eat. This filters recipes and new suggestions, including favorites. Your current plan stays as it is."}
                  </p>
                  <p>
                    {pt
                      ? "O filtro usa os dados da receita. Não identifica todos os alérgenos nem contato cruzado. Confira os rótulos."
                      : "This filter uses recipe details. It can miss allergens and cross-contact. Check product labels."}
                  </p>
                </InfoButton>
              </div>
              <AccordionContent>
                <div className="avoid-fields">
                  {ingredientPicker(true)}
                  <div className="chips elements">
                    {avoidOptions.map(([key, en, br]) => (
                      <Pill
                        key={key}
                        aria-pressed={avoid.includes(key)}
                        onClick={() => toggleAvoid(key)}
                      >
                        {pt ? br : en}
                      </Pill>
                    ))}
                    {avoid
                      .filter((k) => k.startsWith("food:"))
                      .map((k) => (
                        <Pill
                          key={k}
                          aria-pressed
                          onClick={() => toggleAvoid(k)}
                        >
                          {t(k.slice(5))} ×
                        </Pill>
                      ))}
                  </div>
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
            <p id="health-conditions">{conditions}</p>
          </div>
          <Select
            id="health"
            aria-describedby="health-conditions"
            name="risk"
            value={prefs.risk}
            onValueChange={(value) => update({ ...prefs, risk: Number(value) })}
          >
            {prefs.risk === -1 && (
              <option value={-1} disabled>
                {pt ? "Escolha uma resposta" : "Choose an answer"}
              </option>
            )}
            <option value={0}>{t("Nenhuma dessas condições")}</option>
            <option value={1}>{t("Sim ou tenho dúvida")}</option>
          </Select>
          <section
            className="avoid-fields allergy-options"
            aria-labelledby="allergy-title"
          >
            <h2 id="allergy-title">
              {pt ? "Alergias alimentares" : "Food allergies"}
            </h2>
            <p>
              {pt
                ? "Marque todas as que se aplicam. Filtramos receitas e novas sugestões pelos ingredientes conhecidos. O plano atual não muda. Confira rótulos e risco de contato cruzado."
                : "Select all that apply. Recipes and new suggestions are filtered by known ingredients. Your current plan stays unchanged. Check labels and cross-contact risks."}
            </p>
            <div
              className="chips elements"
              role="group"
              aria-labelledby="allergy-title"
            >
              {allergyOptions.map(([key, en, br]) => (
                <Pill
                  key={key}
                  aria-pressed={allergies.includes(key)}
                  onClick={() =>
                    update({
                      ...prefs,
                      allergies: allergies.includes(key)
                        ? allergies.filter((a) => a !== key)
                        : [...allergies, key],
                    })
                  }
                >
                  {pt ? br : en}
                </Pill>
              ))}
            </div>
          </section>
          <section className="settings-page">
            <div className="sources">
              <h2>
                {pt ? "Como calculamos suas metas" : "How your targets work"}
              </h2>
              <Science pt={pt} healthOnly />
            </div>
          </section>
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
      <AutoSaveFooter pt={pt} failure={failure} />
    </form>
  );
}

function AutoSaveFooter({
  pt,
  failure,
  busy = false,
}: {
  pt: boolean;
  failure: boolean;
  busy?: boolean;
}) {
  return (
    <DialogActions className="profile-actions identity-actions">
      <span role={failure ? "alert" : "status"}>
        {failure
          ? pt
            ? "Sem acesso ao armazenamento."
            : "Storage unavailable."
          : busy
            ? pt
              ? "Processando foto…"
              : "Processing photo…"
            : pt
              ? "Salvamento automático"
              : "Autosave on"}
      </span>
      <Button type="submit" disabled={busy}>
        {pt ? "Concluir" : "Done"}
      </Button>
    </DialogActions>
  );
}
