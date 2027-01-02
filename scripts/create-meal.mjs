import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  for (const [width, pt, dark] of [
    [320, false, false],
    [390, true, true],
    [1200, true, false],
    [1280, false, true],
  ]) {
    const p = await browser.newPage({ viewport: { width, height: 800 } });
    p.setDefaultTimeout(5000);
    const errors = [];
    p.on("pageerror", (e) => errors.push(e.message));
    await p.addInitScript(
      ({ pt, dark }) => {
        if (!localStorage.getItem("plateplan.v1"))
          localStorage.setItem(
            "plateplan.v1",
            JSON.stringify({
              calendar: {},
              profile: null,
              favs: [],
              swaps: {},
              pt,
              dark,
            }),
          );
      },
      { pt, dark },
    );
    await p.goto(process.env.BASE_URL ?? "http://127.0.0.1:5191");
    const click = async (name) =>
      p
        .getByRole("button", { name, exact: typeof name === "string" })
        .first()
        .click();
    const modal = p.locator(".create-dialog");
    const field = (name) => modal.getByLabel(name).first();
    const checkFooter = async () => {
      const positions = await modal.evaluate((el) => {
        const region = el.querySelector(".composer"),
          footer = el.querySelector("[data-ui=dialog-actions]");
        const read = () => {
          const rect = footer.lastElementChild.getBoundingClientRect();
          const box = el.getBoundingClientRect();
          return [
            rect.y,
            rect.bottom,
            box.bottom,
            region.getBoundingClientRect().bottom,
            innerHeight,
          ];
        };
        const saved = region.scrollTop;
        region.scrollTop = 0;
        const top = read();
        region.scrollTop = region.scrollHeight;
        const bottom = read();
        region.scrollTop = saved;
        return [top, bottom];
      });
      assert.deepEqual(positions[0], positions[1]);
      const [y, bottom, limit, content, viewport] = positions[0];
      assert.ok(
        y >= content - 1 && bottom <= limit - 6 && limit <= viewport + 1,
        JSON.stringify(positions),
      );
    };
    const check = async () => {
      await checkFooter();
      await p.waitForTimeout(230);
      assert.equal(
        await modal
          .locator(".composer")
          .evaluate((el) => el.scrollWidth <= el.clientWidth + 1),
        true,
      );
    };
    await click(pt ? "Receitas" : "Recipes");
    await click(/Create meal|Criar refeição/);
    await check();
    await field(/Meal name|Nome da refeição/).fill("Alpine bowl");
    for (const query of pt
      ? ["maçã", "iogurte grego", "granola tostada"]
      : ["apple", "greek yogurt", "toasted oat"]) {
      await modal.locator('[type="search"]').fill(query);
      await modal.locator(".food-results button").first().click();
    }

    await p.evaluate(() => {
      navigator.mediaDevices.getUserMedia = () => new Promise(() => {});
    });
    await click(/Scan or enter label|Ler código/);
    await modal.locator(".barcode-preview svg").waitFor();
    await check();
    await p.setViewportSize({ width, height: 390 });
    await check();
    await p.setViewportSize({ width, height: 800 });
    await click(pt ? "Parar câmera" : "Stop camera");
    const rowBounds = () =>
      modal
        .locator(".lookup-row > *")
        .evaluateAll((items) =>
          items.map((el) => [el.offsetLeft, el.offsetWidth, el.offsetHeight]),
        );
    const initial = await rowBounds();
    await click(pt ? "Escanear" : "Scan");
    await check();
    assert.deepEqual(await rowBounds(), initial);
    await click(pt ? "Parar câmera" : "Stop camera");
    await check();
    assert.deepEqual(await rowBounds(), initial);
    await p.setViewportSize({ width, height: 390 });
    await check();
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/footer" + width + ".png" });
    await p.setViewportSize({ width, height: 800 });
    await field(/Product and brand|Produto e marca/).fill("Alpine bar");
    await click(pt ? "Por porção" : "Per serving");
    await field(/Serving weight|Peso da porção/).fill("50");
    for (const [index, value] of ["205", "20", "5", "15"].entries())
      await modal.locator(".product-numbers input").nth(index).fill(value);
    await check();
    await modal.locator("[data-ui=dialog-actions] button").last().click();
    await field(/Amount of Alpine bar|Quantidade de Alpine bar/).fill(
      pt ? "0,5" : "0.5",
    );
    await check();
    const bounds = await modal.locator(".chosen-foods").evaluate(list => {
      const box = el => {
        const { x, y, width, height } = el.getBoundingClientRect();
        return { x, y, width, height };
      };
      return [...list.querySelectorAll(".component-controls")].map(row => ({
        columns: [...row.querySelectorAll("[data-nutrient]")].map(el => box(el).x),
        fields: [...row.querySelectorAll("input,button")].map(box),
        overflow: row.scrollWidth - row.clientWidth,
      }));
    });
    for (const row of bounds.slice(1)) {
      assert.equal(row.columns.length, 4);
      assert.deepEqual(row.columns, bounds[0].columns);
      assert.ok(row.overflow <= 1);
      for (const field of row.fields) assert.equal(field.height, row.fields[0].height);
      for (const index of [0, 1, -1]) {
        assert.equal(row.fields.at(index).x, bounds[1].fields.at(index).x);
        assert.equal(row.fields.at(index).width, bounds[1].fields.at(index).width);
      }
    }
    if (process.env.CAPTURE)
      await p.screenshot({ path: "/tmp/rows" + width + ".png" });
    const totals = await modal.locator("output").innerText();
    await modal.locator("[data-ui=dialog-actions] button").last().click();
    await modal.waitFor({ state: "hidden" });
    const card = p
      .locator(".library article")
      .filter({ hasText: "Alpine bowl" });
    await card.locator("button").nth(1).click();
    await p.reload();
    await click(pt ? "Favoritos" : "Favorites");
    await card.locator("button").first().click();
    await p.locator(".ingredient-table").waitFor();
    assert.match(
      await p.locator(".ingredient-table").innerText(),
      /Alpine bar/,
    );
    await p.keyboard.press("Escape");
    await card.locator(".schedule-add").click();
    await p.locator(".add-recipe fieldset label").first().click();
    await p
      .locator(".add-recipe [data-ui=dialog-actions] button")
      .last()
      .click();
    await p.waitForTimeout(250);
    const data = await p.evaluate(() =>
      JSON.parse(localStorage.getItem("plateplan.v1")),
    );
    const meal = Object.values(data.calendar)
      .flatMap((d) => d.meals)
      .find((m) => m.id === 10000);
    assert.equal(meal.ingredients["@product:10000:3"], 25);
    assert.equal(data.custom[0].items[3].food.protein, 40);
    assert.equal(meal.total[1], 0.003 * 182 + 10 + 11 + 10);
    await p.reload();
    await click(pt ? "Receitas" : "Recipes");
    await click(/Create meal|Criar refeição/);
    await modal
      .locator(".food-results button")
      .filter({ hasText: "Alpine bar" })
      .click();
    await modal.locator("[data-ui=dialog-actions] button").last().click();
    await modal.waitFor({ state: "hidden" });
    assert.equal(
      await p.evaluate(
        () => JSON.parse(localStorage.getItem("plateplan.v1")).custom[1].title,
      ),
      "Alpine bar",
    );
    if (width === 320) {
      // Scan and manual code entry share this lookup response. No real requests.
      const code = "3017620422003";
      await p.route("**/api/product", (route) => {
        assert.deepEqual(route.request().postDataJSON(), { code });
        return route.fulfill({
          json: {
            code,
            name: "Farm eggs",
            off: true,
            serving: 50,
            protein: 13,
            fat: 10,
            carbs: 1,
            kcal: 146,
          },
        });
      });
      await click(/Create meal/);
      await click(/Scan or enter label/);
      await field(/^Barcode$/).fill(code);
      await click("Look up");
      await modal.locator('input[value="Farm eggs"]').waitFor();
      await click("Per serving");
      assert.equal(
        await modal.locator(".product-numbers input").nth(1).inputValue(),
        "6.5",
      );
      await modal.locator(".product-numbers input").nth(1).fill("6");
      await click("Add product");
      await field(/Amount of Farm eggs/).fill("2");
      await click("Save meal");
      await modal.waitFor({ state: "hidden" });
      const eggs = await p.evaluate(
        () =>
          JSON.parse(localStorage.getItem("plateplan.v1")).custom[2].items[0],
      );
      assert.equal(eggs.food.protein, 12);
      assert.equal(eggs.grams, 100);
      assert.equal(eggs.food.code, code);
      await p.unroute("**/api/product");
      await p.context().setOffline(true);
      await click(/Create meal/);
      await click(/Scan or enter label/);
      await field(/^Barcode$/).fill("4006381333931");
      await click("Look up");
      await modal.getByText(/No connection/).waitFor();
      await field(/Product and brand/).fill("Cream cheese");
      for (const [index, value] of ["295", "6", "27", "7"].entries())
        await modal.locator(".product-numbers input").nth(index).fill(value);
      await click("Add product");
      await click("Save meal");
      await modal.waitFor({ state: "hidden" });
      assert.equal(
        await p.evaluate(
          () =>
            JSON.parse(localStorage.getItem("plateplan.v1")).custom[3].title,
        ),
        "Cream cheese",
      );
    }
    assert.deepEqual(errors, []);
    console.log({ width, pt, dark, totals });
    await p.close();
  }
} finally {
  await browser.close();
}
