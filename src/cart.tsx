import { useTabState } from "./navigation";
import { HelpNote } from "./ui";
import { Quantity } from "./Quantity";
import { measure } from "./measure";
import { InfoButton, Checkbox, Segmented, ToggleButton } from "./ui";

import { translator } from "./i18n";
import {
  approximateUnits,
  shopping,
  shoppingName,
  departments,
  purchaseStatus,
} from "./shopping";
import { allRecipes as recipes } from "./food";
import type { Weights, prep } from "./prep";
export function Cart({
  pt,
  items,
  first,
  batches,
  dates,
  checks,
  save,
}: {
  pt: boolean;
  items: Weights;
  first: string;
  batches: ReturnType<typeof prep>["batches"];
  dates: string[];
  checks: Weights;
  save: (c: Weights) => void;
}) {
  const [pending, filter] = useTabState("cartPending", false);
  const rows = shopping(items, dates).map((r) => ({
      ...r,
      units: approximateUnits(r.ingredient, r.buy, pt),
      ...purchaseStatus(r, checks, first),
    })),
    t = translator(pt);
  const checked = rows.filter((r) => r.done).length;
  const fmt = (g: number) => g.toLocaleString(pt ? "pt-BR" : "en-US") + " g";
  return (
    <section className="cart">
      <div className="cart-heading">
        <h2>
          <span className="wide-name">
            {pt ? "Lista de compras" : "Shopping list"}
          </span>
          <span className="short-name">{pt ? "Compras" : "Cart"}</span>{" "}
          <InfoButton pt={pt} label={pt ? "Como estimamos" : "How we estimate"}>
            <p>
              {pt
                ? "≈ Peso cru ou seco estimado. Demais itens no estado indicado."
                : "≈ Estimated raw or dry weight. Other items as listed."}
            </p>

            <HelpNote
              title={pt ? "Do plano para a compra" : "From plan to basket"}
            >
              {pt
                ? "Some as porções antes de arredondar. Toque no ⓘ do item para conferir quais pratos entram no total."
                : "Add servings before rounding. Open the item’s ⓘ to see which dishes contribute."}
              {rows
                .filter((r) => r.factor)
                .slice(0, 1)
                .map((r) => (
                  <p key={r.key}>
                    {shoppingName(r.ingredient, pt, t)} · {fmt(r.grams)} ÷{" "}
                    {r.factor![0].toLocaleString(pt ? "pt-BR" : "en-US")} ≈{" "}
                    {fmt(r.buy)} · {r.factor![pt ? 2 : 1]}
                  </p>
                ))}
            </HelpNote>
            <p>
              {pt
                ? "Dividimos o peso preparado pelo fator de cocção e arredondamos para cima. Usamos filés grelhados como aproximação para o frango e o peixe. Confira o rendimento real ao cozinhar."
                : "We divide prepared grams by a cooking factor and round up. Grilled fillets are a proxy for chicken and fish. Verify actual yields when cooking."}{" "}
              <a
                href="https://ntr.crp.ufv.br/wp-content/uploads/2023/06/Guia-Pratico-de-Indicadores-de-Pre-preparo-e-Preparo-dos-Alimentos-Fator-de-Correcao-e-Fator-de-Coccao_compressed-1-1.pdf"
                target="_blank"
                rel="noreferrer"
              >
                UFV · 35, 42, 55–56 ↗
              </a>
            </p>
            <p>
              {pt
                ? "Unidades arredondadas para cima. Tamanhos e perdas variam. Referências de porção comestível da FDA para "
                : "Counts round up. Size and trimming losses vary. FDA edible serving references for "}
              <a
                href="https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/raw-fruits-poster-text-version-accessible-version"
                target="_blank"
                rel="noreferrer"
              >
                {pt ? "frutas" : "fruit"}
              </a>{" "}
              {pt ? "e" : "and"}{" "}
              <a
                href="https://www.fda.gov/food/nutrition-food-labeling-and-critical-foods/nutrition-information-raw-vegetables"
                target="_blank"
                rel="noreferrer"
              >
                {pt ? "legumes" : "vegetables"}
              </a>
              .{" "}
              {pt
                ? "Estimamos 50 g por ovo sem casca ou tortilha, 28 g por fatia de pão e 30 g de suco por limão. Confira a embalagem."
                : "We assume 50 g per shelled egg or tortilla, 28 g per bread slice and 30 g juice per lime. Check the package."}
            </p>
          </InfoButton>
        </h2>
        <button
          className="link"
          disabled={!rows.some((r) => r.done || r.more)}
          onClick={() => {
            const next = { ...checks };
            for (const r of rows) next[r.key] = 0;
            save(next);
          }}
        >
          {pt ? "Desmarcar" : "Uncheck all"}
        </button>
        <div className="market-tools">
          <Segmented role="group" aria-label={pt ? "Mostrar" : "Show"}>
            <ToggleButton aria-pressed={!pending} onClick={() => filter(false)}>
              {pt ? "Todos" : "All"}
            </ToggleButton>
            <ToggleButton aria-pressed={pending} onClick={() => filter(true)}>
              {pt ? "Só falta" : "Remaining"}
              <span className="left-count">
                {" "}
                ·{" "}
                <span
                  style={{
                    display: "inline-block",
                    minWidth: String(rows.length).length + "ch",
                  }}
                >
                  {rows.length - checked}
                </span>
              </span>
            </ToggleButton>
          </Segmented>
          <span className="cart-progress">
            <progress
              aria-label={pt ? "No carrinho" : "In cart"}
              max={rows.length}
              value={checked}
            />
            <span
              className="buy-count"
              aria-live="polite"
              style={{ minWidth: String(rows.length).length * 2 + 1 + "ch" }}
            >
              {checked}/{rows.length}
            </span>
          </span>
        </div>
      </div>
      <div className="cart-grid">
        {departments.map((names, i) => {
          const group = rows.filter((r) => r.group === i);
          const list = group.filter((r) => !pending || !r.done);
          const done = group.every((r) => r.done);
          const partial = !done && group.some((r) => r.done || r.more > 0);
          return !list.length ? null : (
            <fieldset key={i} data-dept={i}>
              <legend>
                <label>
                  <Checkbox
                    checked={done}
                    indeterminate={partial}
                    aria-label={
                      (done
                        ? pt
                          ? "Desmarcar categoria"
                          : "Uncheck category"
                        : pt
                          ? "Marcar categoria"
                          : "Check category") +
                      " · " +
                      names[+pt]
                    }
                    onChange={() => {
                      const next = { ...checks };
                      for (const r of group) {
                        if (done) next[r.key] = 0;
                        else if (!r.done) next[r.key] = r.grams;
                      }
                      save(next);
                    }}
                  />
                  {names[+pt]}
                  <small>
                    {group.filter((r) => r.done).length}/{group.length}
                  </small>
                </label>
              </legend>
              {list.map((r) => (
                <div className="buy-row" data-food={r.ingredient} key={r.key}>
                  <label>
                    <Checkbox
                      checked={r.done}
                      onChange={(e) => {
                        const next = { ...checks };
                        if (e.target.checked) next[r.key] = r.grams;
                        else next[r.key] = 0;
                        save(next);
                      }}
                    />
                    <span>
                      {r.factor ? r.factor[pt ? 2 : 1] : shoppingName(r.ingredient, pt, t)}
                      {!!r.more && (
                        <small className="more">
                          {pt ? "Faltam " : "Still need "}
                          {r.factor ? "≈ " : ""}
                          {measure(r.ingredient, r.more, pt, false)}
                        </small>
                      )}
                    </span>
                    <b>
                      <Quantity
                        food={r.ingredient}
                        grams={r.buy}
                        units={r.units?.text ?? ""}
                        approx={!!r.factor}
                        pt={pt}
                      />
                    </b>
                  </label>
                  <InfoButton
                    inline
                    pt={pt}
                    label={
                      (pt ? "Ver cálculo de " : "Show calculation for ") +
                      shoppingName(r.ingredient, pt, t)
                    }
                  >
                    <div className="buy-breakdown">
                      <strong>{pt ? "Por receita" : "By recipe"}</strong>
                      {r.units && (
                        <small>
                          {fmt(r.buy)} ÷{" "}
                          {r.units.weight.toLocaleString(
                            pt ? "pt-BR" : "en-US",
                          )}{" "}
                          g {pt ? "por unidade" : "per unit"} · {r.units.text}
                        </small>
                      )}
                      {batches
                        .filter((b) => b.totals[r.ingredient])
                        .map((b) => (
                          <p key={b.id}>
                            <span>{t(recipes[b.id].title)}</span>
                            <strong>
                              {measure(
                                r.ingredient,
                                b.totals[r.ingredient],
                                pt,
                                false,
                              )}
                            </strong>
                          </p>
                        ))}
                      <b>
                        <span>Total · {shoppingName(r.ingredient, pt, t)}</span>
                        <span>
                          {measure(r.ingredient, r.grams, pt, false)}
                          {r.factor &&
                            " ÷ " +
                              r.factor[0].toLocaleString(
                                pt ? "pt-BR" : "en-US",
                              ) +
                              " ≈ " +
                              measure(r.ingredient, r.buy, pt, false)}
                        </span>
                      </b>
                    </div>
                  </InfoButton>
                </div>
              ))}
            </fieldset>
          );
        })}
      </div>
      {checked === rows.length && (
        <div className="market-done" role="status">
          {pt ? "Tudo comprado!" : "All items in cart!"}
          {pending && (
            <button onClick={() => filter(false)}>
              {pt ? "Conferir todos" : "Review all"}
            </button>
          )}
        </div>
      )}
    </section>
  );
}
