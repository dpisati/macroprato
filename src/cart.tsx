import { Info } from "lucide-react";
import { useState } from "react";
import { translator } from "./i18n";
import { shopping, departments, purchaseStatus } from "./shopping";
import { recipes } from "./food";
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
  const [pending, filter] = useState(false);
  const rows = shopping(items, dates).map((r) => ({
      ...r,
      ...purchaseStatus(r, checks, first),
    })),
    t = translator(pt);
  const checked = rows.filter((r) => r.done).length;
  const fmt = (g: number) => g.toLocaleString(pt ? "pt-BR" : "en-US") + " g";
  return (
    <section className="cart">
      <div className="spread">
        <h2 aria-live="polite">
          {pt ? "Lista de compras" : "Shopping list"} · {checked}/{rows.length}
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
      </div>
      <div className="market-tools">
        <div role="group" aria-label={pt ? "Mostrar" : "Show"}>
          <button aria-pressed={!pending} onClick={() => filter(false)}>
            {pt ? "Todos" : "All"}
          </button>
          <button aria-pressed={pending} onClick={() => filter(true)}>
            {pt ? "Só falta" : "Remaining"} · {rows.length - checked}
          </button>
        </div>
        <progress
          aria-label={pt ? "No carrinho" : "In cart"}
          max={rows.length}
          value={checked}
        />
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
      <p>
        {pt
          ? "≈ Peso cru ou seco estimado. Demais itens no estado indicado."
          : "≈ Estimated raw or dry weight. Other items as listed."}
      </p>
      <details>
        <summary>{pt ? "Como estimamos" : "How we estimate"}</summary>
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
      </details>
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
                  <input
                    type="checkbox"
                    checked={done}
                    ref={(input) => {
                      if (input) input.indeterminate = partial;
                    }}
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
                    <input
                      type="checkbox"
                      checked={r.done}
                      onChange={(e) => {
                        const next = { ...checks };
                        if (e.target.checked) next[r.key] = r.grams;
                        else next[r.key] = 0;
                        save(next);
                      }}
                    />
                    <span>
                      {r.factor ? r.factor[pt ? 2 : 1] : t(r.ingredient)}
                      {!!r.more && (
                        <small className="more">
                          {pt ? "Faltam " : "Still need "}
                          {r.factor ? "≈ " : ""}
                          {fmt(r.more)}
                        </small>
                      )}
                    </span>
                    <b>
                      {r.factor ? "≈ " : ""}
                      {fmt(r.buy)}
                    </b>
                  </label>
                  <details>
                    <summary
                      aria-label={
                        (pt ? "Ver cálculo de " : "Show calculation for ") +
                        t(r.ingredient)
                      }
                    >
                      <Info size={17} aria-hidden />
                    </summary>
                    <div>
                      {batches
                        .filter((b) => b.totals[r.ingredient])
                        .map((b) => (
                          <p key={b.id}>
                            {t(recipes[b.id].title)} ·{" "}
                            {fmt(b.totals[r.ingredient])}
                          </p>
                        ))}
                      <b>
                        {t(r.ingredient)} · {fmt(r.grams)}
                        {r.factor &&
                          " ÷ " +
                            r.factor[0].toLocaleString(pt ? "pt-BR" : "en-US") +
                            " ≈ " +
                            fmt(r.buy)}
                      </b>
                    </div>
                  </details>
                </div>
              ))}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}
