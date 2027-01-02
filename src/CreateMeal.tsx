import { density } from "./measure";
import { macroLegend, macroOrder, nutrientOrder } from "./macroLegend";
import * as Dialog from "@radix-ui/react-dialog";
import { Check, Plus, Trash2, Pencil, ScanBarcode } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import {
  ActionButton,
  Modal,
  InfoButton,
  Badge,
  Button,
  Checkbox,
  CloseButton,
  ControlRow,
  ControlGroup,
  DialogActions,
  Input,
  SegmentedChoice,
  Select,
} from "./ui";
import { builtInFoods } from "./food";
import { classify, diets } from "./catalog";
import { translator } from "./i18n";
import { normalize } from "./search";
import { unitWeights } from "./shopping";
import {
  customTotals,
  perHundred,
  personalRecipe,
  validCustomMeals,
  type Component,
  type CustomMeal,
  type Product,
} from "./custom";
import { ProductLookup } from "./ProductLookup";
import "./create-meal.css";

const read = (value: string) =>
  /^\d*([.,]\d+)?$/.test(value) && value
    ? Number(value.replace(",", "."))
    : NaN;
const fields = ["kcal", "protein", "fat", "carbs"] as const;
const text = (n?: number) => (n == null ? "" : String(+n.toFixed(5)));
function LabelEditor({
  pt,
  saved,
  initial,
  add,
  close,
}: {
  pt: boolean;
  initial?: Product;
  saved: Map<string, Product>;
  add: (p: Product) => void;
  close: () => void;
}) {
  const [camera, openCamera] = useState(!initial);
  const [source, setSource] = useState<Partial<Product>>(initial ?? {});
  const [name, setName] = useState(initial?.name ?? "");
  const [serving, setServing] = useState(text(initial?.serving));
  const [basis, setBasis] = useState(false);
  const [needsWeight, promptWeight] = useState(false);
  const [values, setValues] = useState(() =>
    fields.map((k) => text(initial?.[k])),
  );
  function receive(p: Partial<Product>) {
    promptWeight(false);
    setSource(p);
    setName(p.name ?? "");
    setServing(text(p.serving));
    setBasis(false);
    setValues(fields.map((k) => text(p[k])));
  }
  const [energy, protein, fat, carbs] = values.map(read);
  const product = perHundred(
    {
      name: name.trim(),
      code: source.code,
      off: source.off,
      serving: serving ? read(serving) : undefined,
      kcal: values[0] ? energy : undefined,
      protein,
      fat,
      carbs,
    },
    basis,
  );
  const format = new Intl.NumberFormat(pt ? "pt-BR" : "en-US", {
    maximumFractionDigits: 1,
  });
  const labels = pt
    ? ["Energia", "Proteína", "Gordura", "Carboidratos"]
    : ["Energy", "Protein", "Fat", "Carbs"];
  return (
    <>
      <ControlGroup className="composer" onChange={() => openCamera(false)}>
        {!initial && (
          <ProductLookup
            camera={camera}
            open={openCamera}
            pt={pt}
            onProduct={receive}
            saved={saved}
          />
        )}
        <label>
          {pt ? "Produto e marca" : "Product and brand"}
          <Input
            maxLength={100}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
        </label>
        {product && (
          <div className="label-comparison">
            <table>
              <caption>
                {pt ? "Valores nutricionais" : "Nutrition facts"}
              </caption>
              <thead>
                <tr>
                  <th scope="col">{pt ? "Nutriente" : "Nutrient"}</th>
                  <th scope="col">100 g</th>
                  <th scope="col">
                    {pt ? "Porção" : "Serving"}
                    {product.serving
                      ? " · " + format.format(product.serving) + " g"
                      : ""}
                  </th>
                </tr>
              </thead>
              <tbody>
                {fields.map((k, i) => {
                  const value =
                    product[k] ??
                    4 * (product.protein + product.carbs) + 9 * product.fat;
                  const display = (n: number) =>
                    (k === "kcal" && product.kcal === undefined ? "≈ " : "") +
                    format.format(n) +
                    (i ? " g" : " kcal");
                  return (
                    <tr key={k} data-nutrient={[0, 1, 3, 2][i]}>
                      <th scope="row">{labels[i]}</th>
                      <td>{display(value)}</td>
                      <td>
                        {product.serving
                          ? display((value * product.serving) / 100)
                          : "—"}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
            {!product.serving && (
              <small>
                {pt
                  ? "Informe o peso da porção em gramas para comparar."
                  : "Enter the serving weight in grams to compare."}
              </small>
            )}
          </div>
        )}
        <SegmentedChoice
          label={pt ? "Valores do rótulo" : "Label values"}
          options={[
            [false, pt ? "Por 100 g" : "Per 100 g"],
            [true, pt ? "Por porção" : "Per serving"],
          ]}
          value={basis}
          onChange={(next) => {
            const weight = read(serving);
            if (weight > 0)
              setValues(
                values.map((v) =>
                  Number.isFinite(read(v))
                    ? text(read(v) * (next ? weight / 100 : 100 / weight))
                    : v,
                ),
              );
            else if (values.some(Boolean)) {
              promptWeight(true);
              return;
            }
            promptWeight(false);
            setBasis(next);
          }}
        />
        <label>
          {pt ? "Peso da porção (g)" : "Serving weight (g)"}
          {!basis && (pt ? " · opcional" : " · optional")}
          <Input
            inputMode="decimal"
            value={serving}
            onChange={(e) => {
              setServing(e.target.value);
              promptWeight(false);
            }}
          />
        </label>
        {needsWeight && (
          <small role="alert">
            {pt
              ? "Informe o peso da porção para converter os valores."
              : "Enter a serving weight to convert the values."}
          </small>
        )}
        <div className="product-numbers">
          {fields.map((k, i) => (
            <label key={k}>
              {labels[i]} ({i ? "g" : "kcal"})
              <Input
                inputMode="decimal"
                value={values[i]}
                onChange={(e) =>
                  setValues(
                    values.map((v, j) => (j === i ? e.target.value : v)),
                  )
                }
              />
            </label>
          ))}
        </div>
        {source.off && (
          <small>
            {pt ? "Dados de" : "Data from"}{" "}
            <a
              target="_blank"
              rel="noreferrer"
              href={"https://world.openfoodfacts.org/product/" + source.code}
            >
              Open Food Facts
            </a>{" "}
            · ODbL
          </small>
        )}
        {!product && values.slice(1).every(Boolean) && (
          <small role="alert">
            {pt
              ? "Confira nome, peso e valores por porção ou 100 g."
              : "Check the name, weight and values per serving or 100 g."}
          </small>
        )}
      </ControlGroup>
      <DialogActions className="product-actions">
        <Button variant="secondary" onClick={close}>
          {pt ? "Voltar" : "Back"}
        </Button>
        <Button disabled={!product} onClick={() => product && add(product)}>
          {initial
            ? pt
              ? "Atualizar"
              : "Update"
            : pt
              ? "Adicionar"
              : "Add product"}
        </Button>
      </DialogActions>
    </>
  );
}
type Row = {
  key: number;
  food: Component["food"];
  quantity: string;
  unit: string;
  exactGrams?: number;
};
const weight = (food: Row["food"]) =>
  typeof food === "string" ? unitWeights[food] : food.serving;
const nameOf = (food: Row["food"], pt: boolean) =>
  typeof food === "string" ? translator(pt)(food) : food.name;
function factor(food: Row["food"], unit: string) {
  if (unit === "kg") return 1000;
  if (unit === "piece") return weight(food) ?? 1;
  if (unit === "ml" && typeof food === "string") return density[food];
  return 1;
}
const grams = (row: Row) =>
  row.exactGrams ?? read(row.quantity) * factor(row.food, row.unit);
const normalizeFood = (s: string) =>
  normalize(s).replaceAll("yoghurt", "yogurt");

export function CreateMeal({
  addToDay = false,
  pt,
  meals,
  diet,
  save,
}: {
  pt: boolean;
  addToDay?: boolean;
  meals: CustomMeal[];
  diet: number;
  save: (meal: CustomMeal) => boolean;
}) {
  const [open, setOpen] = useState(false);
  const label = addToDay
    ? pt
      ? "Adicionar manualmente"
      : "Add manually"
    : pt
      ? "Criar refeição"
      : "Create meal";
  return (
    <Dialog.Root open={open} onOpenChange={setOpen}>
      <Dialog.Trigger asChild>
        <Button
          className="create-trigger"
          aria-label={label + " · Beta"}
          variant={addToDay ? "secondary" : "default"}
        >
          <Plus aria-hidden />
          {addToDay ? (
            label
          ) : (
            <span>
              {pt ? "Criar" : "Create"}
              <span className="create-suffix">
                {pt ? " refeição" : " meal"}
              </span>
            </span>
          )}
          <Badge>Beta</Badge>
        </Button>
      </Dialog.Trigger>
      <Modal className="dialog create-dialog">
        <MealEditor
          addToDay={addToDay}
          pt={pt}
          meals={meals}
          diet={diet}
          save={(meal) => {
            if (!save(meal)) return false;
            setOpen(false);
            return true;
          }}
        />
      </Modal>
    </Dialog.Root>
  );
}

export function MealEditor({
  initial,
  addToDay,
  pt,
  meals,
  diet,
  save,
}: {
  pt: boolean;
  addToDay?: boolean;
  initial?: CustomMeal;
  meals: CustomMeal[];
  diet: number;
  save: (meal: CustomMeal) => boolean;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [whole, setWhole] = useState(false);
  const [yieldText, setYieldText] = useState("1");
  const servings = read(yieldText);
  const validYield = Number.isSafeInteger(servings) && servings > 0;
  const [rows, setRows] = useState<Row[]>(() =>
    initial?.items.map(({ food, grams }, key) => ({
      key, food, unit: "g", quantity: text(grams), exactGrams: grams,
    })) ?? [],
  );
  const list = useRef<HTMLDivElement>(null);
  const previousCount = useRef(rows.length);
  useEffect(() => {
    if (list.current && rows.length > previousCount.current)
      list.current.scrollTop = list.current.scrollHeight;
    previousCount.current = rows.length;
  }, [rows.length]);
  const [q, setQuery] = useState("");
  const [expandedName, setExpandedName] = useState<number | null>(null);
  const [editing, setEditing] = useState<number | null>(null);
  const [approved, approve] = useState(false);
  const [failed, setFailed] = useState(false);
  const products = new Map<string, Product>();
  for (const meal of meals)
    for (const { food } of meal.items)
      if (typeof food !== "string")
        products.set(food.code?.padStart(14, "0") ?? "name:" + food.name, food);
  const catalog = [...[...products.values()].reverse(), ...builtInFoods];
  const query = normalizeFood(q.trim());
  const terms = query.split(/\s+/);
  const choices = query
    ? catalog
        .map((food) => {
          const names = [
            nameOf(food, true),
            nameOf(food, false),
            typeof food !== "string" ? (food.code ?? "") : "",
          ].map(normalizeFood);
          const rank = names.includes(query)
            ? 0
            : names.some((name) => name.startsWith(query))
              ? 1
              : 2;
          return { food, rank, search: names.join(" ") };
        })
        .filter(({ search }) => terms.every((term) => search.includes(term)))
        .sort((a, b) => a.rank - b.rank)
        .map(({ food }) => food)
    : catalog;
  const items = rows.map((row) => ({ food: row.food, grams: grams(row) }));
  const meal = {
    title: title.trim() || (rows.length === 1 ? nameOf(rows[0].food, pt) : ""),
    items,
    servings,
    diet,
  };
  const batch = customTotals(items);
  const totals = batch.map((n) => (validYield ? n / servings : NaN));
  const displayed = whole ? batch : totals;
  const [, protein, carbs, fat] = displayed;
  // Use the calories contributed by macros for the ratio. Keep label kcal intact.
  const macroEnergy = 4 * (protein + carbs) + 9 * fat;
  const { shares, colors } = macroLegend(
    Number.isFinite(macroEnergy) && macroEnergy > 0
      ? [macroEnergy, protein, carbs, fat]
      : [0, 0, 0, 0],
    pt,
  );
  const needsApproval =
    !!diet && rows.some((row) => typeof row.food !== "string");
  const recipe = personalRecipe(
    -1,
    { ...meal, servings: validYield ? servings : 1 },
    items.map(({ food }, i) => (typeof food === "string" ? food : "@" + i)),
  );
  const meta = classify(recipe, -1);
  const conflict =
    diet === 4
      ? meta.redMeat
      : diet === 5
        ? meta.seafood
        : diet === 3
          ? meta.redMeat || "Frango cozido" in recipe.ingredients
          : meta.level < diet;
  const valid =
    validCustomMeals([meal]) && !conflict && (!needsApproval || approved);
  function add(food: Row["food"]) {
    approve(false);
    const piece = !!weight(food);
    setRows([
      ...rows,
      {
        food,
        quantity: piece ? "1" : "100",
        unit: piece ? "piece" : "g",
        key: (rows.at(-1)?.key ?? 0) + 1,
      },
    ]);
    setQuery("");
  }
  function change(row: Row, patch: Partial<Row>) {
    setRows(rows.map((old) => (old === row ? { ...old, ...patch } : old)));
  }
  const current = rows.find((row) => row.key === editing);
  return (
    <>
      <div className="spread">
        <Dialog.Title>
          {editing !== null
            ? pt
              ? "Produto"
              : "Product"
            : initial ? (pt ? "Personalizar refeição" : "Customise meal") : pt
              ? "Criar refeição"
              : "Create meal"}{" "}
          <Badge>Beta</Badge>
        </Dialog.Title>
        {editing === null && (
          <InfoButton
            pt={pt}
            label={pt ? "Como criar uma refeição" : "How to create a meal"}
          >
            <p>
              {pt
                ? "Insira as quantidades da receita inteira. Busque os ingredientes ou escaneie um produto por vez. Dividimos os totais pelo número de porções."
                : "Enter amounts for the whole recipe. Search for ingredients or scan one product at a time. We divide the totals by the number of servings."}
            </p>
            <p>
              {pt
                ? "As porcentagens mostram a participação de cada macro nas calorias dos três macros. O total em kcal usa o rótulo quando disponível."
                : "Percentages show each macro’s share of energy from the three macros. The calorie total uses the product label when available."}
            </p>
            <p>
              {pt
                ? "Os produtos ficam salvos com a receita neste navegador. Cada inclusão no plano usa uma porção."
                : "Products are saved with the recipe in this browser. Each addition to your plan uses one serving."}
            </p>
          </InfoButton>
        )}
        <CloseButton label={pt ? "Fechar" : "Close"} />
      </div>
      {editing !== null ? (
        <LabelEditor
          saved={
            new Map([
              ...products,
              ...rows.flatMap(({ food }) =>
                typeof food !== "string" && food.code
                  ? [[food.code.padStart(14, "0"), food] as const]
                  : [],
              ),
            ])
          }
          pt={pt}
          initial={
            current && typeof current.food !== "string"
              ? current.food
              : undefined
          }
          close={() => setEditing(null)}
          add={(food) => {
            if (current) {
              change(current, {
                food,
                unit: current.unit === "piece" && !food.serving ? "g" : current.unit,
                exactGrams: undefined,
                quantity:
                  current.unit === "piece" && !food.serving
                    ? text(grams(current))
                    : current.quantity,
              });
              approve(false);
            } else add(food);
            setEditing(null);
          }}
        />
      ) : (
        <>
          <ControlGroup className="composer">
            <div className="batch-fields">
              <label>
                {pt ? "Nome da refeição" : "Meal name"}
                {rows.length > 1 &&
                  !title.trim() &&
                  (pt ? " · obrigatório" : " · required")}
                <Input
                  maxLength={100}
                  placeholder={
                    rows.length === 1
                      ? nameOf(rows[0].food, pt)
                      : pt
                        ? "Ex. Iogurte com frutas"
                        : "e.g. Fruit and yogurt"
                  }
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                />
              </label>
              <label>
                {pt ? "Porções" : "Servings"}
                <Input
                  inputMode="numeric"
                  value={yieldText}
                  aria-invalid={!validYield}
                  onChange={(e) => setYieldText(e.target.value)}
                />
              </label>
            </div>
            {!validYield && (
              <small role="alert">
                {pt
                  ? "Informe um número inteiro de porções a partir de 1."
                  : "Enter a whole number of servings, at least 1."}
              </small>
            )}
            <div className="meal-workspace">
              <div className="ingredient-search">
                <label>
                  {pt
                    ? "Buscar ingrediente ou produto salvo"
                    : "Find an ingredient or saved product"}
                  <Input
                    type="search"
                    placeholder={
                      pt ? "Maçã, iogurte, granola…" : "Apple, yogurt, granola…"
                    }
                    value={q}
                    onChange={(e) => setQuery(e.target.value)}
                  />
                </label>
                <div className="food-results" key={q}>
                  {choices.map((food, i) => (
                    <ActionButton
                      disabled={rows.length >= 50}
                      key={i}
                      onClick={() => add(food)}
                    >
                      <span>
                        {nameOf(food, pt)}
                        {typeof food !== "string" && (
                          <small>
                            {" "}
                            · {food.code || (pt ? "Salvo" : "Saved")}
                          </small>
                        )}
                      </span>
                      <Plus size={16} aria-hidden />
                    </ActionButton>
                  ))}
                  {!choices.length && (
                    <small>
                      {pt
                        ? "Nenhum resultado. Cadastre o produto abaixo."
                        : "No match. Add a new product below."}
                    </small>
                  )}
                </div>
                <Button
                  variant="secondary"
                  disabled={rows.length >= 50}
                  onClick={() => setEditing(-1)}
                >
                  <ScanBarcode />
                  {pt ? "Ler código ou inserir rótulo" : "Scan or enter label"}
                </Button>
              </div>
              <div className="ingredient-selection">
                <strong role="status">
                  {pt ? "Ingredientes" : "Ingredients"} · {rows.length}
                </strong>
                <div className="chosen-foods" ref={list}>
                  {rows.length > 0 && (
                    <ControlRow className="component-controls ingredient-head">
                      <span>{pt ? "Qtd." : "Qty."}</span>
                      <span>{pt ? "Unidade" : "Unit"}</span>
                      <small className="ingredient-nutrients">
                        {nutrientOrder.map((i) => (
                          <span key={i} data-nutrient={i}>
                            {["kcal", "P (g)", "C (g)", pt ? "G (g)" : "F (g)"][i]}
                          </span>
                        ))}
                      </small>
                    </ControlRow>
                  )}
                  {!rows.length && (
                    <div className="empty-ingredients">
                      <Plus aria-hidden size={24} />
                      <span>
                        {pt
                          ? "Busque ou escaneie o primeiro ingrediente."
                          : "Search or scan to add your first ingredient."}
                      </span>
                    </div>
                  )}
                  {rows.map((row) => {
                    const { food, quantity } = row;
                    const name = nameOf(food, pt),
                      unit = weight(food);
                    const totals = customTotals([{ food, grams: grams(row) }]);
                    const measures: Record<string, string> = {
                      g: pt ? "Grama" : "Gram",
                      kg: pt ? "Quilograma" : "Kilogram",
                      ml: pt ? "Mililitro" : "Millilitre",
                      piece: typeof food === "string"
                        ? pt ? "Unidade" : "Piece"
                        : pt ? "Porção" : "Serving",
                    };
                    return (
                      <div key={row.key} className="meal-component">
                        <strong>{name}</strong>
                        <Button
                          className="ingredient-name"
                          variant="ghost"
                          type="button"
                          aria-expanded={expandedName === row.key}
                          onClick={() => setExpandedName(expandedName === row.key ? null : row.key)}
                        >
                          <span>{name}</span>
                        </Button>
                        <ControlRow className="component-controls">
                          <Input
                            aria-label={
                              (pt ? "Quantidade de " : "Amount of ") + name
                            }
                            inputMode="decimal"
                            value={quantity}
                            onChange={(e) =>
                              change(row, { quantity: e.target.value, exactGrams: undefined })
                            }
                          />
                          <Select
                            aria-label={
                              (pt ? "Unidade de " : "Unit for ") + name
                            }
                            value={row.unit}
                            columns={{
                              label: pt ? "Sigla" : "Unit",
                              detail: pt ? "Medida" : "Measure",
                              describe: (value) => measures[value],
                            }}
                            onValueChange={(value) => {
                              const amount = grams(row);
                              const valid = Number.isFinite(amount);
                              change(row, {
                                unit: value,
                                exactGrams: valid ? amount : undefined,
                                quantity: valid ? text(amount / factor(food, value)) : quantity,
                              });
                            }}
                          >
                            <option value="g">g</option>
                            <option value="kg">kg</option>
                            {typeof food === "string" && density[food] && (
                              <option value="ml">mL</option>
                            )}
                            {!!unit && (
                              <option value="piece">
                                {typeof food === "string" ? pt ? "un." : "pcs" : pt ? "por." : "srv"}
                              </option>
                            )}
                          </Select>
                          {typeof food !== "string" && (
                            <ActionButton
                              aria-label={(pt ? "Editar " : "Edit ") + name}
                              onClick={() => setEditing(row.key)}
                            >
                              <Pencil size={16} />
                            </ActionButton>
                          )}
                          <ActionButton
                            tone="danger"
                            aria-label={(pt ? "Remover " : "Remove ") + name}
                            onClick={() =>
                              setRows(rows.filter((r) => r !== row))
                            }
                          >
                            <Trash2 size={16} />
                          </ActionButton>
                          {!(grams(row) >= 0.1 && grams(row) <= 10000) ? (
                            <small role="alert">
                              {pt
                                ? "Use de 0,1 a 10.000 g"
                                : "Use 0.1 to 10,000 g"}
                            </small>
                          ) : (
                            <small className="ingredient-nutrients">
                              {nutrientOrder.map((i) => (
                                <span key={i} data-nutrient={i}>
                                  <span className="nutrient-context">
                                    {(pt ? ["kcal", "Proteína (g)", "Carboidratos (g)", "Gordura (g)"] : ["kcal", "Protein (g)", "Carbs (g)", "Fat (g)"])[i]}{" "}
                                  </span>
                                  {totals[i].toLocaleString(pt ? "pt-BR" : "en-US", {
                                    maximumFractionDigits: i ? 1 : 0,
                                  })}
                                </span>
                              ))}
                            </small>
                          )}
                        </ControlRow>
                      </div>
                    );
                  })}
                </div>
                {conflict ? (
                  <small role="alert">
                    {pt
                      ? "Remova ingredientes incompatíveis com a dieta"
                      : "Remove ingredients incompatible with your diet"}{" "}
                    · {diets[diet][+pt]}
                  </small>
                ) : (
                  needsApproval && (
                    <label className="verify-diet">
                      <Checkbox
                        checked={approved}
                        onChange={(e) => approve(e.target.checked)}
                      />
                      {pt
                        ? "Conferi os rótulos para a dieta"
                        : "I checked the labels for my diet"}{" "}
                      · {diets[diet][+pt]}
                    </label>
                  )
                )}
              </div>
            </div>
          </ControlGroup>
          <div className="composer-bottom">
            <div className="meal-breakdown">
              <SegmentedChoice
                className="serving-view"
                label={pt ? "Resumo nutricional" : "Nutrition summary"}
                value={whole}
                options={[
                  [false, pt ? "Por porção" : "Per serving"],
                  [true, pt ? "Receita inteira" : "Whole recipe"],
                ]}
                onChange={setWhole}
              />
              <output aria-live="polite" aria-atomic="true">
                {nutrientOrder.map((i) => (
                  <span key={i} data-nutrient={i}>
                    <b>
                      {Number.isFinite(displayed[i])
                        ? displayed[i].toLocaleString(pt ? "pt-BR" : "en-US", {
                            maximumFractionDigits: i ? 1 : 0,
                          })
                        : "–"}
                      {i ? " g" : " kcal"}
                    </b>
                    <span>
                      {
                        (pt
                          ? ["Calorias", "Proteína", "Carbos", "Gordura"]
                          : ["Calories", "Protein", "Carbs", "Fat"])[i]
                      }
                    </span>
                    {i > 0 && (
                      <small>
                        {macroEnergy > 0 ? shares[i - 1] + "%" : "–"}
                      </small>
                    )}
                  </span>
                ))}
                <span className="macro-ratio" aria-hidden>
                  {macroOrder.map((i) => (
                    <i
                      key={i}
                      data-nutrient={i + 1}
                      style={{ width: shares[i] + "%", backgroundColor: colors[i] }}
                    />
                  ))}
                </span>
              </output>
            </div>
            {addToDay && (
              <small className="save-destination">
                {initial
                  ? pt ? "Salva uma nova receita e usa uma porção neste horário." : "Saves a new recipe and uses one serving in this slot."
                  : pt
                  ? "Adiciona uma porção ao dia selecionado."
                  : "Adds one serving to the selected day."}
              </small>
            )}
            {failed && (
              <small role="alert">
                {pt
                  ? "Não foi possível salvar. Confira o armazenamento do navegador."
                  : "Could not save. Check your browser storage."}
              </small>
            )}
            <DialogActions>
              <Dialog.Close asChild>
                <Button variant="secondary">
                  {pt ? "Cancelar" : "Cancel"}
                </Button>
              </Dialog.Close>
              <Button
                variant="default"
                disabled={!valid}
                onClick={() => setFailed(!save(meal))}
              >
                <Check />
                {addToDay
                  ? pt
                    ? "Salvar e adicionar"
                    : "Save and add"
                  : pt
                    ? "Salvar"
                    : "Save meal"}
              </Button>
            </DialogActions>
          </div>
        </>
      )}
    </>
  );
}
