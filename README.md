# PortionQuilt

A bilingual meal planner built with Next.js App Router, React, Tailwind CSS, shadcn/ui Button and Radix Dialog. English is the default. Choose Português in My Profile for Brazilian Portuguese.

## Local development

Use Node.js 24+ and npm. Run `npm ci`, then `npm run dev`. The local URL is http://127.0.0.1:5184. Use a separate browser profile for development if a production service worker is already installed.

## Production

Run `npm run build` followed by `npm start` for local review. The build generates public/sw.js using the Next build ID. On a managed Next.js host, set the build command to `npm run build` and serve the app at the origin root over HTTPS. For a self-hosted container, use `npx next start -H 0.0.0.0 -p "$PORT"` after building. The npm start script binds only to local loopback.

Install from the browser menu after the first online load. Open Settings and wait for the offline indicator before disconnecting. External reference links require internet.

## Verification

- `npm test` checks targets, safety rules, portion calculations and weekly swaps.
- `npm run check` runs Playwright against the running production app using locally installed Chrome in isolated contexts. Override APP_URL to change the origin.

- `npm run layout` compares navigation geometry in both languages and checks dashboard dimensions at 320, 390, 1366 and 1600 pixels.

## Data and scope

The app stores a confirmed profile, optional 256 px photo, nutrition drafts, units, language, favorites and dated meal records in localStorage under the original storage key for backward compatibility. Nutrition drafts persist on input. Identity, photo, language and food preferences in My Profile are committed on Save. Profile validity and eligibility for automated recommendations are checked separately. Clearing site data deletes everything. There is no cloud sync, account, encryption or analytics. Avoid shared browser profiles for sensitive information.

The planner stores meals by local calendar date. The first load migrates legacy weekday choices into the current week. Weekly filling skips past dates. A confirmed copy overwrites only matching, compatible and uneaten slots on chosen destinations. Historical portions are preserved on profile changes. Nutrition values are approximate. The ingredient table uses typical values per 100 g. Energy uses 4/4/9 kcal per gram. Portions prioritize energy and then macronutrient fit. The Settings page explains screening rules and assumptions. Each adapted recipe links to its inspiration. This tool does not provide medical care, allergy checks or individual dietary prescriptions.

## Meal prep and shopping

Choose 2–7 days in Meal Prep, or use the whole calendar week. Each planned serving counts as one container, including snacks. Eaten meals are excluded by default. Choose meals by recipe or by individual serving. Tap an ingredient for a shared batch with compatible preparation methods and allocation by recipe, date and meal. Open a recipe to finish the selected portions. Done saves progress on this device for the current batch composition. Changed quantities require a fresh confirmation. Grams describe the ingredient state shown before assembly. Final cooked yields vary. The shopping checklist uses the same dates. It rounds converted raw or dry weights up after aggregation, using the UFV reference linked in the app. Where no factor is available, buy the stated prepared amount. Check marks remember the amount purchased per ingredient and starting date. If the selection grows, Remaining shows the additional amount needed. All lets you review or uncheck purchases.

## Responsive checks

Run `node scripts/kitchen.mjs` for batch and grocery workflows, `node scripts/settings.mjs` for settings and recipe details, and `node scripts/charts.mjs` for planned and consumed totals. Run `npm run mobile` for Chrome checks in English and Portuguese at 320, 375, 390, 430, 768, 820 and 1366 pixels. Run `node scripts/geometry.mjs` to compare header, body and footer alignment in the weekly mobile calendar. These tests emulate touch and screen size. They do not cover physical iOS or Android keyboards, browser-specific install menus or printer drivers. Small screens scroll vertically to keep all actions available.
