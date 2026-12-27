import { translator } from "./i18n";
import { shopping, departments } from "./shopping";
import type { Weights } from "./prep";
export function Cart({
  pt,
  items,
  dates,
  checks,
  save,
}: {
  pt: boolean;
  items: Weights;
  dates: string[];
  checks: Weights;
  save: (c: Weights) => void;
}) {
  const rows = shopping(items, dates),
    t = translator(pt);
  const checked = rows.filter((r) => checks[r.key] === r.grams).length;
  const fmt = (g: number) => g.toLocaleString(pt ? "pt-BR" : "en-US") + " g";
  return (
    <section className="cart">
      <div className="spread">
        <h2>
          {pt ? "Lista de compras" : "Shopping list"} · {checked}/{rows.length}
        </h2>
        <button
          className="link"
          disabled={!checked}
          onClick={() => {
            const next = { ...checks };
            for (const r of rows) delete next[r.key];
            save(next);
          }}
        >
          {pt ? "Desmarcar" : "Uncheck all"}
        </button>
      </div>
      <p>
        {pt
          ? "≈ indica uma estimativa de peso cru limpo ou seco. Nos demais itens, compre o peso líquido no estado indicado, inclusive itens prontos. Confira perdas, embalagens e modo de preparo."
          : "≈ marks estimated trimmed raw or dry weight. For other items, buy the net weight in the state listed, including ready-to-use foods. Allow for trimming, packaging and cooking method."}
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
          const list = rows.filter((r) => r.group === i);
          return !list.length ? null : (
            <fieldset key={i}>
              <legend>{names[+pt]}</legend>
              {list.map((r) => (
                <label key={r.key}>
                  <input
                    type="checkbox"
                    checked={checks[r.key] === r.grams}
                    onChange={(e) => {
                      const next = { ...checks };
                      if (e.target.checked) next[r.key] = r.grams;
                      else delete next[r.key];
                      save(next);
                    }}
                  />
                  <span>
                    {r.factor ? r.factor[pt ? 2 : 1] : t(r.ingredient)}
                    {r.factor && (
                      <small>
                        {fmt(r.grams)} · {t(r.ingredient)} ÷{" "}
                        {r.factor[0].toLocaleString(pt ? "pt-BR" : "en-US")}
                      </small>
                    )}
                  </span>
                  <b>
                    {r.factor ? "≈ " : ""}
                    {fmt(r.buy)}
                  </b>
                </label>
              ))}
            </fieldset>
          );
        })}
      </div>
    </section>
  );
}
