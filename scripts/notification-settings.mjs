import { demo } from "../src/plan.ts";
import { editMeal, emptyDay } from "../src/calendar.ts";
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
        await p.addInitScript(
          ({ pt, data }) => {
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
                writable: true,
                value: async (title, opts) => {
                  window.alerts.push([title, opts.body]);
                },
              },
            );
            if (!localStorage.getItem("plateplan.v1"))
              localStorage.setItem("plateplan.v1", JSON.stringify(data));
          },
          {
            pt,
            data: {
              pt,
              profile: demo,
              calendar: { "2027-01-04": editMeal(emptyDay(demo), 0, 47) },
            },
          },
        );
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
        const gear = () => click(".settings-link");
        const save = () => click(".identity-actions [type=submit]");
        const toggle = ".alert-setting [role=switch]";
        await gear();
        await p.waitForSelector(toggle + ":enabled");
        assert.equal(await p.evaluate(() => window.asked), 0);
        if (process.env.PREVIEW)
          await p.screenshot({
            path: process.env.PREVIEW + "/gear" + width + pt + ".png",
          });
        await click(toggle);
        await p.waitForSelector(toggle + "[aria-checked=true]");
        assert.equal(await p.evaluate(() => window.asked), 1);
        await save();
        await click(".meal strong");
        await click(".timing summary");
        await p.fill("input[type=time]", "09:02");
        await click(".notify");
        await p.locator(".notify[aria-pressed=true]").waitFor();
        await close();
        await gear();
        await click(toggle);
        await click(".profile-dialog .ui-close");
        assert.equal((await stored()).alertsPaused, true);
        await p.reload();
        await ready();
        await step(2);
        assert.equal(await p.evaluate(() => window.alerts.length), 0);
        assert.ok((await meal()).remind);
        await click(".meal strong");
        await click(".timing summary");
        assert.ok(await p.locator(".notify").isDisabled());
        assert.ok(await p.locator(".timing a[download]").isVisible());
        await close();
        await gear();
        await click(toggle);
        await save();
        await step(2);
        assert.equal(await p.evaluate(() => window.alerts.length), 1);
        await p.evaluate(() => {
          Notification.permission = "denied";
          window.dispatchEvent(new Event("focus"));
        });
        await gear();
        await p.waitForSelector(toggle + ":enabled[aria-checked=false]");
        assert.match(
          await p.innerText("#alert-note"),
          /Toque para tentar|Tap to retry/,
        );
        assert.equal(await p.evaluate(() => window.asked), 0);
        await close();
        await p.addInitScript(() => {
          ServiceWorkerRegistration.prototype.showNotification = undefined;
        });
        await p.reload();
        await ready();
        await gear();
        await p.waitForSelector(toggle + ":disabled");
        assert.match(
          await p.locator("#alert-note").innerText(),
          /Indisponíveis|Unavailable/,
        );
        console.log(width, pt, "OK");
        await p.close();
      }
    }),
  );
} finally {
  await browser.close();
}
