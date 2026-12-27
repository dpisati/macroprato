import assert from "node:assert/strict";
import { chromium } from "playwright";
const browser = await chromium.launch({ channel: "chrome" });
try {
  await Promise.all(
    [320, 390, 1366].map(async (width) => {
      for (const pt of [false, true]) {
        const p = await browser.newPage({
          viewport: { width, height: 810 },
          isMobile: width <= 760,
          hasTouch: width <= 760,
        });
        p.setDefaultTimeout(5500);
        await p.addInitScript((pt) => {
          const NativeDate = Date;
          window.minute = 0;
          class FakeDate extends NativeDate {
            constructor(...a) {
              if (a.length) super(...a);
              else super(2027, 0, 4, 9, window.minute, 1);
            }
            static now() {
              return +new FakeDate();
            }
          }
          window.Date = FakeDate;
          window.alerts = [];
          window.asked = 0;
          Object.defineProperty(window, "Notification", {
            value: {
              permission: sessionStorage.allowed || "default",
              requestPermission: async () => {
                window.asked++;
                return (Notification.permission = sessionStorage.allowed =
                  "granted");
              },
            },
          });
          Object.defineProperty(
            ServiceWorkerRegistration.prototype,
            "showNotification",
            {
              value: async (title, opts) => {
                window.alerts.push([title, opts.body]);
              },
            },
          );
          if (!localStorage.getItem("plateplan.v1"))
            localStorage.setItem("plateplan.v1", JSON.stringify({ pt }));
        }, pt);
        await p.goto(process.env.APP_URL || "http://127.0.0.1:5184");
        const ready = async () => {
          await p.evaluate(async () => {
            await navigator.serviceWorker.ready;
          });
          await p.locator(".meal").first().waitFor();
        };
        await ready();
        const click = async (s) => p.locator(s).first().click();
        const close = async () => {
          await p.keyboard.press("Escape");
          await p.locator(".dialog").waitFor({ state: "hidden" });
        };
        const stored = () =>
          p.evaluate(() => JSON.parse(localStorage["plateplan.v1"]));
        const meal = async () =>
          (await stored()).calendar["2027-01-04"].meals[0];
        const step = async (i) => {
          await p.evaluate((i) => {
            window.minute = i;
            document.dispatchEvent(new Event("visibilitychange"));
          }, i);
          await p.waitForTimeout(150);
        };
        if (process.env.PREVIEW && pt && width === 320) {
          await p.evaluate(() => {
            const div = document.createElement("div");
            div.id = "marks";
            div.style.cssText =
              "display:flex;gap:12px;align-items:center;background:white;padding:12px;width:160px";
            for (const n of [16, 24, 48]) {
              const el = document.createElement("img");
              el.src = n === 48 ? "/maskable.png" : "/icon.svg";
              el.width = n;
              el.height = n;
              div.append(el);
            }
            document.body.prepend(div);
          });
          await p
            .locator("#marks")
            .screenshot({ path: process.env.PREVIEW + "/marks.png" });
          await p.locator("#marks").evaluate((el) => el.remove());
        }
        await click(".settings-link");
        await p.locator("#tab-2").click();
        await p.selectOption("[name=risk]", "0");
        await click(".identity-actions [type=submit]");
        await click(".myprofile");
        await click(".nutrition-link");
        await p.fill("[name=weight]", "72.1234");
        await p.fill("[name=height]", "17,");
        await close();
        await click(".settings-link");
        await click(".units button:last-child");
        await click(".identity-actions .cancel");
        assert.ok(!(await stored()).imperial);
        await click(".settings-link");
        await click(".units button:last-child");
        await click(".identity-actions [type=submit]");
        await p.reload();
        await ready();
        await click(".myprofile");
        await click(".nutrition-link");
        assert.ok(
          Math.abs(
            Number((await p.inputValue("[name=weight]")).replace(",", ".")) -
              72.1234 / 0.45359237,
          ) < 0.001,
        );
        await click(".units button:first-child");
        assert.equal(await p.inputValue("[name=height]"), "17,");
        assert.equal(await p.inputValue("[name=weight]"), "72.1234");
        await close();
        await click(".meal");
        await click(".timing summary");
        await p.fill("input[type=time]", "09:02");
        assert.equal(await p.evaluate(() => window.asked), 0);
        await click(".notify");
        await p.locator(".notify[aria-pressed=true]").waitFor();
        assert.equal(await p.evaluate(() => window.asked), 1);
        assert.ok((await meal()).remind);
        const ics = decodeURIComponent(
          await p.locator(".timing a").getAttribute("href"),
        );
        assert.match(ics, /DTSTART:20270104T090200/);
        assert.match(ics, /TRIGGER:PT0S/);
        await close();
        await p.reload();
        await ready();
        await click(".view-switch button:first-child");
        assert.equal(
          await p.locator(".tile time").first().innerText(),
          "09:02",
        );
        await click(".tile");
        await click(".peek-open");
        await click(".timing summary");
        await p.fill("input[type=time]", "09:03");
        await click(".quick-actions .swap-link");
        const before = (await meal()).id;
        await p
          .locator(".dialog .library article button:first-child")
          .nth(1)
          .click();
        assert.equal((await meal()).time, "09:03");
        assert.notEqual(before, (await meal()).id);
        await step(2);
        assert.equal(await p.evaluate(() => window.alerts.length), 0);
        await step(3);
        await step(3);
        assert.equal(await p.evaluate(() => window.alerts.length), 1);
        const alert = await p.evaluate(() => window.alerts[0]);
        assert.equal(alert[0], "MealMate");
        assert.match(alert[1], /09:03/);
        await click(".tile");
        await click(".peek-open");
        await click(".timing summary");
        await p.fill("input[type=time]", "09:04");
        await click(".meal-actions button");
        await step(4);
        assert.equal(await p.evaluate(() => window.alerts.length), 1);
        await click(".meal-actions button");
        await p.fill("input[type=time]", "09:05");
        await click(".quick-actions .remove");
        await step(5);
        assert.equal((await meal()).remind, false);
        assert.ok(!(await meal()).eaten);
        console.log(width, pt, alert, "OK");
        await p.close();
      }
    }),
  );
} finally {
  await browser.close();
}
