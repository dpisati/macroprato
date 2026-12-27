import { AccordionRow } from "./ui";
import * as Dialog from "@radix-ui/react-dialog";
import { CloseButton } from "./ui";
import { AlertSetting, type Alerts } from "./timing";
import { recipeQuery } from "./search";
import { MatchMode } from "./MatchMode";
import { matchesTags } from "./catalog";
import { DialogActions, MultiSelect, RecipeSearch } from "./ui";
import {
  ActionButton,
  Select,
  Button,
  Segmented,
  ToggleButton,
  Pill,
} from "./ui";
import { calculate } from "./plan";
import { Sun, Moon, Plus, Languages, Ruler, HeartPulse } from "lucide-react";
import {
  Accordion,
  AccordionTrigger,
  AccordionContent,
  AccordionItem,
} from "./ui";
import { Units, useFormViewport } from "./settings";

import { useState, type ReactNode } from "react";
import type { Profile } from "./plan";
import {
  SlidersHorizontal,
  Camera,
  Upload,
  ChevronRight,
  UserRound,
} from "lucide-react";
import { translator } from "./i18n";
import { recipes, nutrients } from "./food";
import { proteinFirst, matching, catalog, tags, groups } from "./catalog";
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
        <p className="context-note">
          {pt
            ? "Nome e foto são opcionais e ficam neste navegador para personalizar o perfil. Veja Configurações → Sobre."
            : "Name and photo are optional and stored in this browser to personalise your profile. See Settings → About."}
        </p>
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
      <DialogActions className="profile-actions identity-actions">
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
      </DialogActions>
    </form>
  );
}
export function Library({
  likes,
  pt,
  diet,
  favorite,
  open,
  add,
  favs,
}: {
  pt: boolean;
  likes: number[];
  diet: number;
  favorite: (id: number) => ReactNode;
  open: (id: number) => void;
  add: (id: number) => void;
  favs?: number[];
}) {
  const t = translator(pt),
    lang = +pt;
  const [q, search] = useState(""),
    [min, minimum] = useState(""),
    [group, filter] = useState<number[]>([]),
    [chosen, pick] = useState<number[]>([]);
  const [any, setAny] = useState(true);

  const active = chosen.length + Number(Number(min) > 0);
  const reset = () => {
    search("");
    minimum("");
    setAny(true);
    filter([]);
    pick([]);
  };
  const pool = matching(diet, -1)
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
  );
  return (
    <>
      <section className="search-panel finder">
        <div className="finder-row">
          <RecipeSearch pt={pt} value={q} onChange={search} />
          <MultiSelect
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
            <Dialog.Portal>
              <Dialog.Overlay className="overlay filter-backdrop" />
              <Dialog.Content
                className="filter-sheet"
                aria-describedby={undefined}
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
                      matching(diet, -1, [i]).length > 0 ? (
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
                  <button
                    type="button"
                    className="cancel"
                    onClick={() => {
                      minimum("");
                      setAny(true);
                      pick([]);
                    }}
                  >
                    {pt ? "Limpar" : "Clear"}
                  </button>
                  <Dialog.Close asChild>
                    <Button className="apply-filters">
                      {pt ? "Ver resultados" : "Show results"} ·{" "}
                      {results.length}
                    </Button>
                  </Dialog.Close>
                </DialogActions>
              </Dialog.Content>
            </Dialog.Portal>
          </Dialog.Root>
        </div>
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

type Preferences = { risk: number; likes: number[] };
export type Appearance = boolean | "system";
export type SettingsDraft = {
  dark?: Appearance;
  paused?: boolean;
  prefs: Preferences;
  language: boolean;
  units?: boolean;
  counts?: number[];
};
export function Options({
  dark,
  previewTheme,
  alerts,
  paused,
  initial,
  counts,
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
  counts: number[];
  profile: Profile | null;
  alerts: Alerts;
  dark: Appearance;
  previewTheme: (dark: Appearance) => void;
  paused: boolean;
  initial?: SettingsDraft;
  edit: (value: SettingsDraft) => void;
  editing: boolean;
  preferences: Preferences;
  imperial: boolean;
  save: (
    p: Preferences,
    i: boolean,
    language: boolean,
    counts: number[],
    paused: boolean,
    dark: Appearance,
  ) => void;
  cancel: () => void;
  failure: boolean;
  children: ReactNode;
}) {
  const [prefs, update] = useState(
    initial?.prefs ?? {
      ...preferences,
      risk: preferences.risk === -1 ? 0 : preferences.risk,
    },
  );
  const [pause, setPause] = useState(initial?.paused ?? paused);
  const [language, setLanguage] = useState(initial?.language ?? pt);
  const conditions = pt
    ? "Gestação, lactação, diabetes, doença renal, transtorno alimentar ou dieta médica."
    : "Pregnancy, nursing, diabetes, kidney disease, an eating disorder or a prescribed diet.";
  const [section, openSection] = useState(0);
  const names = pt
    ? ["Geral", "Alimentação", "Saúde", "Sobre"]
    : ["General", "Food", "Health", "About"];
  const [pendingUnits, choose] = useState<boolean | undefined>(initial?.units);
  const units = pendingUnits ?? imperial;
  const [pendingCount, setCount] = useState<number[] | undefined>(
    initial?.counts,
  );
  const days = pendingCount ?? counts;
  const uniform = days.every((n) => n === days[0]);
  const numbers = [1, 2, 3, 4, 5, 6].map((n) => (
    <option key={n} value={n}>
      {n}
    </option>
  ));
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
        save(prefs, units, language, days, pause, dark);
      }}
    >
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
          hidden={section !== 0}
          tabIndex={0}
        >
          {" "}
          <button
            type="button"
            className="nutrition-link settings-profile"
            onClick={() =>
              edit({
                prefs,
                language,
                paused: pause,
                dark,
                units: pendingUnits,
                counts: pendingCount,
              })
            }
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
          <AlertSetting
            alerts={alerts}
            paused={pause}
            change={setPause}
            pt={pt}
          />
          <div className="app-options">
            <label className="option-line">
              <span>
                <Languages size={19} />
                {pt ? "Idioma" : "Language"}
              </span>
              <Select
                name="language"
                value={language ? "pt" : "en"}
                onChange={(e) => setLanguage(e.target.value === "pt")}
              >
                <option value="en">English</option>
                <option value="pt">Português</option>
              </Select>
            </label>
            <div className="option-line appearance">
              <span>
                {dark === true ? <Moon size={19} /> : <Sun size={19} />}
                {pt ? "Aparência" : "Appearance"}
              </span>
              <Segmented fullWidth aria-label={pt ? "Aparência" : "Appearance"}>
                <ToggleButton
                  type="button"
                  aria-pressed={dark === false}
                  onClick={() => previewTheme(false)}
                >
                  {pt ? "Claro" : "Light"}
                </ToggleButton>
                <ToggleButton
                  type="button"
                  aria-pressed={dark === true}
                  onClick={() => previewTheme(true)}
                >
                  {pt ? "Escuro" : "Dark"}
                </ToggleButton>
                <ToggleButton
                  type="button"
                  aria-pressed={dark === "system"}
                  onClick={() => previewTheme("system")}
                >
                  {pt ? "Sistema" : "System"}
                </ToggleButton>
              </Segmented>
            </div>
            <div className="option-line">
              <span>
                <Ruler size={19} />
                {pt ? "Sistema de medidas" : "Measurement system"}
              </span>
              <Units pt={pt} imperial={units} choose={choose} />
            </div>
          </div>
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
            {pt ? "Refeições por dia" : "Meals per day"}
            <Select
              name="daily"
              value={uniform ? days[0] : ""}
              onChange={(e) => setCount(Array(7).fill(Number(e.target.value)))}
            >
              <option value="" disabled>
                {pt ? "Personalizado" : "Custom"}
              </option>
              {[1, 2, 3, 4, 5, 6].map((n) => (
                <option key={n} value={n}>
                  {pt ? "Todos" : "All days"} · {n}
                </option>
              ))}
            </Select>
          </label>
          <div className="distribution">
            {days.map((n, i) => (
              <label key={i}>
                {t(["Seg", "Ter", "Qua", "Qui", "Sex", "Sáb", "Dom"][i])}
                <Select
                  compact
                  name={"day-" + i}
                  value={n}
                  onChange={(e) =>
                    setCount(
                      days.map((v, j) =>
                        i === j ? Number(e.target.value) : v,
                      ),
                    )
                  }
                >
                  {numbers}
                </Select>
              </label>
            ))}
          </div>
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
          <p className="context-note">
            {pt
              ? "Sua resposta fica neste navegador ao salvar e define se o app sugere metas. Em caso de dúvida, consulte um profissional de saúde."
              : "Your answer is saved in this browser to determine whether to suggest targets. If unsure, consult a health professional."}
          </p>
          <div className="screening">
            <label htmlFor="health">
              {pt ? "Alguma condição de saúde?" : "Any health conditions?"}
            </label>
            <AccordionRow label={pt ? "Ver lista" : "View list"}>
              <p>{conditions}</p>
            </AccordionRow>
          </div>
          <Select
            id="health"
            aria-description={conditions}
            name="risk"
            value={prefs.risk}
            onChange={(e) => update({ ...prefs, risk: Number(e.target.value) })}
          >
            <option value={0}>{t("Nenhuma dessas condições")}</option>
            <option value={1}>{t("Sim ou tenho dúvida")}</option>
          </Select>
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
      <DialogActions className="profile-actions identity-actions">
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
      </DialogActions>
    </form>
  );
}
