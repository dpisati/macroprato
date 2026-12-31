import { chooseOption } from "./choose.mjs";
import { recipes } from "../src/food.ts";
import { chromium } from "playwright";
import assert from "node:assert/strict";
const b = await chromium.launch({ channel: "chrome" });
try {
  for (const width of [1366, 390, 320]) {
    const c = await b.newContext({
      viewport: { width, height: 850 },
      isMobile: width < 600,
      hasTouch: width < 600,
    });
    let p = await c.newPage();
    const url = process.env.APP_URL || "http://127.0.0.1:5184";
    const errors = [];
    const chooseFilters = async (...names) => {
      await p.locator(".swap-controls .multi-select").last().click();
      if (names.includes("Banana"))
        assert.equal(
          await p.getByRole("menuitemcheckbox", { name: "Ovos" }).count(),
          0,
        );
      for (const name of names)
        await p.getByRole("menuitemcheckbox", { name, exact: true }).click();
      await p.locator(".multi-options [role=menuitem]").click();
    };
    const watch = () => {
      p.setDefaultTimeout(6500);
      p.on("pageerror", (e) => errors.push(e.message));
      p.on("console", (e) => {
        if (e.type() === "error") errors.push(e.text());
      });
    };
    watch();
    const layout = async () =>
      assert.ok(
        await p.evaluate(
          () => document.documentElement.scrollWidth <= innerWidth,
        ),
      );
    const click = (name) =>
      p.getByRole("button", { name, exact: true }).click();
    const setLang = async (lang) => {
      await p.locator(".settings-link").click();
      await p
        .getByRole("button", {
          name: lang.toLowerCase() === "pt" ? "Português" : "English",
          exact: true,
        })
        .click();
      await p.locator(".identity-actions button[type=submit]").click();
    };
    await p.goto(url);
    await p.getByRole("button", { name: "Skip", exact: true }).click();
    await p.evaluate(async () => {
      await navigator.serviceWorker.ready;
    });
    await p.locator(".date-select").waitFor();
    assert.equal(await p.locator(".meal").count(), 0);
    assert.equal(await p.locator(".daily-card .add").count(), 4);
    const nutrition = async () => {
      await p.locator(".myprofile").click();
      await p.locator(".nutrition-link").click();
    };
    await click("Recipes");
    await p.getByRole("searchbox").fill("banana");
    await click("Filters");
    await click("Pancakes");
    assert.equal(await p.locator(".library article").count(), 4);
    await p.getByRole("spinbutton").fill("99");
    await p.getByText(/No recipes found/).waitFor();
    await p.locator(".apply-filters").click();
    await click("Clear filters");
    assert.equal(await p.locator(".library article").count(), recipes.length);
    await p.getByText("Banana pancakes", { exact: true }).click();
    await p.getByText("Directions", { exact: true }).waitFor();
    const row = p.locator(".ingredient-table tbody tr").first();
    assert.match(await row.locator("td").first().innerText(), /Banana[\s\S]*110 g/i);
    assert.equal(await row.locator("td").nth(1).innerText(), "109");
    await layout();
    await click("Close");
    await click("My plan");
    await click("Settings");
    await p.locator("#tab-2").click();
    await chooseOption(p.locator("[data-ui=select][name=risk]"), "0");
    await p.locator("#tab-1").click();
    const acc = p.locator(".likes [data-slot=accordion-trigger]").first();
    assert.equal(await acc.getAttribute("aria-expanded"), "true");
    await acc.click();
    assert.equal(await acc.getAttribute("aria-expanded"), "false");
    await acc.click();
    await click("Oats");
    await p.locator("#tab-2").click();
    await p.getByText(/Pregnancy/).waitFor();

    await click("Done");
    await click("My Profile");
    await click("Change avatar");
    await click("Avatar 3");
    assert.equal(await p.locator("[data-ui=select][name=risk],.likes").count(), 0);
    await p.getByLabel("First name").fill("Test");
    await p.getByLabel("Last name").fill("User");
    await p.setViewportSize({ width, height: 340 });
    await p.waitForTimeout(180);
    for (const text of ["Done"]) {
      const box = await p
        .getByRole("button", { name: text, exact: true })
        .boundingBox();
      assert.ok(box && box.y >= 0 && box.y + box.height <= 340);
    }
    await click("Done");
    await p.setViewportSize({ width, height: 850 });
    await click("My Profile");
    await p.getByLabel("First name").fill("Unsaved");
    assert.equal(await p.locator(".option-line.language").count(), 0);
    await click("Change avatar");
    const file = p.locator("input[type=file][accept*=image]");
    await file.setInputFiles({
      name: "broken.png",
      mimeType: "image/png",
      buffer: Buffer.from("broken"),
    });
    await p.locator(".photo-options [role=alert]").waitFor();
    await file.setInputFiles("public/icon512.png");
    await p.locator(".portrait img").waitFor();
    assert.equal(
      await p.locator(".portrait img").evaluate((a) => a.naturalWidth),
      256,
    );
    await click("Close");
    await click("Settings");
    await p.getByRole("button", { name: "Português", exact: true }).click();
    await click("English");
    await click("Close");
    await p.reload();
    await click("My Profile");
    assert.equal(await p.getByLabel("First name").inputValue(), "Unsaved");
    assert.equal(await p.getByLabel("Last name").inputValue(), "User");
    await click("Change avatar");
    assert.equal(
      await p
        .getByRole("button", { name: "Avatar 3" })
        .getAttribute("aria-pressed"),
      "false",
    );
    await file.setInputFiles("public/icon512.png");
    await p.locator(".portrait img").waitFor();
    await click("Done");
    await p.reload();
    await p.locator("header .avatar img").waitFor();
    await nutrition();
    const save = p.getByRole("button", { name: "Done" });
    const weight = p.getByLabel("Weight (kg)");
    const selectedAll = async (input) =>
      assert.ok(
        await input.evaluate(
          (f) =>
            f.selectionStart === 0 &&
            f.selectionEnd === f.value.length &&
            f.value.length > 0,
        ),
      );
    const stored = () =>
      p.evaluate(() => JSON.parse(localStorage.getItem("plateplan.v1")));
    await weight.fill("72.");
    assert.equal((await stored()).draft.raw.weight, "72.");
    await chooseOption(p.getByLabel("Snacks per day"), "3");
    await click("Close");
    await nutrition();
    assert.equal(await weight.inputValue(), "72.");
    await p.getByLabel("Age (years)").fill("");
    await p.reload();
    await nutrition();
    assert.equal(await weight.inputValue(), "72.");
    assert.equal(await p.getByLabel("Age (years)").inputValue(), "");
    assert.equal(await p.getByLabel("Snacks per day").getAttribute("value"), "3");
    await save.click();
    assert.equal((await stored()).profile, null);
    assert.equal(await p.evaluate(() => document.activeElement.name), "weight");
    await weight.fill("75");
    await p.getByLabel("Height (cm)").fill("175");
    await p.getByLabel("Age (years)").fill("30");
    await chooseOption(p.getByLabel("Snacks per day"), "1");
    if (width < 600) await weight.tap();
    else await weight.click();
    await selectedAll(weight);
    await p.keyboard.press("Tab");
    await selectedAll(p.getByLabel("Height (cm)"));
    await p.keyboard.press("Tab");
    await selectedAll(p.getByLabel("Age (years)"));
    await p.setViewportSize({ width, height: 350 });
    await p.waitForTimeout(180);
    const visibleSave = async () => {
      const box = await save.boundingBox();
      assert.ok(box && box.y > 0 && box.y + box.height <= 350);
    };
    await visibleSave();
    assert.equal(await p.locator("[data-ui=select][name=risk]").count(), 0);
    await visibleSave();
    const target = await p.locator(".daily-preview").innerText();
    for (let k = 0; k < 4; k++) {
      await click("Imperial · lb, in");
      assert.equal(await p.getByLabel("Weight (lb)").inputValue(), "165.347");
      assert.equal(await p.getByLabel("Height (in)").inputValue(), "68.898");
      assert.equal(await p.locator(".daily-preview").innerText(), target);
      await click("Metric · kg, cm");
      assert.equal(await weight.inputValue(), "75");
      assert.equal(await p.locator(".daily-preview").innerText(), target);
    }
    await click("Imperial · lb, in");
    await p.getByLabel("Height (in)").fill("175");
    await save.click();
    assert.equal((await stored()).profile.height, 175);
    assert.ok(await p.locator(".fix").isVisible());
    await p.getByLabel("Height (in)").fill("69");
    await p.getByLabel("Weight (lb)").fill("165.5");
    await visibleSave();
    await save.click();
    await p.setViewportSize({ width, height: 850 });
    await p.reload();
    await nutrition();
    assert.equal(await p.getByLabel("Weight (lb)").inputValue(), "165.5");
    await p.getByLabel("Weight (lb)").fill("250");
    assert.match(await p.locator(".daily-preview").innerText(), /BMI 36.9/);
    await save.click();
    await p.locator("[role=dialog]").waitFor({state:"detached"});
    await p.locator(".daily-card").waitFor();
    assert.equal(await p.locator(".limited").count(), 0);
    await p.reload();
    await nutrition();
    assert.equal(await p.getByLabel("Weight (lb)").inputValue(), "250");
    await click("Close");
    await click("Settings");
    await p.getByRole("button", { name: "Português", exact: true }).click();
    await click("Concluir");
    await p.reload();
    await p.getByRole("button", { name: "Meu perfil", exact: true }).waitFor();
    await layout();
    await nutrition();
    await click("Métrico · kg, cm");
    await layout();
    await p.getByLabel("Peso (kg)").fill("110");
    await click("Concluir");
    await p.locator(".daily-card").waitFor();
    assert.equal(await p.locator(".limited").count(), 0);

    await nutrition();
    assert.equal(await p.getByLabel("Peso (kg)").inputValue(), "110");
    await p.getByLabel("Peso (kg)").fill("74");
    await click("Fechar");
    await p.locator(".settings-link").click();
    await p.locator("#tab-2").click();
    await chooseOption(p.locator("[data-ui=select][name=risk]"), "1");
    await click("Fechar");
    assert.equal((await stored()).profile.risk, 1);
    await p.locator(".settings-link").click();
    await p.locator("#tab-2").click();
    assert.equal(await p.locator("[data-ui=select][name=risk]").getAttribute("value"), "1");
    await chooseOption(p.locator("[data-ui=select][name=risk]"), "1");
    await click("Concluir");
    await p.reload();
    await p.locator(".settings-link").click();
    await p.locator("#tab-2").click();
    assert.equal(await p.locator("[data-ui=select][name=risk]").getAttribute("value"), "1");
    await chooseOption(p.locator("[data-ui=select][name=risk]"), "0");
    await click("Concluir");
    await nutrition();
    assert.equal(await p.getByLabel("Peso (kg)").inputValue(), "74");
    await chooseOption(p.getByLabel("Refeições por dia"), "3");
    await chooseOption(p.getByLabel("Lanches por dia"), "2");
    await click("Concluir");
    await p.locator(".plan article").nth(4).waitFor();
    assert.equal((await stored()).profile.weight, 74);
    assert.equal((await stored()).draft, undefined);

    await p.locator(".date-select").click();
    await p.locator(".pickrow button[aria-pressed=true]").click();
    await p.locator(".calnav .today").click();
    if (await p.locator(".add").count()) {
      await p.locator(".fill").click();
      await p.click('[data-fill="variety"]');
    }
    await p.locator(".meal").first().click();
    const quick = await p
      .locator(".quick-actions button")
      .evaluateAll((nodes) =>
        nodes.map((b) => {
          const box = b.getBoundingClientRect();
          return [box.y + box.height / 2, box.right];
        }),
      );
    assert.equal(quick.length, 3);
    assert.ok(
      quick.every(
        ([center, right]) =>
          Math.abs(center - quick[0][0]) < 1 && right <= width,
      ),
    );
    await click("Remover");
    await p.locator(".add").first().click();
    await chooseFilters("Panquecas", "Ovos");
    await p.locator(".dialog .library article button").first().click();
    if (width < 1000) await p.locator(".more-meal").first().click();
    await p.locator(".fav-action:visible").first().click();
    if (width < 1000) await p.locator(".more-meal").first().click();
    await p
      .locator(".meal-menu .eaten, .row-actions .eaten:visible")
      .first()
      .click();
    await click("Consumido");
    assert.ok(parseInt(await p.locator(".ring .percentage").innerText()) > 0);
    await click("Planejado");
    const todayKey = (
      await p.locator(".date-select").getAttribute("aria-label")
    ).split(" · ")[1];
    const original = (await stored()).calendar[todayKey].meals[0];
    assert.ok(original.eaten && original.manual);
    await p.locator(".date-select").click();
    await click("Próxima semana");
    await p.locator(".add").first().click();
    await chooseFilters("Panquecas", "Ovos");
    await p.locator(".dialog .library article button").first().click();
    const futureKey = (
      await p.locator(".date-select").getAttribute("aria-label")
    ).split(" · ")[1];
    const manual = (await stored()).calendar[futureKey].meals[0];
    await click("Preencher");
    await p.click('[data-fill="variety"]');
    assert.deepEqual((await stored()).calendar[futureKey].meals[0], manual);

    await click("Semana");
    await p.locator(".date-select").click();
    await p.locator("button.pickrow[aria-pressed=true]").click();
    await click("Preencher");
    await p.click('[data-fill="variety"]');
    await layout();
    assert.equal(await p.locator(".tile:not(.vacant)").count(), 35);
    const beforeCopy = (await stored()).calendar;
    await click("Repetir dia");
    assert.ok(
      await p.getByRole("button", { name: "Confirmar cópia" }).isDisabled(),
    );
    await p.locator(".source-grid button").first().click();
    await p.locator(".copy fieldset button").nth(1).click();
    assert.ok(await p.locator(".copy [role=alert]").isVisible());
    await click("Cancelar");
    assert.deepEqual((await stored()).calendar, beforeCopy);
    await setLang("EN");
    await click("Repeat day");
    await p.locator(".source-grid button").first().click();
    await p.locator(".copy fieldset button").nth(1).click();
    await p.locator(".copy fieldset button").nth(2).click();
    await click("Confirm copy");
    await p.reload();
    await p.getByText("Planned", { exact: true }).waitFor();
    const futureDays = Object.keys((await stored()).calendar)
      .sort()
      .slice(-7);
    const afterCopy = (await stored()).calendar;
    for (const n of [1, 2])
      assert.deepEqual(
        afterCopy[futureDays[n]].meals.map((m) => m.id),
        beforeCopy[futureDays[0]].meals.map((m) => m.id),
      );
    await setLang("PT");
    await click("Semana");
    const cells = () =>
      p.locator(".tile").evaluateAll((tiles) =>
        tiles.map((t) => {
          const r = t.getBoundingClientRect();
          return [r.x, r.y, r.width, r.height];
        }),
      );
    const originalBoxes = await cells();
    if (width <= 760) await p.locator(".legend-trigger").click();
    else {
      assert.equal(await p.locator(".legend-trigger").count(), 0);
      assert.equal(
        await p.locator("#weekly-highlights [aria-pressed]:visible").count(),
        8,
      );
    }
    assert.ok(await p.locator(".reset-highlights").isHidden());
    const sweet = p.getByRole("button", { name: "Doce", exact: true });
    if (width < 600) await sweet.tap();
    else await sweet.click();
    assert.equal(await sweet.getAttribute("aria-pressed"), "true");
    assert.ok((await p.locator("[data-highlight=on]").count()) > 0);
    assert.ok((await p.locator("[data-highlight=off]").count()) > 0);
    const egg = p.getByRole("button", { name: "Ovos", exact: true });
    await egg.focus();
    await p.keyboard.press("Space");
    assert.equal(await p.locator(".keyline [aria-pressed=true]").count(), 2);
    await egg.click();
    await sweet.click();
    assert.ok(await p.locator(".reset-highlights").isHidden());
    await sweet.click();
    assert.ok(await p.locator(".reset-highlights").isVisible());
    await click("Limpar");
    assert.ok(await p.locator(".reset-highlights").isHidden());
    assert.equal(await p.locator("[data-highlight]").count(), 0);
    assert.deepEqual(await cells(), originalBoxes);
    await p.keyboard.press("Escape");
    await click("Lista de compras");
    await click("Preparo Beta");
    await click("Semana inteira");
    await p.locator(".prep-grid").waitFor();
    assert.equal(await p.locator(".box").count(), 35);
    await p.getByLabel("Congelar").check();
    await click("Expandir");
    await layout();
    await setLang("EN");
    await p.getByText("Full week").waitFor();
    await p.locator(".prep-heading .subnav button").first().click();
    const checkbox = p.locator(".cart .buy-row input").first();
    await checkbox.check();
    await layout();
    await p.reload();
    await p.locator("header nav button").last().click();
    await p.locator(".prep-heading .subnav button").first().click();
    assert.ok(await checkbox.isChecked());
    await setLang("PT");
    assert.ok(await checkbox.isChecked());
    await click("Desmarcar");
    await layout();
    await click("Preparo Beta");
    await setLang("EN");
    await click("Expand all");
    assert.equal(await p.locator(".box").count(), 35);
    await setLang("PT");
    await click("Plano");
    await click("Dia");
    await p.locator(".date-select").click();
    await click("Semana anterior");
    assert.deepEqual((await stored()).calendar[todayKey].meals[0], original);
    await click("Favoritos");
    assert.equal(await p.locator(".library article").count(), 1);
    await p.close();
    await c.setOffline(true);
    p = await c.newPage();
    watch();
    await p.goto(url);
    await p.getByRole("button", { name: "Meu perfil", exact: true }).waitFor();
    assert.deepEqual((await stored()).calendar[todayKey].meals[0], original);
    await click("Favoritos");
    await p.locator(".library article button").first().click();
    await p.getByText("Ingredientes", { exact: true }).waitFor();
    assert.equal(
      await p.locator(".ingredient-table tbody td").first().innerText(),
      "110 g de banana",
    );
    await layout();
    await click("Fechar");
    await p.locator(".settings-link").click();
    await p.locator("#tab-1").click();
    await chooseOption(p.locator("[data-ui=select][name=diet]"), "2");
    await click("Concluir");
    await p.locator(".settings-link").click();

    await p.locator("#tab-1").click();
    await click("Tofu");
    await click("Concluir");
    assert.ok((await stored()).profile.likes.includes(10));

    assert.deepEqual((await stored()).calendar[todayKey].meals[0], original);
    await click("Favoritos");
    assert.equal(await p.locator(".library article").count(), 0);
    await click("Plano");
    await p.locator(".date-select").click();
    await click("Próxima semana");
    await click("Semana");
    if (await p.locator(".vacant").count()) {
      await click("Preencher");
      await p.click('[data-fill="variety"]');
    }
    const first = p.locator(".tile").first();
    await first.focus();
    assert.ok(await p.locator(".peek").isVisible());
    if (width < 600) await first.tap();
    else await first.click();
    await p.locator(".dialog").waitFor({state:"detached"});
    await p.locator(".peek-open").click();
    await p.locator(".intro .icon").click();
    await p.locator(".swap-link").first().click();

    await chooseFilters("Panquecas", "Banana");
    assert.equal(await p.locator(".dialog .library article").count(), 2);
    await p.locator(".dialog .library article button").first().click();
    assert.equal((await stored()).profile.diet, 2);
    const chosenDate = (
      await p.locator(".date-select").getAttribute("aria-label")
    ).split(" · ")[1];
    await p.reload();
    await p.getByRole("button", { name: "Meu perfil", exact: true }).waitFor();
    assert.ok(
      (await p.locator(".date-select").getAttribute("aria-label")).endsWith(
        chosenDate,
      ),
    );
    await click("Semana");
    assert.equal(await p.locator(".tile").count(), 35);
    await p.locator(".settings-link").click();
    await p.locator("#tab-1").click();
    await chooseOption(p.locator("[data-ui=select][name=diet]"), "1");
    await click("Concluir");
    await click("Favoritos");
    assert.equal(await p.locator(".library article").count(), 2);
    assert.deepEqual(errors, []);
    console.log(
      width,
      "OK · perfil, trocas, favoritos, 7 dias, persistência e offline",
    );
    await c.close();
  }
} finally {
  await b.close();
}
