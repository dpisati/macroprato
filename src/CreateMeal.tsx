import * as Dialog from "@radix-ui/react-dialog";
import { Check, Plus, Trash2, Pencil, ScanBarcode } from "lucide-react";
import { useState } from "react";
import {
  ActionButton,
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
        <small>
          {pt
            ? "Confira o rótulo e os alergênicos. Use 0 quando indicado. Sem kcal, estimamos pela proteína, gordura e carboidratos."
            : "Check the label and allergens. Enter zero when shown. Leave kcal blank to estimate from protein, fat and carbs."}
        </small>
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
  piece: boolean;
};
const weight = (food: Row["food"]) =>
  typeof food === "string" ? unitWeights[food] : food.serving;
const nameOf = (food: Row["food"], pt: boolean) =>
  typeof food === "string" ? translator(pt)(food) : food.name;
const grams = (row: Row) =>
  read(row.quantity) * (row.piece ? (weight(row.food) ?? 1) : 1);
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
      <Dialog.Portal>
        <Dialog.Overlay className="overlay" />
        <Dialog.Content
          className="dialog create-dialog"
          aria-describedby={undefined}
        >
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
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function MealEditor({
  addToDay,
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
  const [title, setTitle] = useState("");
  const [yieldText, setYieldText] = useState("1");
  const servings = read(yieldText);
  const validYield = Number.isSafeInteger(servings) && servings > 0;
  const [rows, setRows] = useState<Row[]>([]);
  const [q, setQuery] = useState("");
  const [editing, setEditing] = useState<number | null>(null);
  const [approved, approve] = useState(false);
  const [failed, setFailed] = useState(false);
  const products = new Map<string, Product>();
  for (const meal of meals)
    for (const { food } of meal.items)
      if (typeof food !== "string")
        products.set(food.code?.padStart(14, "0") ?? "name:" + food.name, food);
  const choices = [...[...products.values()].reverse(), ...builtInFoods].filter(
    (food) => {
      if (!q) return true;
      const search = normalizeFood(
        [
          nameOf(food, true),
          nameOf(food, false),
          typeof food !== "string" ? food.code : "",
        ].join(" "),
      );
      return normalizeFood(q)
        .split(/\s+/)
        .every((term) => search.includes(term));
    },
  );
  const items = rows.map((row) => ({ food: row.food, grams: grams(row) }));
  const meal = {
    title: title.trim() || (rows.length === 1 ? nameOf(rows[0].food, pt) : ""),
    items,
    servings,
    diet,
  };
  const batch = customTotals(items);
  const totals = batch.map((n) => (validYield ? n / servings : NaN));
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
        piece,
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
            : pt
              ? "Criar refeição"
              : "Create meal"}{" "}
          <Badge>Beta</Badge>
        </Dialog.Title>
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
                piece: current.piece && !!food.serving,
                quantity:
                  current.piece && !food.serving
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
            <small>
              {pt
                ? "Adicione as quantidades da receita inteira. Escaneie um produto por vez ou busque os ingredientes."
                : "Enter amounts for the whole recipe. Scan one product at a time or search for ingredients."}
            </small>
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
                      <small> · {food.code || (pt ? "Salvo" : "Saved")}</small>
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
            {rows.length > 0 && (
              <strong role="status">
                {pt ? "Ingredientes" : "Ingredients"} · {rows.length}
              </strong>
            )}
            {rows.map((row) => {
              const { food, quantity, piece } = row;
              const name = nameOf(food, pt),
                unit = weight(food);
              return (
                <div key={row.key} className="meal-component">
                  <strong>{name}</strong>
                  <ControlRow className="component-controls">
                    <Input
                      aria-label={(pt ? "Quantidade de " : "Amount of ") + name}
                      inputMode="decimal"
                      value={quantity}
                      onChange={(e) =>
                        change(row, { quantity: e.target.value })
                      }
                    />
                    <Select
                      aria-label={(pt ? "Unidade de " : "Unit for ") + name}
                      disabled={!unit}
                      value={piece ? "piece" : "g"}
                      onChange={(e) => {
                        const piece = e.target.value === "piece";
                        change(row, {
                          piece,
                          quantity: Number.isFinite(grams(row))
                            ? text(grams(row) / (piece ? unit! : 1))
                            : "",
                        });
                      }}
                    >
                      <option value="g">g</option>
                      {unit && (
                        <option value="piece">
                          {typeof food === "string"
                            ? pt
                              ? "un."
                              : "pcs"
                            : pt
                              ? "porção"
                              : "serving"}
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
                      onClick={() => setRows(rows.filter((r) => r !== row))}
                    >
                      <Trash2 size={16} />
                    </ActionButton>
                  </ControlRow>
                  {!(grams(row) >= 0.1 && grams(row) <= 10000) ? (
                    <small role="alert">
                      {pt ? "Use de 0,1 a 10.000 g" : "Use 0.1 to 10,000 g"}
                    </small>
                  ) : (
                    piece && <small>≈ {text(grams(row))} g</small>
                  )}
                </div>
              );
            })}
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
            <small>
              {addToDay
                ? pt
                  ? "Salva em Receitas e adiciona uma porção ao dia selecionado."
                  : "Saves to Recipes and adds one serving to the selected day."
                : pt
                  ? "Os produtos ficam salvos com a receita neste navegador. Cada inclusão no plano usa uma porção."
                  : "Products are saved with the recipe in this browser. Each addition to your plan uses one serving."}
            </small>
            {validYield && servings > 1 && (
              <div className="batch-total">
                <strong>
                  {pt ? "Receita inteira" : "Whole recipe"} · {yieldText}{" "}
                  {pt ? "porções" : "servings"}
                </strong>
                <span>
                  {[0, 1, 3, 2]
                    .map(
                      (i) =>
                        (Number.isFinite(batch[i])
                          ? batch[i].toLocaleString(pt ? "pt-BR" : "en-US", {
                              maximumFractionDigits: i ? 1 : 0,
                            })
                          : "–") +
                        [" kcal", " g P", " g C", pt ? " g G" : " g F"][i],
                    )
                    .join(" · ")}
                </span>
              </div>
            )}
          </ControlGroup>
          <div className="composer-bottom">
            <strong>{pt ? "Por porção" : "Per serving"}</strong>
            <output aria-live="polite">
              {[0, 1, 3, 2].map((i) => (
                <span key={i} data-nutrient={i}>
                  <b>
                    {Number.isFinite(totals[i])
                      ? totals[i].toLocaleString(pt ? "pt-BR" : "en-US", {
                          maximumFractionDigits: i ? 1 : 0,
                        })
                      : "–"}
                    {i ? " g" : ""}
                  </b>
                  {
                    (pt
                      ? ["kcal", "Proteína", "Carbos", "Gordura"]
                      : ["kcal", "Protein", "Carbs", "Fat"])[i]
                  }
                </span>
              ))}
            </output>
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
