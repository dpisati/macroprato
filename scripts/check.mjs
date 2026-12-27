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
    await p.goto(url);
    await p.getByText(/Available offline/).waitFor();
    await p.getByText("Daily overview", { exact: true }).waitFor();
    await click("Recipes");
    await p.locator(".library article button").first().click();
    await p.getByText("Directions", { exact: true }).waitFor();
    await click("Close");
    await click("My plan");

    await click("Set up my profile");
    const save = p.getByRole("button", { name: "Save profile" });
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
    await p.getByLabel("Meals per day").selectOption("6");
    await click("Close");
    await click("Set up my profile");
    assert.equal(await weight.inputValue(), "72.");
    await p.getByLabel("Age (years)").fill("");
    await p.reload();
    await click("Set up my profile");
    assert.equal(await weight.inputValue(), "72.");
    assert.equal(await p.getByLabel("Age (years)").inputValue(), "");
    assert.equal(await p.getByLabel("Meals per day").inputValue(), "6");
    await save.click();
    assert.equal((await stored()).profile, null);
    assert.equal(await p.evaluate(() => document.activeElement.name), "weight");
    await weight.fill("75");
    await p.getByLabel("Age (years)").fill("30");
    await p.getByLabel("Meals per day").selectOption("4");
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
    await p.getByLabel(/Pregnancy/).selectOption("0");
    await visibleSave();
    const target = await p.locator(".preview").innerText();
    for (let k = 0; k < 4; k++) {
      await click("Imperial · lb, in");
      assert.equal(await p.getByLabel("Weight (lb)").inputValue(), "165.347");
      assert.equal(await p.getByLabel("Height (in)").inputValue(), "68.898");
      assert.equal(await p.locator(".preview").innerText(), target);
      await click("Metric · kg, cm");
      assert.equal(await weight.inputValue(), "75");
      assert.equal(await p.locator(".preview").innerText(), target);
    }
    await click("Imperial · lb, in");
    await p.getByLabel("Height (in)").fill("175");
    await save.click();
    assert.equal((await stored()).profile, null);
    assert.ok(await p.locator(".fix").isVisible());
    await p.getByLabel("Height (in)").fill("69");
    await p.getByLabel("Weight (lb)").fill("165.5");
    await visibleSave();
    await save.click();
    await p.setViewportSize({ width, height: 850 });
    await p.reload();
    await click("Edit profile");
    assert.equal(await p.getByLabel("Weight (lb)").inputValue(), "165.5");
    await p.getByLabel("Weight (lb)").fill("250");
    assert.match(await p.locator(".preview").innerText(), /BMI 36.9/);
    await save.click();
    assert.equal(await p.locator("[role=dialog]").count(), 0);
    await p.locator(".limited").waitFor();
    await p.reload();
    await click("Edit profile");
    assert.equal(await p.getByLabel("Weight (lb)").inputValue(), "250");
    await click("Close");
    await click("PT");
    await layout();
    await click("Editar perfil");
    await click("Métrico · kg, cm");
    await layout();
    await p.getByLabel("Peso (kg)").fill("110");
    await click("Salvar perfil");
    await p.locator(".limited").waitFor();
    assert.match(await p.locator(".limited h2").innerText(), /IMC 35,8/);
    await click("Editar perfil");
    assert.equal(await p.getByLabel("Peso (kg)").inputValue(), "110");
    await p.getByLabel("Peso (kg)").fill("74");
    await p.getByLabel(/Gestação/).selectOption("1");
    await click("Fechar");
    assert.equal((await stored()).profile.risk, 0);
    assert.equal((await stored()).draft.fields.risk, 1);
    await p.reload();
    await click("Editar perfil");
    assert.equal(await p.getByLabel(/Gestação/).inputValue(), "1");
    assert.equal(await p.getByLabel("Peso (kg)").inputValue(), "74");
    await click("Salvar perfil");
    await p.locator(".limited").waitFor();
    await click("Editar perfil");
    assert.equal(await p.getByLabel(/Gestação/).inputValue(), "1");
    await p.getByLabel(/Gestação/).selectOption("0");
    await p.getByLabel("Refeições por dia").selectOption("5");
    await click("Salvar perfil");
    await p.locator(".plan article").nth(4).waitFor();
    assert.equal((await stored()).profile.weight, 74);
    assert.equal((await stored()).draft, undefined);
    await click("Trocar Café da manhã");
    await p
      .locator(".library article")
      .nth(2)
      .locator("button")
      .first()
      .click();
    await p.locator(".plan article .icon").first().click();
    await click("Repetir dia");
    const titles = () => p.locator(".meal b").allTextContents();
    const selected = await titles();
    assert.equal(selected[0], "Crepioca com cottage");
    for (let i = 0; i < 7; i++) {
      await p.locator(".days button").nth(i).click();
      assert.deepEqual(await titles(), selected);
    }
    await click("Semana");
    assert.equal(await p.locator(".tile").count(), 35);
    await layout();
    await click("Dia");
    await click("Favoritos");
    assert.equal(await p.locator(".library article").count(), 1);
    await p.close();
    await c.setOffline(true);
    p = await c.newPage();
    watch();
    await p.goto(url);
    await p.getByText("Editar perfil").waitFor();
    assert.deepEqual(await titles(), selected);
    await click("Favoritos");
    await p.locator(".library article button").first().click();
    await p.getByText("Ingredientes", { exact: true }).waitFor();
    await layout();
    await click("Fechar");
    await click("Editar perfil");
    assert.equal(await p.getByLabel(/Peso \(kg/).inputValue(), "74");
    await p.locator("select[name=diet]").selectOption("2");
    await click("Salvar perfil");
    await click("Favoritos");
    assert.equal(await p.locator(".library article").count(), 0);
    await click("Meu plano");
    await click("Semana");
    await layout();
    const first = p.locator(".tile").first();
    await first.focus();
    assert.ok(await p.locator(".peek").isVisible());
    if (width < 600) await first.tap();
    else await first.click();
    await p.locator(".intro .icon").click();
    await p.locator(".swap-link").click();
    await click("Só Seg");
    assert.equal(
      await p.getByRole("button", { name: "Ovos", exact: true }).count(),
      0,
    );
    await click("Panquecas");
    await click("Banana");
    assert.equal(await p.locator(".dialog .library article").count(), 1);
    await p.locator(".dialog .library article button").first().click();
    assert.equal((await stored()).profile.repeat, false);
    assert.equal((await stored()).profile.diet, 2);
    assert.equal((await stored()).swaps["0-0"], 12);
    await p.reload();
    await p.getByText("Editar perfil").waitFor();
    await click("Semana");
    assert.equal(await p.locator(".tile").count(), 35);
    await click("Editar perfil");
    await p.locator("select[name=diet]").selectOption("1");
    await click("Salvar perfil");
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
