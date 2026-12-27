# MealMate

**[Open MealMate at meal.pisati.dev](https://meal.pisati.dev/)**

Plan meals for the day or week, adjust portions and turn your plan into a shopping list. MealMate runs in English and Brazilian Portuguese. You can install it from your browser and use it without an account.

**[Abrir o MealMate](https://meal.pisati.dev/)** · Para usar em português, abra **Settings → General → Language** e escolha **Português**.

## Getting started

1. Complete your nutrition profile or skip it to explore 118 recipes and 28 quick snacks and café options. Filter by diet, meal, ingredients or minimum protein.
2. Tap **+** on a recipe to choose a date and meal. Review your plan in **Day** or **Week** view.
3. Compare **Planned** and **Eaten**. If your profile supports targets, use **Hit macros** to preview adjustments before applying them.
4. Open **Tools** to prepare meals in batches, check off groceries or print your plan.

Your profile and plans stay in this browser. Hosting and third-party video requests involve technical data. See [Privacy and safety](SAFETY.md). Use the same address and browser to return to your plan. Once **Settings → About** shows **Available offline**, recipes and photos work offline. YouTube videos and external sources require an internet connection.

MealMate is a planning tool. Its estimates cannot replace care from a doctor or dietitian. [BMI is a screening measure](https://www.cdc.gov/bmi/about/index.html) and cannot distinguish fat, muscle and bone. See **Settings → About** for calculation methods and limitations.

## Technology

Next.js App Router, React, Tailwind CSS, shadcn/ui and Radix Dialog.

## Local development

Use Node.js 24+ and npm. Run `npm ci`, then `npm run dev`. The local URL is http://127.0.0.1:5184. Use a separate browser profile for development if a production service worker is already installed.

## Production

Run `npm run build` followed by `npm start` for local review. The build generates public/sw.js using the Next build ID. On a managed Next.js host, set the build command to `npm run build` and serve the app at the origin root over HTTPS. For a self-hosted container, use `npx next start -H 0.0.0.0 -p "$PORT"` after building. The npm start script binds only to local loopback.

## Verification

- `npm test` checks targets, safety rules, portion calculations and weekly swaps.
- `npm run check` runs Playwright against the running production app using locally installed Chrome in isolated contexts. Override APP_URL to change the origin.

- `npm run layout` compares navigation geometry in both languages and checks dashboard dimensions at 320, 390, 1366 and 1600 pixels.

## Data and scope

The app stores a confirmed profile, optional 256 px photo, nutrition drafts, units, language, favorites and dated meal records in localStorage under the original storage key for backward compatibility. Nutrition drafts persist on input. My Profile saves identity and photo. Settings saves language, measurement units, fill preferences and health screening. The nutrition form shares the unit preference and keeps partially entered drafts. Profile validity and eligibility for automated recommendations are checked separately. Clearing site data deletes everything. There is no cloud sync, account, encryption or analytics. Avoid shared browser profiles for sensitive information.

The planner stores meals by local calendar date. The first load migrates legacy weekday choices into the current week. Weekly filling skips past dates. A confirmed copy overwrites only matching, compatible and uneaten slots on chosen destinations. Historical portions are preserved on profile changes. Nutrition values are approximate. The ingredient table uses typical values per 100 g. Energy uses 4/4/9 kcal per gram. Portions prioritize energy and then macronutrient fit. The Settings dialog explains screening rules and assumptions. Each adapted recipe links to its inspiration. This tool does not provide medical care, allergy checks or individual dietary prescriptions.

## Meal reminders

Use **Settings → General → Meal reminders** to pause or resume all scheduled alerts on this device. Save to apply. Set a time and enable the alert on each meal you want to hear about. Alerts need browser permission and the app open and active. Pausing keeps your meal times and leaves exported calendar alarms unchanged.

## Meal prep and shopping

Meal prep and Shopping list share one date picker. Tools defaults to all seven days of the current week, Monday through Sunday. Choose 2–7 days or a different start date in either tab. Switching tabs keeps your selection. Each planned serving counts as one container, including snacks. Eaten meals are excluded by default. Choose meals by recipe or by individual serving. Tap an ingredient for a shared batch with compatible preparation methods and allocation by recipe, date and meal. Open a recipe to finish the selected portions. Done saves progress on this device for the current batch composition. Changed quantities require a fresh confirmation. Grams describe the ingredient state shown before assembly. Final cooked yields vary. The shopping checklist uses the same dates. It rounds converted raw or dry weights up after aggregation, using the UFV reference linked in the app. Where no factor is available, buy the stated prepared amount. Check marks remember the amount purchased per ingredient and starting date. If the selection grows, Remaining shows the additional amount needed. All lets you review or uncheck purchases.

## Responsive checks

Run `node scripts/kitchen.mjs` for batch and grocery workflows, `node scripts/settings.mjs` for settings and recipe details, and `node scripts/charts.mjs` for planned and consumed totals. Run `npm run mobile` for Chrome checks in English and Portuguese at 320, 375, 390, 430, 768, 820 and 1366 pixels. Run `node scripts/geometry.mjs` to compare header, body and footer alignment in the weekly mobile calendar. These tests emulate touch and screen size. They do not cover physical iOS or Android keyboards, browser-specific install menus or printer drivers. Small screens scroll vertically to keep all actions available.

## Local reminders

Open a calendar meal in Day or Week and use Set time. Times use local wall time per date and slot. A swap retains the slot time. Removing the recipe disables its alert. Eaten meals are skipped. Turn alert on requests browser permission on demand. The open page checks the current minute and uses service worker notifications. No push backend receives your data. Suspended or closed apps can miss alarms. See [browser timer limits](https://developer.mozilla.org/en-US/docs/Web/API/Window/setTimeout#timeouts_in_inactive_tabs) and [web notifications](https://developer.mozilla.org/en-US/docs/Web/API/Notifications_API/Using_the_Notifications_API).

For reminders outside the app, import the .ics event and verify the alarm. This exports a local-time, 30-minute event with a display alarm at its start. Calendar clients can ignore imported alarms. Imported copies are independent. Edit or delete them in the calendar and avoid enabling two alarms for the same meal.

Run `node scripts/reminders.mjs` for isolated Chrome tests with simulated permissions and notifications. Regenerate PNGs from the transparent heart SVG with `node scripts/icons.cjs`.

## Week structure

Settings → Food sets 1–6 meals for all days or each weekday individually. Repeat day opens a weekly photo picker. In day view the selected date is the destination. In week view choose one or more destination dates. Changing the daily count in the nutrition profile returns to uniform days. Past records stay fixed. Existing timed, manual or eaten meals take priority if reducing the number of slots. A day with more protected meals than requested retains those meals. Run `node scripts/weekly.mjs` and `node scripts/table.mjs` to check weekly settings and the shared nutrition columns.

## Recipe library and components

The 118 recipes are adaptations. See the source and credits in each recipe and [photo credits](PHOTO_CREDITS.md) for image licenses. Each image is cached locally for offline use. Prepared weights and nutritional estimates can vary by brand and method.

Use the exports in src/ui for shared controls. Segmented groups use ToggleButton with aria-pressed, or role=tab with aria-selected and keyboard navigation for tab panels. Use Pill for multiselect filters, Badge for static macro values, Select for native choices, Checkbox for checklist states, and Button for actions. Edit shared colors and sizing in src/ui/primitives.css.

Run `node scripts/audit.mjs` to verify BMI navigation, Tuesday to Friday copying, calendar contrast, full-width controls and all 142 offline photographs.

## Manual planning and daily adjustments

A new calendar starts empty. Use + in Recipes to select a date and one or more meals. When automatic targets are unavailable, Recipes opens first and My plan uses standard servings. Planned and Eaten show nutritional estimates. Estimated burn opens the nutrition profile.

Hit macros adjusts ingredient weights in whole grams for meals already on the day. Suggest swaps considers alternatives for that meal type and diet. Both show a preview and keep eaten meals fixed. The bounded search can miss an exact match. Portions only scales each dish proportionally. Suggest snack checks available slots and remaining calories against the saved profile. Missing profile details open the nutrition form. Apply adjustments and add snacks on any calendar date. Only the selected day changes. Previously eaten meals stay fixed.

Print from Tools to save a branded PDF for the selected dates and meals. The shopping report includes checked items. Run node scripts/hit.mjs and node scripts/manual.mjs for browser tests.

Run `node scripts/icons.cjs` to generate white-on-green installation icons and portrait launch screens from the transparent green header logo.

### Personal meals (beta)
In Recipes, choose Create meal. Combine ingredients or enter a product label per 100 g or per weighed serving. Camera frames stay on the device. Scanning or looking up a barcode sends the number through MealMate to [Open Food Facts](https://world.openfoodfacts.org/) (ODbL). Coverage varies. Check the package and enter missing values manually.

In Settings, export a copy and import it on another device. Send the downloaded file privately to the other device. The JSON file is unencrypted and can include health data and a photo. Keep it private. Import replaces local data only after confirmation.
