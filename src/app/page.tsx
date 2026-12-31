"use client";
import { LanguageFlag } from "../ui/LanguageFlag";
import { ResetData, resetOtherTab } from "../ResetData";
import { Modal } from "../ui";
import { exclusions } from "../avoid";
import { inMacroOrder } from "../macroLegend";
import { memo, useRef, type ReactNode } from "react";
import {
  blankProfile,
  dayTarget,
  healthAnswer,
  starterFields,
  restoreFields,
  adjustmentStatus,
  explainLimit,
} from "../onboarding";
import { planHint } from "../planHint";
import { IngredientPortion } from "../Quantity";

import {
  Checkbox,
  DialogActions,
  ChoiceButton,
  DateButton,
  EmptyState,
  ActionButton,
  CloseButton,
  Select,
  InfoButton,
  Button,
  Segmented,
  ToggleButton,
} from "../ui";

import { snackSlots } from "../snacks";
import { SnackDialog } from "../SnackDialog";
import { BalanceDialog } from "../BalanceDialog";
import { RecipeVideo, RecipeSources, Version } from "../Video";
import { Directions } from "../Directions";
import { Timing, useAlerts } from "../timing";
import * as Menu from "@radix-ui/react-dropdown-menu";
import { MealPrep, type Selection } from "../mealprep";
import { AddRecipe } from "../AddRecipe";
import { CopyDay } from "../copy";
import { TodayBadge } from "../ui/date";
import { AccordionRow, Picker } from "../ui";
import { Avatar, Options, FoodPreferences, Identity, Library, type Person } from "../extras";
import {
  dateKey,
  offsetDate,
  migrate,
  revise,
  emptyDay,
  editMeal,
  extraSlot,
  removeVacancy,
  addExtra,
  duplicateMeal,
  reorderMeal,
  moveSlot,
  fillPlan,
  clearMeals,
  type FillMode,
  staleSuggestions,
  type Calendar,
  type Schedule,
} from "../calendar";
import { MacroBadges } from "../ui/MacroBadges";
import { Week, Swap, SymbolMark } from "../week";
import { allCatalog as catalog, compatible, diets } from "../catalog";
import { translator } from "../i18n";
import type { Appearance } from "../extras";
import { useEffect, useLayoutEffect, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import {
  Bell,
  Apple,
  Target,
  ArrowRightLeft,
  ArrowUpDown,
  ArrowUp, ArrowDown, ArrowUpToLine, ArrowDownToLine,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  CalendarCheck,
  ChartPie,
  Plus,
  Check,
  Trash2,
  Copy,
  Sparkles,
  Heart,
  Flame,
  BookOpen,
  X,
  Repeat2,
  Settings,
  LayoutDashboard,
  ShoppingCart,
  Pencil,
  Ellipsis,
} from "lucide-react";

import { allRecipes as recipes, nutrients } from "../food";

import { Plate } from "../Plate";
import {
  changePattern,
  dailyCounts,
  distribution as makeDistribution,
  day,
  calculate,
  demo,
  sum,
  labels,
  type Profile,
} from "../plan";
import { profileIssue, ProfileForm, switchRaw, Science } from "../settings";
import { storageKey as key } from "../backup";
import { Transfer } from "../Transfer";
import { ActionHints } from "../ui/ActionHints";
import { CreateMeal, MealEditor } from "../CreateMeal";
import {
  firstCustomId,
  copyPortion,
  loadCustomMeals,
  validCustomMeals,
  type CustomMeal,
} from "../custom";
import { MealRow, summaryCounts } from "../MealRow";
type Data = {
  custom?: CustomMeal[];
  onboarding?: boolean;
  dark?: Appearance;
  alertsPaused?: boolean;
  weekly?: number;
  counts?: number[];
  snackCounts?: number[];
  food?: Pick<Profile, "diet" | "pattern" | "carbGrams" | "carbChoices">;
  prepSelection?: Selection;
  checks?: Record<string, number>;
  preferences?: {
    risk: number;
    likes: number[];
    allergies?: string[];
    preferredFoods?: string[];
    avoid?: string[];
  };
  person?: Person;
  calendar?: Calendar;
  draft?: { fields: Profile; raw: Record<string, string> };
  imperial?: boolean;
  pt?: boolean;
  sampleRepeat?: boolean;
  profile: Profile | null;
  favs: number[];
  swaps: Record<string, number>;
};
const empty: Data = { profile: null, favs: [], swaps: {} };
function MealEnergy({ value, label }: { value: string; label?: string }) {
  return (
    <strong className="meal-energy" data-nutrient="0">
      {label && <span className="energy-label">{label} </span>}
      {value} <em>kcal</em>
    </strong>
  );
}

// Radix keeps the shell mounted during exit. Retain its last contents too.
const DialogBody = memo(
  function DialogBody({ children }: { open: boolean; children: ReactNode }) {
    return <>{children}</>;
  },
  (_, next) => !next.open,
);

export default function Page() {
  const protectedStorage = useRef(false);
  const [replay, editSetup] = useState<Data | null>(null);
  const [stored, render] = useState(empty),
    [fail, warn] = useState(false),
    [offline, cache] = useState(false);
  const data = replay ?? stored;
  const pt = data.pt ?? false,
    t = translator(pt),
    locale = pt ? "pt-BR" : "en-US";
  useEffect(() => {
    document.documentElement.lang = locale;
    document.title = pt
      ? "MealMate • Planejamento alimentar"
      : "MealMate • Meal planner";
  }, [locale, pt]);
  const round = (n: number) => Math.round(n).toLocaleString(locale);
  const macros = [
    t("Energia"),
    t("Proteínas"),
    t("Carboidratos"),
    t("Gorduras"),
  ];
  const nav = [
    pt ? "Plano" : t("Meu plano"),
    t("Receitas"),
    t("Favoritos"),
    pt ? "Lista de compras" : "Shopping list",
  ];
  const settingsLabel = pt ? "Configurações" : "Settings";

  useEffect(() => {
    const bar = document.querySelector("header")!;
    const resize = () =>
      document.documentElement.style.setProperty(
        "--header-height",
        bar.getBoundingClientRect().height + "px",
      );
    const observer = new ResizeObserver(resize);
    resize();
    observer.observe(bar);
    return () => observer.disconnect();
  }, []);
  const selection = data.prepSelection;
  const setSelection = (prepSelection: Selection) =>
    set({ ...data, prepSelection });

  const dates = [
    t("Seg"),
    t("Ter"),
    t("Qua"),
    t("Qui"),
    t("Sex"),
    t("Sáb"),
    t("Dom"),
  ];
  const [today, clock] = useState(""),
    [consumed, track] = useState(false);
  const [welcome, firstVisit] = useState(false);
  const [settingsSlot, setSettingsSlot] = useState<HTMLDivElement | null>(null);
  const [returnSettings, returnToSettings] = useState(false);
  const [guideFill, highlightFill] = useState(false);
  function openSavedDay() {
    if (welcome || replay) {
      editSetup(null);
      jump(0);
      track(false);
      highlightFill(!!replay || status === "ready");
    }
    firstVisit(false);
    returnToSettings(false);
    show("");
    view(false);
    go(0);
    window.scrollTo(0, 0);
  }
  function dismiss() {
    if (replay) {
      editSetup(null);
      returnToSettings(false);
      show("settings");
      return;
    }
    if (welcome) {
      set({ ...data, onboarding: false });
      openSavedDay();
      return;
    }
    firstVisit(false);
    if (returnSettings) {
      returnToSettings(false);
      show("settings");
    } else show("");
  }
  const [attempt, recordFill] = useState<{
    calendar: Calendar;
    scope: string;
  }>();
  const [weekly, view] = useState(false);
  const [cart, shop] = useState(true);
  const [requestedTab, go] = useState(-1),
    [d, choose] = useState(0),
    [monday, start] = useState(new Date(2026, 0, 5)),
    [modal, show] = useState(""),
    [item, select] = useState(0),
    [slot, swap] = useState(-1);
  const [draftMeal, customise] = useState<CustomMeal | null>(null);
  const appearance = data.dark ?? "system";
  useLayoutEffect(() => {
    if (!today) return;
    const system = matchMedia("(prefers-color-scheme: dark)");
    const apply = () => {
      const dark = appearance === "system" ? system.matches : appearance;
      const mode = dark ? "dark" : "light";
      document.documentElement.dataset.theme = mode;
      document.querySelector<HTMLMetaElement>(
        'meta[name="theme-color"]',
      )!.content =
        getComputedStyle(document.documentElement)
          .getPropertyValue("--surface")
          .trim() || (dark ? "#162622" : "#ffffff");
      document.querySelector<HTMLMetaElement>(
        'meta[name="color-scheme"]',
      )!.content = mode;
    };
    apply();
    if (appearance !== "system") return;
    system.addEventListener("change", apply);
    return () => system.removeEventListener("change", apply);
  }, [today, appearance]);
  useEffect(() => {
    const date = new Date(),
      idx = (date.getDay() + 6) % 7;
    date.setDate(date.getDate() - idx);
    start(date);
    choose(idx);
    try {
      const saved = sessionStorage.getItem("plateplan.view");
      if (
        saved &&
        performance
          .getEntriesByType("navigation")
          .some((n) => (n as PerformanceNavigationTiming).type === "reload")
      ) {
        const ui = JSON.parse(
          sessionStorage.getItem("plateplan.navigation") ?? "{}",
        );
        if (ui?.date === saved) {
          if ([0, 1, 2, 3].includes(ui.tab)) go(ui.tab);
          shop(ui.cart !== false);
          track(ui.consumed === true);
          view(ui.weekly === true);
        }
        const value = new Date(saved + "T12:00:00");
        if (Number.isFinite(value.getTime())) {
          const i = (value.getDay() + 6) % 7;
          start(offsetDate(value, -i));
          choose(i);
        }
      }
    } catch {}
    const actual = dateKey(new Date());
    clock(actual);
    try {
      const raw = localStorage.getItem(key);

      const restored: Data = { ...empty, ...(raw ? JSON.parse(raw) : {}) };
      // A choice made on the introduction page also applies on first setup.
      // Existing profiles and imported backups keep their own saved language.
      if (
        restored.pt === undefined &&
        localStorage.getItem("mealmate.language") === "pt"
      )
        restored.pt = true;
      loadCustomMeals(restored.custom ?? []);
      if (restored.profile) restored.profile = restoreFields(restored.profile);
      if (restored.draft)
        restored.draft = {
          fields: restoreFields(
            restored.draft.fields,
            restored.profile ?? blankProfile,
          ),
          raw: restored.draft.raw ?? {},
        };
      if (
        raw === null ||
        (restored.onboarding ?? (!restored.profile && !!restored.draft))
      ) {
        restored.onboarding = true;
        firstVisit(true);
        show("profile");
      }
      if (!restored.calendar) {
        restored.calendar = migrate(
          date,
          {
            ...demo,
            ...restored.profile,
            repeat: restored.profile?.repeat ?? !!restored.sampleRepeat,
          },
          restored.swaps,
          actual,
          !!raw,
        );
        set(restored);
      } else render(restored);
    } catch {
      protectedStorage.current = true;
      render({
        ...empty,
        calendar: {},
        onboarding: true,
      });
      firstVisit(true);
      show("profile");
      warn(true);
    }

    const timer = setInterval(() => clock(dateKey(new Date())), 30000);
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator)
      navigator.serviceWorker
        .register("/sw.js", { updateViaCache: "none" })
        .then(() => navigator.serviceWorker.ready)
        .then(() => {
          cache(true);
          // Warm the lazy reader through the controlling worker so it can be used offline.
          const warmScanner = () => {
            void import("@zxing/browser").catch(() => {});
          };
          if (navigator.serviceWorker.controller) warmScanner();
          else
            navigator.serviceWorker.addEventListener(
              "controllerchange",
              warmScanner,
              { once: true },
            );
        })
        .catch(() => cache(false));
    window.addEventListener("storage", resetOtherTab);
    return () => {
      clearInterval(timer);
      window.removeEventListener("storage", resetOtherTab);
    };
  }, []);
  // Synchronous writes also cover closing the tab before the next effect.
  function set(next: Data, confirm = false) {
    if (protectedStorage.current) {
      render(next);
      warn(true);
      return true;
    }
    try {
      localStorage.setItem(key, JSON.stringify(next));
      if (next.pt !== data.pt && typeof next.pt === "boolean") {
        try {
          localStorage.setItem("mealmate.language", next.pt ? "pt" : "en");
        } catch {}
      }
      warn(false);
    } catch {
      warn(true);
      if (confirm) return false;
    }
    render(next);
    return true;
  }
  const { profile, favs } = data;
  const preferences = {
    risk: healthAnswer(
      profile?.risk,
      data.preferences?.risk,
      !profile && !data.preferences ? data.draft?.fields.risk : undefined,
    ),
    preferredFoods: data.preferences?.preferredFoods ?? profile?.preferredFoods,
    allergies: data.preferences?.allergies,
    avoid:
      data.preferences?.avoid ??
      profile?.avoid ??
      data.draft?.fields.avoid ??
      [],
    likes:
      data.preferences?.likes ??
      profile?.likes ??
      data.draft?.fields.likes ??
      [],
  };
  const filtered = { ...preferences, avoid: exclusions(preferences) };
  const x: Profile = profile
    ? { ...demo, ...profile, ...filtered }
    : {
        ...demo,
        ...data.food,
        ...filtered,
        weekly: data.weekly,
        counts: data.counts,
        snackCounts: data.snackCounts,
        count: data.weekly ? Math.floor(data.weekly / 7) : demo.count,
        repeat: data.sampleRepeat ?? false,
      };
  const alerts = useAlerts(key, data.calendar, data.alertsPaused);
  const calendar = data.calendar ?? {};
  function applyProfile(profile: Profile, imperial: boolean, editing = false) {
    set({
      ...data,
      imperial,
      draft: undefined,
      onboarding: welcome && editing,
      preferences: { ...preferences, risk: profile.risk },
      weekly: profile.weekly,
      counts: profile.counts,
      snackCounts: profile.snackCounts,
      calendar: revise(
        calendar,
        { ...demo, ...profile, avoid: filtered.avoid },
        today,
      ),
      profile: { ...demo, ...profile, repeat: false },
      swaps:
        profile.count === x.count
          ? Object.fromEntries(
              Object.entries(data.swaps).filter(([, id]) =>
                compatible(id, profile.diet, filtered.avoid),
              ),
            )
          : {},
    });
  }
  const date = (n: number) => offsetDate(monday, n);
  const keys = dates.map((_, i) => dateKey(date(i)));
  useEffect(() => {
    if (today)
      try {
        sessionStorage.setItem("plateplan.view", keys[d]);
        sessionStorage.setItem(
          "plateplan.navigation",
          JSON.stringify({
            date: keys[d],
            tab: requestedTab < 0 ? 0 : requestedTab,
            cart,
            weekly,
            consumed,
          }),
        );
      } catch {}
  }, [monday, d, today, requestedTab, cart, weekly, consumed]);
  const plans = keys.map((k) => calendar[k] ?? emptyDay(x, k));
  const calculation = calculate(x);
  const status = adjustmentStatus(profile, x);
  const blocked = !!calculation.error;
  const complete = status !== "missing";
  const target = dayTarget(
    plans[d].target,
    calculation.target,
    keys[d] < today,
  );
  const selected = { ...plans[d], target };
  const { meals } = selected;
  const adjusting = ["adjust", "suggest", "snack"].includes(modal);
  const review = adjusting && !complete && !blocked;
  const profileLayout = ["settings", "identity", "profile"].includes(modal);
  const lastLayout = useRef(false);
  useLayoutEffect(() => {
    if (modal) lastLayout.current = profileLayout || review;
  }, [modal, profileLayout, review]);
  function requestAdjustment(action: string) {
    show(action);
  }
  function saveAdjustment(plan: Schedule) {
    if (
      !blocked &&
      set(
        {
          ...data,
          calendar: {
            ...calendar,
            [keys[d]]: { ...plan, target },
          },
        },
        !fail,
      )
    ) {
      track(false);
      show("");
    }
  }
  const tab = requestedTab === -1 ? 0 : requestedTab;
  const sectionTitle =
    tab === 0
      ? weekly
        ? pt
          ? "Plano semanal"
          : "Week plan"
        : pt
          ? "Plano do dia"
          : "Day plan"
      : tab === 3
        ? cart
          ? pt
            ? "Lista de compras"
            : "Shopping list"
          : pt
            ? "Preparo"
            : "Meal prep"
        : nav[tab];
  const planned = sum(meals);
  const eaten = sum(meals.filter((m) => m.eaten));
  const totals = consumed ? eaten : planned;
  const hasTarget =
    complete && !blocked && target.every((v) => Number.isFinite(v) && v > 0);
  const gaps = macros.slice(1).map((name, i) => ({
    name,
    gap: Math.round(target[i + 1]) - Math.round(totals[i + 1]),
  }));
  const canSnack =
    hasTarget &&
    target[0] - planned[0] >= 60 &&
    snackSlots(selected).length > 0;
  const delta = Math.round(totals[0]) - Math.round(target[0]);
  const filled = meals.filter((meal) => meal.id >= 0).length;
  const planProgress = consumed
    ? (planned[0] ? Math.round(100 * eaten[0] / planned[0]) : 0)
    : (meals.length ? Math.round(100 * filled / meals.length) : 0);
  const progress = (i: number) =>
    !hasTarget
      ? i === 0
        ? planProgress
        : totals[0]
          ? Math.round((100 * totals[i] * (i === 3 ? 9 : 4)) / totals[0])
          : 0
      : Math.round((100 * totals[i]) / target[i]);
  const short = (n: number) =>
    date(n)
      .toLocaleDateString(locale, { day: "numeric", month: "short" })
      .replace(" de ", " ")
      .replace(".", "");
  const jump = (n: number) => {
    if (n) start(offsetDate(monday, n * 7));
    else {
      const now = new Date(),
        index = (now.getDay() + 6) % 7;
      start(offsetDate(now, -index));
      choose(index);
      clock(dateKey(now));
    }
  };
  function update(plan: Schedule, day = d) {
    set({ ...data, calendar: { ...calendar, [keys[day]]: plan } });
  }
  function eat(i: number, day = d) {
    update(
      {
        ...plans[day],
        meals: plans[day].meals.map((m) =>
          m.i === i ? { ...m, eaten: !m.eaten } : m,
        ),
      },
      day,
    );
  }
  function remove(i: number, day = d) {
    update(editMeal(plans[day], i, -1), day);
    show("");
  }
  const scope = weekly
    ? plans.map((_, i) => i).filter((i) => keys[i] >= today)
    : keys[d] >= today
      ? [d]
      : [];
  const scopeKey = scope.map((n) => keys[n]).join();
  const incomplete =
    attempt?.calendar === calendar &&
    attempt.scope === scopeKey &&
    scope.some((n) => plans[n].meals.some((m) => m.id < 0));
  const hasOpen = scope.some(
    (n) =>
      plans[n].meals.some((m) => m.id < 0) || staleSuggestions(plans[n], x),
  );
  useEffect(() => {
    if (!guideFill || modal || weekly || requestedTab > 0) return;
    const timer = window.setTimeout(() => {
      const button = document.querySelector<HTMLButtonElement>(".daily-card .fill");
      button?.focus({ preventScroll: true });
      button?.scrollIntoView({ block: "center", behavior: "instant" });
    }, 220);
    return () => window.clearTimeout(timer);
  }, [guideFill, modal, weekly, requestedTab]);
  const [onlySuggestions, setOnlySuggestions] = useState(false);
  const visibleDays = weekly ? plans.map((_, n) => n) : [d];
  const removable = visibleDays.flatMap((n) =>
    plans[n].meals.filter((m) => m.id >= 0 && !m.eaten),
  );
  const automatic = removable.filter((m) => !m.manual).length;
  const [clearSelection, selectClearDays] = useState<string[]>([]);

  const clearRows = visibleDays.flatMap((n) => {
    const items = plans[n].meals.filter((m) => m.id >= 0 && !m.eaten);
    return (weekly ? [items] : items.map((m) => [m])).map((group) => {
      const manual = group.filter((m) => m.manual).length;
      const suggested = group.length - manual;
      const slot = group[0]?.i;
      return {
        n,
        slot,
        id: weekly ? keys[n] : String(slot),
        manual,
        suggested,
        count: suggested + (onlySuggestions ? 0 : manual),
        meal: group[0],
      };
    });
  });
  const selectedRows = clearRows.filter(
    (r) => r.count && clearSelection.includes(r.id),
  );
  const clearCount = selectedRows.reduce((sum, r) => sum + r.count, 0);
  const allChecked = clearRows.every(
    (r) => !r.count || clearSelection.includes(r.id),
  );
  const clearLabel = weekly
    ? pt
      ? "Limpar semana"
      : "Clear week"
    : pt
      ? "Limpar dia"
      : "Clear day";
  const fillLabel = pt ? "Preencher" : "Fill for me";
  const period = weekly ? short(0) + " – " + short(6) : short(d);
  const favoritesAvailable = favs.some((id) => compatible(id, x.diet, x.avoid));
  function clearPeriod() {
    const next = { ...calendar };
    if (!clearCount) return;
    for (const n of visibleDays)
      if (next[keys[n]] && selectedRows.some((r) => r.n === n))
        next[keys[n]] = clearMeals(
          next[keys[n]],
          onlySuggestions,
          weekly ? undefined : selectedRows.map((r) => r.slot),
        );
    set({ ...data, calendar: next });
    recordFill(undefined);
    show("");
  }
  function fill(mode: FillMode) {
    const next = { ...calendar };
    const usage = new Map<number, number>();
    const count = (plan: Schedule, by: number) => {
      for (const m of plan.meals)
        if (m.id >= 0) usage.set(m.id, (usage.get(m.id) ?? 0) + by);
    };
    plans.forEach((plan) => count(plan, 1));
    const rotation = Math.floor(Math.random() * 23);
    for (const n of scope) {
      count(plans[n], -1);
      const seed = Math.floor(
        Date.UTC(date(n).getFullYear(), date(n).getMonth(), date(n).getDate()) /
          86400000,
      );
      next[keys[n]] = fillPlan(plans[n], x, favs, seed + rotation, mode, usage);
      count(next[keys[n]], 1);
    }
    recordFill({ calendar: next, scope: scopeKey });
    set({ ...data, calendar: next });
    show("");
  }
  const toggleFav = (id: number) =>
    set({
      ...data,
      favs: favs.includes(id) ? favs.filter((v) => v !== id) : [...favs, id],
    });
  const favorite = (id: number) => (
    <ActionButton
      className="icon favorite-heart"
      aria-label={t("Favoritar ") + t(recipes[id].title)}
      aria-pressed={favs.includes(id)}
      onClick={() => toggleFav(id)}
    >
      <Heart size={19} fill={favs.includes(id) ? "#ed795f" : "none"} />
    </ActionButton>
  );
  const addedSlot = useRef<number | null>(null);
  function revealAddedMeal(event: Event) {
    const added = addedSlot.current;
    addedSlot.current = null;
    if (added === null || fail) return;
    const row = document.querySelector<HTMLElement>(`.meal-list article[data-order="${added}"]`);
    const button = row?.querySelector<HTMLButtonElement>("button.meal");
    if (!row || !button) return;
    event.preventDefault();
    button.focus({ preventScroll: true });
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    row.scrollIntoView({ block: "center", behavior: reduced ? "instant" : "smooth" });
    const glow = {
      backgroundColor: "color-mix(in srgb, var(--accent-text, var(--accent)) 15%, var(--surface, white))",
      boxShadow: "inset 0 0 0 2px var(--accent-text, var(--accent)), 0 0 12px #39c89366",
    };
    row.animate(reduced ? [glow, glow] : [{}, glow, glow, {}], {
      duration: reduced ? 1500 : 1900,
      easing: "ease-in-out",
    });
  }
  const extra = extraSlot(selected);
  const meal = meals.find((m) => m.i === slot);
  const eatenLabel = meal?.eaten
    ? (pt ? "Desmarcar" : "Undo eaten")
    : (pt ? "Consumido" : "Mark eaten");
  const timing = meal && (
    <Timing
      alerts={alerts}
      paused={!!data.alertsPaused}
      key={keys[d] + meal.i}
      date={keys[d]}
      pt={pt}
      meal={meal}
      save={(time, remind) =>
        update({
          ...selected,
          meals: meals.map((m) =>
            m.i === meal.i ? { ...m, time, remind } : m,
          ),
        })
      }
    />
  );
  const yieldCount = data.custom?.[item - firstCustomId]?.servings ?? 1;
  const r = recipes[item],
    ingredients = meal?.ingredients ?? r.ingredients;
  const detail = (id: number, i = -1) => {
    swap(i);
    select(id);
    show("recipe");
  };
  const customiseLabel = pt ? "Personalizar refeição" : "Customise meal";
  function startCopy(id: number, portion: Record<string, number>) {
    customise({
      title: t(recipes[id].title).slice(0, 100),
      diet: x.diet,
      items: copyPortion(data.custom ?? [], portion),
    });
  }
  function saveRecipe(recipe: CustomMeal, addToDay = false, copy = false) {
    const previous = data.custom ?? [];
    const custom = [...previous, recipe];
    if (protectedStorage.current || !validCustomMeals(custom)) return false;
    if (!addToDay) {
      if (!set({ ...data, custom }, true)) return false;
      loadCustomMeals(custom);
      return true;
    }
    if (copy ? meal?.eaten || (!meal && slot !== extra) : extra === undefined || slot !== extra || meal) return false;
    // Register the new ID for portion calculation, then persist the plan and recipe together.
    loadCustomMeals(custom);
    const id = firstCustomId + previous.length;
    const next = !compatible(id, x.diet, x.avoid) ? selected
      : !copy ? withRecipe(id)
      : meal ? editMeal(selected, slot, id, true) : addExtra(selected, id, x, false);
    if (
      next === selected ||
      !set(
        { ...data, custom, calendar: { ...calendar, [keys[d]]: next } },
        true,
      )
    ) {
      loadCustomMeals(previous);
      return false;
    }
    if (!weekly && tab === 0) addedSlot.current = slot;
    if (copy) customise(null);
    show("");
    return true;
  }
  function withRecipe(id: number) {
    return slot === extra && !meal
      ? addExtra(selected, id, x, !!hasTarget)
      : editMeal(selected, slot, id, !!blocked);
  }
  function apply(id: number) {
    if (
      (!meal && slot !== extra) ||
      meal?.eaten ||
      !compatible(id, x.diet, x.avoid)
    )
      return;
    const next = withRecipe(id);
    if (next !== selected && !weekly && tab === 0 && (!meal || meal.id < 0))
      addedSlot.current = slot;
    update(next);
    show("");
  }
  function mealActions(m: (typeof meals)[number], day = d, cell = false) {
    const favorite = favs.includes(m.id);
    const futureHint = keys[day] > today
      ? pt ? "Você pode marcar como consumido a partir do dia da refeição."
           : "You can mark this as eaten on the day of the meal or later."
      : undefined;
    const actions = [
      {
        key: "eaten",
        label: m.eaten
          ? pt
            ? "Desmarcar consumo"
            : "Undo eaten"
          : pt
            ? "Marcar consumido"
            : "Mark eaten",
        icon: <Check size={17} />,
        disabled: keys[day] > today,
        pressed: !!m.eaten,
        run: () => eat(m.i, day),
      },
      {
        key: "fav-action",
        label: favorite
          ? pt
            ? "Retirar dos favoritos"
            : "Unfavorite"
          : pt
            ? "Favoritar"
            : "Favorite",
        icon: <Heart size={17} fill={favorite ? "currentColor" : "none"} />,
        pressed: favorite,
        run: () => toggleFav(m.id),
      },
      {
        key: "switch-meal",
        label: pt ? "Trocar prato" : "Swap meal",
        icon: <ArrowRightLeft size={17} />,
        disabled: !!m.eaten,
        run: () => {
          choose(day);
          swap(m.i);
          show("swap");
        },
      },
      {
        key: "reorder-meal",
        label: pt ? "Reordenar" : "Reorder",
        icon: <ArrowUpDown size={17} />,
        disabled:
          !!m.eaten ||
          keys[day] < today ||
          !plans[day].meals.some((other) => other.i !== m.i && !other.eaten),
        run: () => {
          choose(day);
          swap(m.i);
          show("reorder");
        },
      },
      {
        key: "duplicate-meal",
        label: pt ? "Duplicar refeição" : "Duplicate meal",
        icon: <Copy size={17} />,
        disabled:
          !compatible(m.id, x.diet, x.avoid) ||
          (extraSlot(plans[day]) === undefined &&
            plans[day].meals.every((item) => item.id >= 0)),
        run: () => update(duplicateMeal(plans[day], m.i), day),
      },
      {
        key: "discard",
        label: pt ? "Remover" : "Remove",
        icon: <Trash2 size={17} />,
        disabled: !!m.eaten,
        run: () => remove(m.i, day),
      },
    ];
    const list = plans[day].meals;
    const index = list.indexOf(m);
    const moves = [
      {key:"move-up", label:pt?"Mover para cima":"Move up", icon:<ArrowUp size={17}/>, to:index-1},
      {key:"move-down", label:pt?"Mover para baixo":"Move down", icon:<ArrowDown size={17}/>, to:index+1},
      {key:"move-top", label:pt?"Mover para o início":"Move to top", icon:<ArrowUpToLine size={17}/>, to:0},
      {key:"move-bottom", label:pt?"Mover para o fim":"Move to bottom", icon:<ArrowDownToLine size={17}/>, to:list.length-1},
    ].map(a=>({...a,disabled:!list[a.to]||index===a.to,run:()=>{
      update(moveSlot(plans[day],m.i,list[a.to].i),day);
      requestAnimationFrame(()=>document.querySelector('article[data-order="'+m.i+'"]')?.scrollIntoView({block:"nearest"}));
    }}));
    const copyAction = {
      key: "customise", label: customiseLabel, icon: <Pencil size={17} />,
      disabled: !!m.eaten,
      run: () => {
        choose(day);
        swap(m.i);
        startCopy(m.id, m.ingredients);
      },
    };
    const menuActions = weekly ? actions : actions.flatMap<(typeof actions)[number] | (typeof moves)[number]>(
      a=> a.key==="reorder-meal" ? moves : a.key === "switch-meal" ? [a, copyAction] : [a]
    );
    const buttons = (
      cell
        ? actions.filter((a) => a.key !== "eaten" && a.key !== "reorder-meal")
        : actions.filter(a => weekly || a.key !== "reorder-meal")
    ).map((a) => (
      <ActionButton
        key={a.key}
        className={a.key === "fav-action" ? "fav-action favorite-heart" : a.key}
        data-hint={a.key === "eaten" ? futureHint ?? "" : ""}
        aria-label={a.label}
        aria-description={a.key === "eaten" ? futureHint : undefined}
        aria-disabled={a.key === "eaten" && a.disabled || undefined}
        disabled={a.key !== "eaten" && a.disabled}
        aria-pressed={a.pressed}
        onClick={a.disabled ? undefined : a.run}
      >
        {a.icon}
      </ActionButton>
    ));
    if (cell)
      return (
        <div className="cell-actions" role="group" aria-label={t(labels[m.i])}>
          {buttons}
        </div>
      );
    return (
      <>
        <div role="group" className="row-actions" aria-label={t(labels[m.i])}>
          {!weekly && moves.slice(0, 2).map(action => (
            <ActionButton key={action.key} className={action.key}
              data-hint="" aria-label={action.label}
              disabled={action.disabled} onClick={action.run}>
              {action.icon}
            </ActionButton>
          ))}
          {buttons}
        </div>
        <Menu.Root modal={false}>
          <Menu.Trigger
            className="more-meal"
            data-hint={pt ? "Mais opções" : "More options"}
            aria-label={(pt ? "Opções" : "Options") + " · " + t(labels[m.i])}
          >
            <Ellipsis size={16} />
          </Menu.Trigger>
          <Menu.Portal>
            <Menu.Content
              className="meal-menu"
              align="end"
              sideOffset={4}
              collisionPadding={12}
            >
              {menuActions.map((a) => (
                <Menu.Item
                  key={a.key}
                  className={a.key}
                  disabled={a.disabled}
                  onSelect={a.run}
                >
                  {a.icon}
                  {a.label}
                  {a.key === "eaten" && futureHint && <small>{futureHint}</small>}
                </Menu.Item>
              ))}
            </Menu.Content>
          </Menu.Portal>
        </Menu.Root>
      </>
    );
  }
  const switcher = (
    <Segmented
      className="view-switch"
      role="group"
      aria-label={pt ? "Visualização" : "View"}
    >
      <ToggleButton aria-pressed={weekly} onClick={() => view(true)}>
        {pt ? "Semana" : "Week"}
      </ToggleButton>
      <ToggleButton aria-pressed={!weekly} onClick={() => view(false)}>
        {pt ? "Dia" : "Day"}
      </ToggleButton>
    </Segmented>
  );
  function weekStep(direction: -1 | 1) {
    const Icon = direction === -1 ? ChevronLeft : ChevronRight;
    const label =
      direction === -1
        ? pt
          ? "Semana anterior"
          : "Previous week"
        : pt
          ? "Próxima semana"
          : "Next week";
    return (
      <ActionButton
        className="week-step"
        aria-label={label}
        title={label}
        onClick={() => jump(direction)}
      >
        <Icon size={18} aria-hidden />
      </ActionButton>
    );
  }
  const todayText =
    (pt ? "Hoje" : "Today") +
    " – " +
    new Date(today + "T12:00:00").toLocaleDateString(locale, {
      day: "numeric",
      month: "short",
    });
  const summaryLabel =
    (pt ? "Resumo do dia" : "Daily summary") +
    " · " +
    dates[d] +
    " " +
    short(d);
  const [weekAction, setWeekAction] = useState("adjust");
  function macroActions(weekBar: boolean) {
    function openAction(action: string) {
      if (!weekBar) return requestAdjustment(action);
      setWeekAction(action);
      show("week-action");
    }
    return (
      <>
        {" "}
        {!blocked && (
          <>
            {(weekBar || meals.some((m) => m.id >= 0 && !m.eaten)) && (
              <>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openAction("adjust")}
                >
                  <Target size={16} aria-hidden="true" />{" "}
                  {pt ? "Bater macros" : "Hit macros"}
                </Button>
                <Button
                  variant="secondary"
                  size="sm"
                  onClick={() => openAction("suggest")}
                >
                  <ArrowRightLeft size={16} aria-hidden="true" />{" "}
                  {pt ? "Sugerir trocas" : "Suggest swaps"}
                </Button>
              </>
            )}
            <Button
              variant="secondary"
              size="sm"
              onClick={() => openAction("snack")}
            >
              <Apple size={16} aria-hidden="true" />{" "}
              {weekBar || canSnack
                ? pt
                  ? "Adicionar lanche"
                  : "Add snack"
                : pt
                  ? "Sugerir lanche"
                  : "Suggest snack"}
            </Button>
          </>
        )}
      </>
    );
  }
  const dailySummary = tab === 0 && (!weekly || modal === "daily-summary") && (
    <section className="summary">
      <div className="spread">
        <Segmented
          fullWidth
          className="total-switch"
          aria-label={pt ? "Totais" : "Totals"}
        >
          <ToggleButton aria-pressed={!consumed} onClick={() => track(false)}>
            {pt ? "Planejado" : "Planned"}
          </ToggleButton>
          <ToggleButton aria-pressed={consumed} onClick={() => track(true)}>
            {pt ? "Consumido" : "Eaten"}
          </ToggleButton>
        </Segmented>
      </div>
      <div className="energy">
        <div
          className="ring"
          style={
            {
              "--progress": Math.max(0, Math.min(100, progress(0))) + "%",
            } as React.CSSProperties
          }
        >
          <div>
            {hasTarget && <Flame size={24} />}
            <span className="percentage" data-long={progress(0) >= 1000}>
              {progress(0)}%
            </span>
            <small>
              {hasTarget ? (
                pt ? (
                  "da meta"
                ) : (
                  "of target"
                )
              ) : !consumed ? (
                <>
                  {filled} / {meals.length}
                  <br />
                  {pt ? "no plano" : "planned"}
                </>
              ) : pt ? (
                <>
                  consumido
                  <br />
                  do plano
                </>
              ) : (
                <>
                  of plan
                  <br />
                  eaten
                </>
              )}
            </small>
          </div>
        </div>
        <dl className="energy-copy">
          <div className="daily-target">
            <dt>{pt ? "Meta diária" : "Daily target"}</dt>
            <dd>{hasTarget ? <>{round(target[0])} kcal</> : "—"}</dd>
          </div>
          {[planned, eaten].map((values, index) => (
            <div key={index} data-selected={values === totals}>
              <dt>
                {index === 0
                  ? pt
                    ? "Planejado"
                    : "Planned"
                  : pt
                    ? "Consumido"
                    : "Eaten"}
              </dt>
              <dd className={values === totals ? "energy-number" : undefined}>
                <b>{round(values[0])}</b> kcal
              </dd>
            </div>
          ))}
        </dl>
      </div>
      <div className="calorie-balance" aria-live="polite">
        {hasTarget ? (
          <>
            <span>
              {consumed
                ? pt
                  ? "Consumido"
                  : "Eaten"
                : pt
                  ? "Planejado"
                  : "Planned"}
            </span>
            <strong>
              {delta === 0
                ? pt
                  ? "Meta atingida"
                  : "Target reached"
                : round(Math.abs(delta)) +
                  " kcal " +
                  (delta > 0
                    ? pt
                      ? "acima da meta"
                      : "over target"
                    : consumed
                      ? pt
                        ? "para consumir"
                        : "left to eat"
                      : pt
                        ? "para planejar"
                        : "left to plan")}
            </strong>
          </>
        ) : (
          <div
            className={blocked ? "target-help manual-notice" : "target-help"}
          >
            {blocked && (
              <p>
                {explainLimit(x, pt)}{" "}
                {pt
                  ? "Use + para planejar manualmente."
                  : "Use + to plan manually."}
              </p>
            )}
            <button
              type="button"
              onClick={() => show(x.risk !== 0 ? "settings" : "profile")}
            >
              {x.risk !== 0
                ? settingsLabel
                : data.draft
                  ? pt
                    ? "Revisar e salvar rascunho"
                    : "Review and save draft"
                  : complete
                    ? pt
                      ? "Revisar perfil"
                      : "Review profile"
                    : pt
                      ? "Complete o perfil para estimar a meta"
                      : "Complete profile to estimate your target"}
            </button>
          </div>
        )}
      </div>
      {inMacroOrder(macros.slice(1), (a, i) => (
        <div className={"macro color" + i} key={a}>
          <div className="spread">
            <span>{a}</span>
            <span>
              <b>{round(totals[i + 1])}</b>
              {hasTarget && " / " + round(target[i + 1])} g{" "}
              <em>{progress(i + 1)}%</em>
            </span>
          </div>
          <div
            className="track"
            role="img"
            aria-label={a + " · " + progress(i + 1) + "%"}
          >
            <div
              style={{
                width: Math.min(100, progress(i + 1)) + "%",
              }}
            />
          </div>
        </div>
      ))}
      <div className="macro-comparison">
        <AccordionRow
          label={
            !hasTarget
              ? pt
                ? "Entenda os macros"
                : "Understanding macros"
              : consumed
                ? pt
                  ? "Consumo em relação à meta"
                  : "Eaten vs target"
                : pt
                  ? "Plano em relação à meta"
                  : "Plan vs target"
          }
        >
          {hasTarget && (
            <div className="macro-gaps">
              {gaps.map(({ name, gap }) => (
                <span key={name}>
                  <span>{name}</span>
                  <b>
                    {gap === 0
                      ? pt
                        ? "Na meta"
                        : "On target"
                      : Math.abs(gap) +
                        " g " +
                        (gap > 0
                          ? pt
                            ? "abaixo"
                            : "below"
                          : pt
                            ? "acima"
                            : "above")}
                  </b>
                </span>
              ))}
            </div>
          )}
          <div className="macro-help">
            <p>
              {pt
                ? "Macros são proteínas, carboidratos e gorduras. As metas são estimativas."
                : "Macros are protein, carbs and fat. Targets are estimates."}
            </p>
            <p>
              {planHint(
                { ...selected, target },
                pt,
                !!hasTarget,
                consumed,
                keys[d] > today,
              )}
            </p>
          </div>
        </AccordionRow>
      </div>
      <div className="summary-footer">
        {" "}
        <div className="adjustments">
          {macroActions(false)}
          {meals.every((m) => m.id < 0) && (
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                swap(meals[0].i);
                show("swap");
              }}
            >
              <Plus size={16} aria-hidden="true" />{" "}
              {pt ? "Escolher refeições" : "Choose meals"}
            </Button>
          )}
        </div>
        <button
          type="button"
          className="spread burn"
          onClick={() => show("profile")}
          aria-label={
            (pt ? "Perfil nutricional" : "Nutrition profile") +
            " · " +
            t("Gasto estimado")
          }
        >
          <span>{t("Gasto estimado")}</span>
          <b>
            {profile &&
            [
              profile.age,
              profile.weight,
              profile.height,
              profile.activity,
            ].every((v) => Number.isFinite(v) && v > 0) &&
            [0, 1].includes(profile.sex)
              ? round(calculate(x).tdee) + t(" kcal/dia")
              : pt
                ? "Completar perfil"
                : "Complete profile"}
          </b>
        </button>
        {profile && !blocked && (
          <button
            type="button"
            className="summary-goal"
            onClick={() => show("profile")}
          >
            <span>
              <b>
                {
                  [t("Perder peso"), t("Manter peso"), t("Ganhar peso")][
                    x.goal + 1
                  ]
                }
              </b>
              <small>
                {summaryCounts(meals, pt) + " · " + diets[x.diet][+pt]}
              </small>
            </span>
          </button>
        )}
      </div>{" "}
    </section>
  );
  const toolbar = (
    <div className="spread toolbar">
      <div className="calnav">
        {weekStep(-1)}
        <DateButton
          className="date-select"
          aria-label={
            (weekly
              ? pt
                ? "Escolher semana"
                : "Choose week"
              : pt
                ? "Escolher dia"
                : "Choose day") +
            " · " +
            keys[d]
          }
          onClick={() => show("picker")}
        >
          <CalendarDays size={18} aria-hidden />
          <b className="long-range">
            {date(0).getFullYear() === date(6).getFullYear()
              ? [short(0), short(6)].join(" – ") + " · " + date(6).getFullYear()
              : [0, 6]
                  .map((n) => short(n) + " " + date(n).getFullYear())
                  .join(" – ")}
          </b>
          <b className="short-range">
            {[0, 6]
              .map((n) =>
                date(n).toLocaleDateString(locale, {
                  day: "2-digit",
                  month: "2-digit",
                }),
              )
              .join(" – ")}
          </b>
        </DateButton>
        {weekStep(1)}
        <Button
          variant={keys[d] === today ? "secondary" : "ghost"}
          className="today"
          aria-label={todayText}
          title={todayText}
          onClick={() => jump(0)}
        >
          <CalendarCheck aria-hidden />
          <span>{todayText}</span>
          <span className="today-short">{pt ? "Hoje" : "Today"}</span>
        </Button>
      </div>
      <div className="plan-modes">
        <Button
          variant="ghost"
          className="week-summary-trigger"
          data-week={weekly}
          aria-label={summaryLabel}
          aria-haspopup="dialog"
          onClick={() => show("daily-summary")}
        >
          <ChartPie size={18} aria-hidden />
          <span className="summary-short" aria-hidden>
            {pt ? "Gráfico" : "Chart"}
          </span>
          <span role="tooltip">{summaryLabel}</span>
        </Button>
        <div className="modebar">{switcher}</div>
      </div>
    </div>
  );
  const clearAction = removable.length > 0 && (
    <Button
      variant="ghost"
      size="plan"
      className="bulk-clear"
      aria-label={clearLabel}
      title={clearLabel}
      onClick={() => {
        selectClearDays(clearRows.map((r) => r.id));
        setOnlySuggestions(false);
        show("clear");
      }}
    >
      <Trash2 size={15} aria-hidden />
      <span>{clearLabel}</span>
    </Button>
  );
  const bulkActions = (
    <>
      {!weekly && clearAction}
      {!blocked && hasOpen && (
        <Button size="plan" className="fill"
          data-guide={guideFill && !weekly && keys[d] === today || undefined}
          onClick={() => { highlightFill(false); show("fill"); }}>
          <Sparkles size={14} />
          {fillLabel}
        </Button>
      )}
      {weekly && clearAction}
    </>
  );
  return (
    <>
      <header>
        <div className="wrap">
          <button
            className="logo"
            data-long={sectionTitle.length > 12}
            aria-label={
              sectionTitle +
              " · MealMate · " +
              (pt ? "Voltar ao meu plano" : "Return to My plan")
            }
            onClick={() => {
              window.scrollTo(0, 0);
              go(0);
            }}
          >
            <img src="/icon.svg?heart=2" width="40" alt="" />
            <span className="app-name">MealMate</span>
            <span className="section-name" aria-live="polite">
              {sectionTitle}
            </span>
          </button>
          <nav aria-label={pt ? "Principal" : "Main"}>
            {[LayoutDashboard, BookOpen, Heart, ShoppingCart].map((Icon, i) => (
              <button
                key={i}
                aria-current={tab === i ? "page" : undefined}
                onClick={() => {
                  if (i === 3) shop(true);
                  if (i === 3 && tab !== 3) {
                    const week = keys[0];
                    if (
                      !selection ||
                      (selection.defaultWeek
                        ? selection.defaultWeek !== week
                        : !selection.custom)
                    ) {
                      setSelection({
                        ...selection,
                        defaultWeek: week,
                        excluded: [],
                        first: week,
                        days: [0, 1, 2, 3, 4, 5, 6],
                        freeze: selection?.freeze ?? false,
                        eaten: selection?.eaten ?? false,
                      });
                    }
                  }
                  window.scrollTo(0, 0);
                  go(i);
                }}
              >
                <span className="nav-symbol">
                  <Icon size={18} />
                </span>
                {nav[i]}
              </button>
            ))}
          </nav>
          <div className="tools">
            <button
              className="myprofile"
              aria-label={pt ? "Meu perfil" : "My Profile"}
              onClick={() => show("identity")}
            >
              <Avatar index={data.person?.avatar} photo={data.person?.photo} />
              <span className="profile-text">
                {pt ? "Meu perfil" : "My Profile"}
              </span>
            </button>
            <button
              className="settings-link"
              aria-haspopup="dialog"
              aria-label={settingsLabel}
              title={settingsLabel}
              onClick={() => show("settings")}
            >
              <Settings size={19} />
            </button>{" "}
          </div>
        </div>
      </header>
      <main className="wrap">
        {fail && (
          <p role="alert">
            {pt
              ? "Não foi possível salvar no navegador. As mudanças podem ser perdidas ao recarregar."
              : "Browser storage unavailable. Changes may be lost on reload."}
          </p>
        )}
        {tab === 0 && toolbar}
        {tab === 0 && blocked && weekly && (
          <section className="manual-notice" role="status">
            <strong>
              {pt
                ? "Planejamento manual · Preenchimento e ajustes automáticos indisponíveis"
                : "Manual planning · Auto-fill and macro adjustments unavailable"}
            </strong>
            <p>
              {explainLimit(x, pt)}{" "}
              {pt
                ? "Use + para adicionar refeições sem metas automáticas."
                : "Use + to add meals without automatic targets."}
            </p>
            <button
              type="button"
              onClick={() => show(x.risk !== 0 ? "settings" : "profile")}
            >
              {x.risk !== 0
                ? settingsLabel
                : pt
                  ? "Revisar perfil"
                  : "Review profile"}
            </button>
          </section>
        )}
        {tab === 0 && incomplete && (
          <p role="status">
            {pt
              ? "Algumas vagas ficaram abertas. Nenhuma opção atende aos filtros de alimentação e às metas restantes. Use + para escolher uma refeição ou revise as metas."
              : "Some slots stayed open. No available portion fits your food preferences and remaining targets. Use + to choose a meal or review your targets."}
          </p>
        )}
        {tab === 3 && selection ? (
          <MealPrep
            cart={cart}
            shop={shop}
            pt={pt}
            calendar={calendar}
            x={x}
            selection={selection}
            change={setSelection}
            checks={data.checks ?? {}}
            saveChecks={(checks) => set({ ...data, checks })}
          />
        ) : tab === 0 && weekly ? (
          <Week
            macroActions={blocked ? null : macroActions(true)}
            activate={choose}
            targets={
              complete && !blocked
                ? plans.map((p, i) =>
                    dayTarget(p.target, calculation.target, keys[i] < today),
                  )
                : undefined
            }
            today={today}
            showVideo={modal !== "recipe"}
            key={keys[0]}
            actions={mealActions}
            fillButton={
              <>
                <Button
                  variant="secondary"
                  size="plan"
                  className="copy-open"
                  onClick={() => show("copy")}
                >
                  <Repeat2 size={15} />
                  {t("Repetir dia")}
                </Button>
                {bulkActions}
              </>
            }
            removeEmpty={(day, slot) => {
              const next = removeVacancy(plans[day], slot);
              if (next !== plans[day]) update(next, day);
            }}
            plans={plans.map((p) => p.meals)}
            pt={pt}
            x={x}
            d={d}

            favs={favs}
            dates={dates}
            date={date}

            select={(n) => {
              choose(n);
              view(false);
              window.scrollTo(0, 0);
            }}
            open={(n, i, id) => {
              choose(n);
              if (id < 0) {
                swap(i);
                show("swap");
              } else detail(id, i);
            }}
          />
        ) : tab === 0 ? (
          <div className="columns">
            <aside>{dailySummary}</aside>
            <section className="plan">
              <div className="days">
                {dates.map((a, i) => (
                  <button
                    key={a}
                    aria-pressed={d === i}
                    aria-current={keys[i] === today ? "date" : undefined}
                    onClick={() => choose(i)}
                  >
                    {a}
                    <b>{date(i).getDate()}</b>
                    {keys[i] === today && <TodayBadge pt={pt} />}
                  </button>
                ))}
              </div>
              <div className="daily-card">
                <div className="spread">
                  <h2>{t("Refeições do dia")}</h2>
                  <div className="day-actions">
                    {extra !== undefined && (
                      <Button
                        className="add-day-meal"
                        variant="secondary"
                        size="plan"
                        aria-label={pt ? "Adicionar refeição" : "Add meal"}
                        onClick={() => { swap(extra); show("swap"); }}
                      >
                        <Plus size={15} aria-hidden />
                        {pt ? "Adicionar" : "Add meal"}
                      </Button>
                    )}
                    {keys[d] >= today && (
                      <Button
                        variant="secondary"
                        size="plan"
                        className="repeat-from"
                        aria-label={t("Repetir dia")}
                        onClick={() => show("copy")}
                      >
                        <Repeat2 size={15} />
                        <span>{t("Repetir dia")}</span>
                      </Button>
                    )}
                    {bulkActions}
                  </div>
                </div>
                <div className="meal-list" key={keys[d]}>
                  {status === "ready" &&
                    hasOpen &&
                    meals.every((m) => m.id < 0) && (
                      <p className="fill-guide">
                        {pt
                          ? "Toque em “Preencher” para sugerir refeições e porções com base no seu perfil. Depois, troque o que quiser."
                          : "Choose “Fill for me” for meals and portions based on your profile. Swap anything you like afterwards."}
                      </p>
                    )}
                  {meals.map((m) =>
                    m.id < 0 ? (
                      <MealRow key={m.i} slot={m.i} meals={meals} move={(to) => update(moveSlot(plans[d],m.i,to))}>
                        <button
                          className="add"
                          onClick={() => {
                            swap(m.i);
                            show("swap");
                          }}
                        >
                          <span aria-hidden="true" className="slot-placeholder">
                            <Plus size={20} />
                          </span>
                          <span className="slot-name">
                            {t(labels[m.i])}
                            {m.time && " · " + m.time}
                          </span>
                          {!blocked && m.aim[0] > 0 && (
                            <MealEnergy
                              value={round(m.aim[0])}
                              label={pt ? "Sugestão" : "Suggested"}
                            />
                          )}
                        </button>
                      </MealRow>
                    ) : (
                      <MealRow key={m.i} slot={m.i} meals={meals} move={(to) => update(moveSlot(plans[d],m.i,to))}>
                        <button
                          className="meal"
                          key={m.id}
                          onClick={() => detail(m.id, m.i)}
                        >
                          <Plate id={m.id} />
                          <span>
                            <small>
                              {t(labels[m.i])}
                              {m.time ? " · " + m.time : ""}
                              {m.eaten && <Check size={14} />}
                              {favs.includes(m.id) && (
                                <Heart size={12} fill="currentColor" />
                              )}
                              {alerts.active && m.remind && !m.eaten && (
                                <Bell size={11} />
                              )}
                            </small>
                            <b className="dish-title">{t(recipes[m.id].title)}</b>
                            <MacroBadges total={m.total} pt={pt} />
                          </span>
                          <MealEnergy value={round(m.total[0])} />
                        </button>
                        {mealActions(m)}
                      </MealRow>
                    ),
                  )}
                  {extra !== undefined && (
                    <Button
                      className="add-extra"
                      onClick={() => {
                        swap(extra);
                        show("swap");
                      }}
                    >
                      <Plus size={17} aria-hidden />
                      {pt ? "Adicionar refeição extra" : "Add extra meal"}
                    </Button>
                  )}
                </div>
              </div>
            </section>
          </div>
        ) : (
          <>
            {tab === 2 &&
              favs.some((id) => !compatible(id, x.diet, x.avoid)) && (
                <p className="hidden-note">
                  {pt
                    ? "Seus filtros de alimentação ocultaram alguns favoritos."
                    : "Your food preferences hide some favorites."}
                </p>
              )}
            {tab === 2 &&
            !favs.some((id) => compatible(id, x.diet, x.avoid)) ? (
              <EmptyState
                icon={<Heart size={22} />}
                title={t("Salve seus pratos preferidos")}
                description={t(
                  "Toque no coração de uma receita para encontrá-la aqui.",
                )}
              >
                <Button className="explore-recipes" onClick={() => go(1)}>{t("Explorar receitas")}</Button>
              </EmptyState>
            ) : (
              <Library
                custom={data.custom ?? []}
                create={(meal) => saveRecipe(meal)}
                likes={x.likes}
                preferredFoods={x.preferredFoods}
                avoid={x.avoid}
                add={(id) => {
                  select(id);
                  swap(-1);
                  show("schedule");
                }}
                key={tab}
                pt={pt}
                diet={x.diet}
                favorite={favorite}
                open={(id) => detail(id)}
                favs={tab === 2 ? favs : undefined}
              />
            )}
          </>
        )}
      </main>
      <ActionHints />
      <Dialog.Root open={!!draftMeal} onOpenChange={open => !open && customise(null)}>
        <Modal className="dialog create-dialog" onCloseAutoFocus={revealAddedMeal}>
          {draftMeal && <MealEditor initial={draftMeal} pt={pt} meals={data.custom ?? []}
            diet={x.diet} addToDay save={recipe => saveRecipe(recipe, true, true)} />}
        </Modal>
      </Dialog.Root>
      <Dialog.Root open={!!modal} onOpenChange={(v) => !v && dismiss()}>
        <Modal
          onCloseAutoFocus={revealAddedMeal}
          className={
            (modal ? profileLayout || review : lastLayout.current)
              ? "dialog profile-dialog"
              : "dialog"
          }
        >
          <DialogBody open={!!modal}>
            <div className="spread">
              <Dialog.Title>
                {
                  (
                    {
                      recipe: (
                        <>
                          <Plate id={item} />
                          <span>
                            {t(r.title)}
                            {meal && (
                              <small>
                                {short(d)} · {t(labels[meal.i])}
                              </small>
                            )}
                          </span>
                        </>
                      ),
                      "daily-summary": summaryLabel,
                      "week-action":
                        weekAction === "snack"
                          ? pt
                            ? "Adicionar lanche"
                            : "Add snack"
                          : weekAction === "suggest"
                            ? pt
                              ? "Sugerir trocas"
                              : "Suggest swaps"
                            : pt
                              ? "Bater macros"
                              : "Hit macros",
                      reorder: pt ? "Reordenar refeição" : "Reorder meal",
                      fill: fillLabel,
                      clear: clearLabel,
                      settings: settingsLabel,
                      swap:
                        !meal && slot === extra ? (
                          <span className="extra-title">
                            <span>
                              {pt
                                ? "Adicionar refeição extra"
                                : "Add extra meal"}
                            </span>
                            <small>
                              {pt ? "Só neste dia" : "This day only"} ·{" "}
                              {t(labels[slot])}
                            </small>
                          </span>
                        ) : meal?.id === -1 ? (
                          pt ? (
                            "Adicionar refeição"
                          ) : (
                            "Add meal"
                          )
                        ) : (
                          t("Trocar refeição")
                        ),
                      picker: weekly
                        ? pt
                          ? "Escolher semana"
                          : "Choose week"
                        : pt
                          ? "Escolher dia"
                          : "Choose day",
                      snack: pt ? "Sugerir lanche" : "Suggest snack",
                      adjust: pt ? "Bater macros" : "Hit macros",
                      suggest: pt ? "Sugerir trocas" : "Suggest swaps",
                      schedule: pt ? "Adicionar ao plano" : "Add to plan",
                      copy: t("Repetir dia"),
                      identity: pt ? "Meu perfil" : "My Profile",
                      profile: welcome || replay
                        ? (pt ? "Meu plano" : "My plan")
                        : (pt ? "Perfil nutricional" : "Nutrition profile"),

                      week: t("Minha semana"),
                    } as Record<string, React.ReactNode>
                  )[modal]
                }
              </Dialog.Title>
              {modal === "profile" && (
                <InfoButton
                  pt={pt}
                  label={
                    pt ? "Como calculamos suas metas" : "How your targets work"
                  }
                >
                  <div className="nutrition-guide">
                    <p>
                      {pt
                        ? "O perfil nutricional é opcional. Ele ajuda a planejar porções para o seu dia. As metas são estimativas para adultos de 20 a 64 anos."
                        : "Your optional nutrition profile helps you plan portions for the day. Targets are estimates for adults aged 20 to 64."}
                    </p>
                    <h3>
                      {pt
                        ? "De onde vêm as calorias?"
                        : "Where do the calories come from?"}
                    </h3>
                    <p>
                      {pt
                        ? "A fórmula de Mifflin–St Jeor usa peso, altura, idade e sexo para estimar a energia que seu corpo gasta em repouso. Multiplicamos pelo fator de atividade e aplicamos o ajuste do seu objetivo. Se o gasto for de 2.000 kcal e você escolher reduzir 10%, a meta será de 1.800 kcal."
                        : "The Mifflin–St Jeor equation uses weight, height, age and sex to estimate energy used at rest. We multiply by your activity factor and adjust for your goal. For example, a 10% reduction from 2,000 kcal gives a target of 1,800 kcal."}
                    </p>
                    <h3>
                      {pt
                        ? "Por que esses três macros?"
                        : "Why these three macros?"}
                    </h3>
                    <p>
                      {pt
                        ? "São os principais nutrientes que fornecem energia. A proteína ajuda a reparar tecidos, a gordura auxilia na absorção de vitaminas e os carboidratos fornecem energia para o dia a dia. As metas ajudam a equilibrar as porções. Você não precisa acertar cada grama, e a variedade dos alimentos também importa."
                        : "They are the main nutrients that provide energy. Protein helps repair tissue, fat helps absorb vitamins and carbs fuel everyday activities. Targets help balance portions. You don’t need to hit every gram, and food variety matters too."}
                    </p>
                    <p>
                      {pt
                        ? "Por padrão, multiplicamos seu peso pela proteína escolhida em gramas por quilo. Reservamos 25% das calorias para gordura e o restante para carboidratos. Se você definir os carboidratos ou editar o gráfico, recalculamos a divisão."
                        : "By default, we multiply your weight in kilograms by your chosen protein grams per kilogram. We allocate 25% of calories to fat and the rest to carbs. Setting a carb target or editing the chart changes this split."}
                    </p>
                    <h3>
                      {pt ? "O que o IMC não mostra?" : "What does BMI miss?"}
                    </h3>
                    <p>
                      {pt
                        ? "O IMC é o peso em quilos dividido pela altura em metros ao quadrado. Ele ajuda a verificar se as estimativas se aplicam ao seu perfil. Pessoas com o mesmo IMC podem ter proporções diferentes de músculo e gordura e condições de saúde distintas. Para avaliar sua saúde, procure um profissional."
                        : "BMI is weight in kilograms divided by height in metres squared. It helps check whether these estimates apply to you. People with the same BMI can have different amounts of muscle and fat and very different health needs. A health professional can assess the broader picture."}
                    </p>
                    <p>
                      {pt
                        ? "Alterações válidas são salvas automaticamente. Dados incompletos ficam como rascunho neste navegador. Veja Configurações → Sobre para saber mais."
                        : "Valid changes save automatically. Incomplete entries stay in this browser as a draft. See Settings → About for more details."}
                    </p>
                  </div>
                </InfoButton>
              )}
              {modal === "profile" && (welcome || replay) && (
                <Segmented className="welcome-lang" aria-label={pt ? "Idioma" : "Language"}>
                  {[false, true].map((language) => (
                    <ToggleButton
                      key={String(language)}
                      aria-label={language ? "Português" : "English"}
                      lang={language ? "pt-BR" : "en"}
                      aria-pressed={pt === language}
                      onClick={() => {
                        if (pt === language) return;
                        if (replay) editSetup({ ...replay, pt: language });
                        else set({ ...data, pt: language });
                      }}
                    >
                      <LanguageFlag pt={language} />
                      {language ? "PT" : "EN"}
                    </ToggleButton>
                  ))}
                </Segmented>
              )}
              {modal === "settings" && (
                <div className="settings-slot" ref={setSettingsSlot} />
              )}
              {(modal === "swap" || modal === "recipe") && timing}
              <CloseButton label={t("Fechar")} />
            </div>
            {modal === "daily-summary" && dailySummary}
            {modal === "reorder" && meal && meal.id >= 0 && (
              <div className="fill-choices reorder-choices">
                <div>
                  <strong>{t(recipes[meal.id].title)}</strong>
                  <p>
                    {short(d)} · {t(labels[meal.i])}
                  </p>
                </div>
                <p>
                  {pt
                    ? "Escolha onde colocar esta refeição. As porções são mantidas e os horários e lembretes ficam no lugar."
                    : "Choose a new slot. Portions stay with each meal. Times and reminders stay in place."}
                </p>
                {meals
                  .filter((other) => other.i !== meal.i)
                  .map((other) => (
                    <ChoiceButton
                      key={other.i}
                      data-destination={other.i}
                      disabled={!!other.eaten}
                      label={
                        t(labels[other.i]) +
                        (other.time ? " · " + other.time : "")
                      }
                      icon={
                        other.id >= 0 ? (
                          <Plate id={other.id} />
                        ) : (
                          <Plus size={20} aria-hidden />
                        )
                      }
                      onClick={() => {
                        update(reorderMeal(plans[d], meal.i, other.i));
                        show("");
                      }}
                    >
                      {other.id < 0
                        ? pt
                          ? "Mover para esta vaga"
                          : "Move to this empty slot"
                        : (other.eaten
                            ? pt
                              ? "Já consumida"
                              : "Already eaten"
                            : pt
                              ? "Trocar com"
                              : "Swap with") +
                          " · " +
                          t(recipes[other.id].title)}
                    </ChoiceButton>
                  ))}
                <Button variant="secondary" type="button" onClick={dismiss}>
                  {pt ? "Cancelar" : "Cancel"}
                </Button>
              </div>
            )}
            {modal === "week-action" && (
              <div className="fill-choices week-action-days">
                {weekAction === "adjust" && hasOpen && (
                  <ChoiceButton
                    label={pt ? "Completar semana" : "Complete week"}
                    icon={<Sparkles size={20} aria-hidden />}
                    onClick={() => show("fill")}
                  >
                    {pt
                      ? "Sugira as refeições que faltam a partir de hoje, mantendo suas escolhas."
                      : "Fill gaps from today onward and keep the meals you chose."}
                  </ChoiceButton>
                )}
                <p>
                  {weekAction === "snack"
                    ? pt
                      ? "Em qual dia você quer adicionar o lanche?"
                      : "Which day would you like to add a snack to?"
                    : pt
                      ? "Escolha um dia para ajustar as refeições planejadas."
                      : "Choose a day to adjust planned meals."}
                </p>
                {plans.map((plan, n) => {
                  const available =
                    weekAction === "snack" ||
                    plan.meals.some((m) => m.id >= 0 && !m.eaten);
                  return (
                    <Button
                      key={keys[n]}
                      variant="secondary"
                      disabled={!available}
                      onClick={() => {
                        choose(n);
                        requestAdjustment(weekAction);
                      }}
                    >
                      {date(n).toLocaleDateString(locale, {
                        weekday: "long",
                        day: "numeric",
                        month: "short",
                      })}
                      <span>
                        {available
                          ? round(sum(plan.meals)[0]) + " kcal"
                          : pt
                            ? "Sem ajustes"
                            : "No changes"}
                      </span>
                    </Button>
                  );
                })}
              </div>
            )}
            {modal === "fill" && (
              <div className="fill-choices">
                <p>
                  {period} ·{" "}
                  {pt
                    ? "Sua dieta, metas e preferências se aplicam às duas opções. Mantemos as refeições escolhidas por você e as já consumidas."
                    : "Both options use your diet, targets and preferences. Your own selections and eaten meals stay in place."}
                </p>
                <ChoiceButton
                  label={pt ? "Variado" : "Variety"}
                  icon={<Sparkles size={20} aria-hidden />}
                  onClick={() => fill("variety")}
                  data-fill="variety"
                >
                  {pt
                    ? "Priorizar receitas diferentes ao longo da semana."
                    : "Choose different meals across the week."}
                </ChoiceButton>
                <ChoiceButton
                  label={pt ? "Priorizar favoritos" : "Favorites first"}
                  icon={<Heart size={20} aria-hidden />}
                  data-fill="favorites"
                  onClick={() => {
                    if (favoritesAvailable) return fill("favorites");
                    show("");
                    go(1);
                    window.scrollTo(0, 0);
                  }}
                >
                  {favoritesAvailable
                    ? pt
                      ? "Preferir favoritos e completar com outras receitas compatíveis."
                      : "Use favorites first and fill gaps with compatible recipes."
                    : pt
                      ? "Abrir Receitas para favoritar opções da sua dieta. Toque no coração e volte ao plano."
                      : "Open Recipes to save favorites that fit your diet. Tap a heart, then return to your plan."}
                </ChoiceButton>
              </div>
            )}
            {modal === "clear" && (
              <div className="clear-period" data-view={weekly ? "week" : "day"} data-only={onlySuggestions}>
                <label className="clear-row clear-head">
                  <Checkbox
                    aria-label={pt ? "Selecionar tudo" : "Select all"}
                    checked={allChecked}
                    indeterminate={!allChecked && selectedRows.length > 0}
                    onChange={(e) =>
                      selectClearDays(
                        e.target.checked ? clearRows.map((r) => r.id) : [],
                      )
                    }
                  />
                  <span>{weekly ? period : (pt ? "Selecionar tudo" : "Select all")}</span>
                  {weekly ? <>
                    <span>{pt ? "Sugestões" : "Suggested"}</span>
                    <span>{pt ? "Manuais" : "Manual"}</span>
                  </> : <span>{period}</span>}
                </label>
                <div
                  className="clear-days"
                  role="group"
                  aria-label={
                    weekly
                      ? pt
                        ? "Dias para limpar"
                        : "Days to clear"
                      : pt
                        ? "Refeições para limpar"
                        : "Meals to clear"
                  }
                >
                  {clearRows.map((r) => {
                    const title = weekly
                      ? date(r.n)
                          .toLocaleDateString(locale, { weekday: "short" })
                          .replace(".", "") +
                        " · " +
                        short(r.n)
                      : t(recipes[r.meal.id].title);
                    return (
                      <label className="clear-row" key={r.id}>
                        <Checkbox
                          disabled={!r.count}
                          checked={!!r.count && clearSelection.includes(r.id)}
                          aria-label={
                            title +
                            " · " +
                            r.suggested +
                            (pt ? " sugestões, " : " suggested, ") +
                            r.manual +
                            (pt ? " manuais" : " manual")
                          }
                          onChange={(e) =>
                            selectClearDays(
                              e.target.checked
                                ? [...clearSelection, r.id]
                                : clearSelection.filter((k) => k !== r.id),
                            )
                          }
                        />
                        <span>
                          {!weekly && (
                            <small>
                              {t(labels[r.slot])} · {r.manual ? "Manual" : pt ? "Sugestão" : "Suggested"}
                            </small>
                          )}
                          {title}
                        </span>
                        {weekly && <>
                          <span>{r.suggested}</span>
                          <span>{r.manual}</span>
                        </>}
                      </label>
                    );
                  })}
                </div>
                {automatic > 0 && automatic < removable.length && (
                  <label className="clear-only">
                    <Checkbox
                      checked={onlySuggestions}
                      onChange={(e) => setOnlySuggestions(e.target.checked)}
                    />
                    {pt ? "Limpar só as sugestões" : "Clear suggestions only"}
                  </label>
                )}
                <p aria-live="polite">
                  {pt
                    ? "Refeições consumidas serão mantidas."
                    : "Eaten meals stay in place."}
                </p>
                <DialogActions>
                  <Button variant="secondary" onClick={() => show("")}>
                    {pt ? "Cancelar" : "Cancel"}
                  </Button>
                  <Button
                    className="confirm-clear"
                    variant="destructive"
                    disabled={!clearCount}
                    onClick={clearPeriod}
                  >
                    {pt ? "Remover" : "Remove"} ({clearCount})
                  </Button>
                </DialogActions>
              </div>
            )}
            {(modal === "settings" || returnSettings) && (
              <Options
                transfer={<Transfer pt={pt} data={data} />}
                pattern={x.pattern ?? 0}
                dark={appearance}
                alerts={alerts}
                paused={!!data.alertsPaused}
                slot={settingsSlot}
                editing={returnSettings}
                edit={() => {
                  returnToSettings(true);
                  show("profile");
                }}
                counts={Array.from(
                  { length: 7 },
                  (_, i) => dailyCounts(x, i).mains,
                )}
                snacks={Array.from(
                  { length: 7 },
                  (_, i) => dailyCounts(x, i).snacks,
                )}
                pt={pt}
                preferences={preferences}
                diet={x.diet}
                imperial={!!data.imperial}
                close={dismiss}
                failure={fail}
                save={(
                  prefs,
                  imperial,
                  language,
                  counts,
                  snacks,
                  alertsPaused,
                  dark,
                  diet,
                  pattern,
                ) => {
                  const resized = counts.some(
                    (n, i) =>
                      n !== dailyCounts(x, i).mains ||
                      snacks[i] !== dailyCounts(x, i).snacks,
                  );
                  const distribution = resized
                    ? makeDistribution(counts, snacks)
                    : {};
                  const changedPattern = pattern !== (x.pattern ?? 0);
                  const changedDiet = diet !== x.diet;
                  function applyFood(base: Profile) {
                    const fields = changedPattern
                      ? changePattern(base, pattern)
                      : base;
                    return {
                      ...fields,
                      ...(changedDiet ? { diet } : {}),
                      ...prefs,
                      avoid: exclusions(prefs),
                      ...distribution,
                    };
                  }
                  const configured = applyFood(x);

                  const confirmed = profile ? configured : null;
                  const draft = data.draft
                    ? {
                        ...data.draft,
                        raw: switchRaw(
                          data.draft.raw,
                          !!data.imperial,
                          imperial,
                        ),
                        fields: applyFood(data.draft.fields),
                      }
                    : undefined;
                  set({
                    ...data,
                    imperial,
                    alertsPaused,
                    dark,
                    preferences: prefs,
                    food: confirmed
                      ? undefined
                      : {
                          diet,
                          pattern,
                          carbGrams: configured.carbGrams,
                          carbChoices: configured.carbChoices,
                        },
                    weekly: configured.weekly,
                    counts: configured.counts,
                    snackCounts: configured.snackCounts,
                    pt: language,

                    profile: confirmed,
                    draft,
                    calendar:
                      resized ||
                      changedDiet ||
                      changedPattern ||
                      preferences.risk !== prefs.risk
                        ? revise(
                            calendar,
                            confirmed ?? {
                              ...configured,
                              risk: prefs.risk,
                            },
                            today,
                          )
                        : calendar,
                  });
                }}
              >
                <section className="settings-page">
                  <div className="version-card">
                    <div>
                      <h2 className="about-version">MealMate · 1.2.1</h2>
                      <div className="device-status">
                        <Check size={18} />
                        {offline
                          ? t("Disponível offline")
                          : t("Dados neste navegador")}
                        {t(" · Sem login")}
                      </div>
                    </div>
                    <div className="version-actions">
                      <Version pt={pt} />
                    </div>
                  </div>
                  <div className="intro-action">
                    <div>
                      <strong>
                        {pt
                          ? "Planeje a semana. Coma bem todo dia."
                          : "Plan once. Eat well all week."}
                      </strong>
                      <Button asChild variant="secondary">
                        <a
                          className="intro-link"
                          href={pt ? "/about?lang=pt" : "/about?lang=en"}
                          target="_blank"
                          rel="noopener noreferrer"
                        >
                          {pt ? "Conheça o MealMate" : "Explore MealMate"}
                          <ArrowUpRight size={16} aria-hidden />
                          <span className="sr-only">
                            {pt ? "Abre em nova aba" : "Opens in a new tab"}
                          </span>
                        </a>
                      </Button>
                    </div>
                    <div className="intro-preview" aria-hidden="true" />
                  </div>
                  <div className="sources">
                    <h2>{pt ? "Antes de planejar" : "Before you plan"}</h2>
                    <p>
                      {pt
                        ? "O MealMate ajuda a planejar refeições, compras e preparo. As receitas, porções e metas sugeridas não substituem a orientação de um nutricionista ou médico, nem servem para diagnóstico ou tratamento."
                        : "MealMate helps you plan meals, shopping and meal prep. Recipes, portions and targets cannot replace advice from a dietitian or doctor, diagnose a condition or guide treatment."}
                    </p>
                    <p>
                      {pt
                        ? "Calorias e macros são estimativas. Marcas, porções e modos de preparo podem alterar os valores. Se você tem alergias ou restrições, confira os rótulos e siga as orientações da sua equipe de saúde."
                        : "Calories and macros are estimates. Brands, portions and cooking methods can change the totals. If you have allergies or dietary restrictions, check labels and follow your care team’s advice."}
                    </p>
                    <h2>{pt ? "Limites do IMC" : "What BMI can tell you"}</h2>
                    <p>
                      {pt ? "O " : ""}
                      <a
                        href="https://www.cdc.gov/bmi/about/index.html"
                        target="_blank"
                        rel="noreferrer"
                      >
                        {pt ? "IMC" : "BMI"}
                      </a>
                      {pt
                        ? " relaciona peso e altura para fins de triagem. Ele não distingue gordura, músculos e ossos. Sozinho, não determina seu estado de saúde nem qual deve ser sua meta de peso."
                        : " compares weight with height for screening. It cannot distinguish fat, muscle and bone. On its own, it cannot determine your health or an appropriate weight goal."}
                    </p>
                    <h2>
                      {pt ? "Métodos e referências" : "Methods and references"}
                    </h2>
                    <Science pt={pt} />
                  </div>
                </section>
                <div className="setup-actions">
                  <Button
                    type="button"
                    variant="secondary"
                    className="repeat-setup"
                    onClick={() => {
                      editSetup(data);
                      returnToSettings(true);
                      show("profile");
                    }}
                  >
                    {pt ? "Refazer configuração inicial" : "Restart onboarding"}
                  </Button>
                  <ResetData pt={pt} />
                </div>
              </Options>
            )}
            {adjusting && !review && (
              <time className="adjust-date" dateTime={keys[d]}>
                {date(d).toLocaleDateString(locale, {
                  weekday: "long",
                  day: "numeric",
                  month: "long",
                  year: "numeric",
                })}
              </time>
            )}
            {adjusting &&
              !review &&
              (modal === "snack" ? (
                <SnackDialog
                  pt={pt}
                  x={x}
                  plan={selected}
                  target={target}
                  favs={favs}
                  close={() => show("")}
                  save={saveAdjustment}
                />
              ) : (
                <BalanceDialog
                  pt={pt}
                  x={x}
                  plan={selected}
                  target={target}
                  swap={modal === "suggest"}
                  favs={favs}
                  close={() => show("")}
                  save={saveAdjustment}
                />
              ))}
            {modal === "schedule" && (
              <AddRecipe
                id={item}
                initial={keys[d] < today ? today : keys[d]}
                x={x}
                calendar={calendar}
                blocked={!!blocked}
                today={today}
                pt={pt}
                close={() => show("")}
                save={(key, plan) => {
                  if (!compatible(item, x.diet, x.avoid) || key < today) return;
                  if (
                    !set(
                      { ...data, calendar: { ...calendar, [key]: plan } },
                      true,
                    )
                  )
                    return;
                  const value = new Date(key + "T12:00:00"),
                    index = (value.getDay() + 6) % 7;
                  start(offsetDate(value, -index));
                  choose(index);
                  view(false);
                  go(0);
                  show("");
                }}
              />
            )}
            {modal === "copy" && (
              <CopyDay
                avoid={x.avoid}
                keepPortions={!!blocked}
                calendar={calendar}
                destination={weekly ? undefined : d}
                plans={plans}
                keys={keys}
                names={dates.map((a, i) => a + " " + date(i).getDate())}
                today={today}
                pt={pt}
                diet={x.diet}
                close={() => show("")}
                confirm={(changes) => {
                  if (
                    set(
                      { ...data, calendar: { ...calendar, ...changes } },
                      true,
                    )
                  )
                    show("");
                }}
              />
            )}
            {modal === "picker" && (
              <>
                {" "}
                <Picker
                  pt={pt}
                  weekly={weekly}
                  selected={date(d)}
                  today={today}
                  pick={(value) => {
                    const i = (value.getDay() + 6) % 7;
                    start(offsetDate(value, -i));
                    choose(i);
                    show("");
                  }}
                />
                <div className="picker-shortcuts">
                  <Button
                    size="sm"
                    variant="secondary"
                    className="prev-week"
                    onClick={() => {
                      jump(-1);
                      show("");
                    }}
                  >
                    {pt ? "Semana anterior" : "Previous week"}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    className="next-week"
                    onClick={() => {
                      jump(1);
                      show("");
                    }}
                  >
                    {pt ? "Próxima semana" : "Next week"}
                  </Button>
                </div>
              </>
            )}
            {modal === "identity" && (
              <Identity
                transfer={<Transfer pt={pt} data={data} />}
                profile={profile}
                imperial={!!data.imperial}
                person={data.person ?? {}}
                pt={pt}
                failure={fail}
                close={dismiss}
                save={(person) => set({ ...data, person })}
                nutrition={() => show("profile")}
              />
            )}
            {(modal === "profile" || review) && (
              <ProfileForm
                food={(section) => (
                  <FoodPreferences
                    section={section}
                    pt={pt}
                    diet={data.draft?.fields.diet ?? x.diet}
                    prefs={preferences}
                    update={(prefs) => replay
                      ? editSetup({ ...replay, preferences: prefs })
                      : set({ ...data, preferences: prefs })
                    }
                  />
                )}
                replay={!!replay}
                skip={welcome || replay ? dismiss : undefined}
                review={review}
                health={review && x.risk !== 0}
                missing={!complete}
                pt={pt}
                fields={
                  data.draft
                    ? {
                        ...demo,
                        ...data.draft.fields,
                        ...preferences,
                        ...(review && x.risk !== 0
                          ? { risk: data.draft.fields.risk }
                          : {}),
                      }
                    : !profile
                      ? {
                          ...x,
                          ...preferences,
                          weight: 0,
                          height: 0,
                          age: 0,
                          goal: blankProfile.goal,
                          protein: blankProfile.protein,
                        }
                      : { ...x, ...preferences }
                }
                raw={data.draft?.raw ?? {}}
                imperial={!!data.imperial}
                failure={fail}
                dirty={!!data.draft}
                change={(fields, raw, imperial) => {
                  const starter =
                    !profile &&
                    (!data.draft || data.draft.raw.starter === "yes");
                  const next = starter ? starterFields(fields, raw) : fields;
                  if (replay) {
                    editSetup({
                      ...replay, imperial,
                      draft: {fields: next, raw: starter ? {...raw, starter: "yes"} : raw},
                    });
                    return;
                  }
                  if (profileIssue(next, pt, imperial)) {
                    set({
                      ...data,
                      imperial,
                      draft: {
                        fields: next,
                        raw: starter ? { ...raw, starter: "yes" } : raw,
                      },
                    });
                  } else {
                    applyProfile(next, imperial, true);
                    if (review) show("profile");
                  }
                }}
                save={(fields) => {
                  if (welcome || data.draft || !profile || (replay && replay !== stored))
                    applyProfile(fields, !!data.imperial);
                  openSavedDay();
                }}
              />
            )}

            {modal === "swap" && (
              <div data-ui="modal-scroll">
                <Swap
                  customise={id => {
                    const portion = withRecipe(id).meals.find(m => m.i === slot);
                    if (portion?.id === id) startCopy(id, portion.ingredients);
                  }}
                  manual={
                    !meal &&
                    slot === extra && (
                      <CreateMeal
                        addToDay
                        pt={pt}
                        diet={x.diet}
                        meals={data.custom ?? []}
                        save={(recipe) => saveRecipe(recipe, true)}
                      />
                    )
                  }
                  preview={(id) =>
                    withRecipe(id).meals.find((m) => m.i === slot)?.total
                  }
                  editDiet={() => {
                    show("profile");
                  }}
                  x={x}
                  pt={pt}
                  favs={favs}
                  slot={slot}
                  extra={!meal && slot === extra}
                  favorite={favorite}
                  apply={apply}
                />
              </div>
            )}
            {modal === "recipe" && (
              <>
                <div
                  className="recipe-scroll"
                  role="region"
                  aria-label={t(r.title)}
                  tabIndex={0}
                  key={item}
                >
                  <div className="intro">
                    <span>
                      <b>
                        {r.personal && yieldCount > 1
                          ? pt
                            ? "1 de " + yieldCount + " porções"
                            : "1 of " + yieldCount + " servings"
                          : meal && !blocked && !r.personal
                            ? t("1 porção ajustada")
                            : t("1 porção base")}
                      </b>
                      <small>
                        {r.personal
                          ? pt
                            ? "Minha refeição"
                            : "My meal"
                          : r.min + t(" min de preparo")}
                      </small>
                    </span>
                    <div className="quick-actions">
                      {favorite(item)}
                      {!meal && (
                        <ActionButton
                          className="schedule-add"
                          aria-label={pt ? "Adicionar ao plano" : "Add to plan"}
                          title={pt ? "Adicionar ao plano" : "Add to plan"}
                          onClick={() => show("schedule")}
                        >
                          <Plus size={16} />
                        </ActionButton>
                      )}
                      {meal && (
                        <>
                          {keys[d] <= today && (
                            <ActionButton
                              className="swap-link"
                              aria-label={eatenLabel}
                              aria-pressed={!!meal.eaten}
                              onClick={() => eat(meal.i)}
                            >
                              <Check size={15} />
                              <span>{eatenLabel}</span>
                            </ActionButton>
                          )}
                          <ActionButton
                            aria-label={pt ? "Trocar" : "Swap"}
                            title={pt ? "Trocar" : "Swap"}
                            className="swap-link"
                            disabled={meal.eaten}
                            onClick={() => show("swap")}
                          >
                            <ArrowRightLeft size={15} />
                            <span>{pt ? "Trocar" : "Swap"}</span>
                          </ActionButton>
                          <ActionButton
                            aria-label={pt ? "Remover" : "Remove"}
                            title={pt ? "Remover" : "Remove"}
                            disabled={meal.eaten}
                            className="swap-link remove"
                            tone="danger"
                            onClick={() => remove(meal.i)}
                          >
                            <Trash2 size={15} />
                            <span>{pt ? "Remover" : "Remove"}</span>
                          </ActionButton>
                        </>
                      )}
                    </div>
                  </div>
                  <table className="ingredient-table">
                    <thead>
                      <tr>
                        <th scope="col">{pt ? "Porção" : "Serving"}</th>
                        <th scope="col" data-nutrient="0">
                          kcal
                        </th>
                        {inMacroOrder(macros.slice(1), (a, i) => (
                          <th
                            scope="col"
                            data-nutrient={i + 1}
                            key={i}
                            aria-label={a + " (g)"}
                            title={a}
                          >
                            <span className="long-macro">{a}</span>
                            <span className="short-macro">
                              {["P", "C", t("G")][i]}
                            </span>{" "}
                            (g)
                          </th>
                        ))}
                      </tr>
                      {[
                        nutrients(ingredients),
                        ...(meal && !blocked ? [meal.aim] : []),
                      ].map((values, row) => (
                        <tr
                          key={row}
                          className={row ? "target-row" : "total-row"}
                        >
                          <th scope="row">
                            {row ? (pt ? "Meta" : "Target") : "Total"}
                          </th>
                          {inMacroOrder(values, (v, i) => (
                            <td key={i} data-nutrient={i}>
                              {v.toLocaleString(locale, {
                                maximumFractionDigits: i ? 1 : 0,
                              })}
                            </td>
                          ))}
                        </tr>
                      ))}
                      <tr>
                        <th scope="col">
                          <span className="ingredient-portion ingredient-headings">
                            <span>{t("Ingredientes")}</span>
                            <span>{pt ? "Medida" : "Measure"}</span>
                            <span>{pt ? "Peso" : "Weight"}</span>
                          </span>
                        </th>
                        <th scope="col" data-nutrient="0">
                          kcal
                        </th>
                        {inMacroOrder(macros.slice(1), (a, i) => (
                          <th
                            scope="col"
                            data-nutrient={i + 1}
                            key={i}
                            aria-label={a + " (g)"}
                            title={a}
                          >
                            {["P", "C", t("G")][i]} (g)
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {Object.entries(ingredients).map(([a, g]) => (
                        <tr key={a}>
                          <td>
                            <IngredientPortion
                              label={t(a)}
                              food={a}
                              grams={g}
                              pt={pt}
                            />
                          </td>
                          {inMacroOrder(nutrients({ [a]: g }), (v, i) => (
                            <td key={i} data-nutrient={i}>
                              {v.toLocaleString(locale, {
                                maximumFractionDigits: i ? 1 : 0,
                              })}
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                  <h3>{t("Preparo")}</h3>
                  <Directions id={item} pt={pt} amounts={ingredients} />
                  <p>
                    {!r.personal && catalog[item].level === 2
                      ? pt
                        ? "Use ingredientes veganos e confira os rótulos."
                        : "Use vegan ingredients and check labels."
                      : t(
                          "Pesos conforme indicado. Para frações de ovo, bata antes de pesar e cozinhe completamente. Confira os alergênicos nos rótulos.",
                        )}
                  </p>
                  <RecipeVideo
                    inlineSources={false}
                    key={item}
                    id={item}
                    pt={pt}
                    title={t(r.title)}
                  />
                </div>
                <footer className="recipe-video recipe-footer">
                  <RecipeSources id={item} pt={pt} title={t(r.title)} />
                </footer>
              </>
            )}
          </DialogBody>
        </Modal>
      </Dialog.Root>
    </>
  );
}
