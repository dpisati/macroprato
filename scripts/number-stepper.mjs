import { chromium, webkit } from "playwright";
import { demo } from "../src/plan.ts";
import assert from "node:assert/strict";
await Promise.all(
  [chromium, webkit].map(async (e) => {
    const b = await e.launch(e === chromium ? { channel: "chrome" } : {});
    try {
      for (let width of [1440, 320]) {
        let touch = width === 320,
          pt = touch === (e === webkit);
        let p = await b.newPage({
          viewport: { width, height: 844 },
          hasTouch: touch,
          colorScheme: pt ? "light" : "dark",
          reducedMotion: "reduce",
        });
        p.setDefaultTimeout(4300);
        await p.addInitScript(
          (d) => localStorage.setItem("plateplan.v1", JSON.stringify(d)),
          { profile: demo, pt, dark: pt, calendar: {}, favs: [], swaps: {} },
        );
        await p.goto(process.env.BASE_URL || "http://127.0.0.1:5184");
        await p.click(".myprofile");
        await p.click(".nutrition-link");
        await p.waitForSelector(".macro-pie");
        let reference;
        async function check(id, val) {
          let l = p.locator("#" + id);
          await l[touch ? "tap" : "click"]();
          let m = await l.evaluate((x) => {
            let s = getComputedStyle(x),
              r = x.getBoundingClientRect(),
              [a, b] = Array.from(
                x.closest(".count-stepper").querySelectorAll("button"),
                (i) => i.getBoundingClientRect(),
              );
            return [
              s.textAlign,
              s.paddingLeft,
              s.paddingRight,
              r.width,
              r.height,
              a.height,
              b.height,
              Math.round(r.y - a.y),
              Math.round(b.y - r.y),
              Math.round(r.x + r.right - a.right - b.x),
            ];
          });
          const style = await l.evaluate(x => {
            const s = getComputedStyle(x);
            return [s.backgroundColor, s.fontSize, s.fontWeight, s.borderRadius, s.color];
          });
          if (!pt) assert.equal(style[0], "rgb(255, 255, 255)");
          reference ??= style;
          assert.deepEqual(style, reference);
          assert.equal(m[0], "center");
          assert.equal(m[1], m[2]);
          assert.deepEqual(m.slice(4), [m[4], m[4], m[4], 0, 0, 0]);
          await p.keyboard.type(val);
          assert.equal(await l.inputValue(), val);
        }
        await check("nutrition-count", "4");
        await check("nutrition-snacks", "2");
        await p.locator(".macro-chart dt button").last().click();
        await p.waitForSelector("#split-percent");
        await p.waitForTimeout(250);
        await check("split-percent", "41");
        await check("split-grams", "135.5");
        await p.reload();
        await p.click(".settings-link");
        await p.click("#tab-1");
        await check("food-daily", "5");
        await check("food-snacks", "2");
        await p.keyboard.press("ArrowDown");
        assert.equal(await p.inputValue("#food-snacks"), "1");
        await p.close();
      }
    } finally {
      await b.close();
    }
  }),
);
