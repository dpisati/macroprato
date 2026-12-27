# PlatePlan

A bilingual meal planner built with Next.js App Router, React, Tailwind CSS, shadcn/ui Button and Radix Dialog. English is the default. Choose PT for Brazilian Portuguese.

## Local development

Use Node.js 24+ and npm. Run `npm ci`, then `npm run dev`. The local URL is http://127.0.0.1:5184. Use a separate browser profile for development if a production service worker is already installed.

## Production

Run `npm run build` followed by `npm start` for local review. The build generates public/sw.js using the Next build ID. On a managed Next.js host, set the build command to `npm run build` and serve the app at the origin root over HTTPS. For a self-hosted container, use `npx next start -H 0.0.0.0 -p "$PORT"` after building. The npm start script binds only to local loopback.

Install from the browser menu after the first online load. Wait for the offline indicator before disconnecting. External reference links require internet.

## Verification

- `npm test` checks targets, safety rules, portion calculations and weekly swaps.
- `npm run check` runs Playwright against the running production app using locally installed Chrome in isolated contexts. Override APP_URL to change the origin.

- `npm run layout` compares navigation geometry in both languages and checks dashboard dimensions at 320, 390, 1366 and 1600 pixels.

## Data and scope

The app stores a confirmed profile, optional 256 px photo, nutrition drafts, units, language, favorites and dated meal records in localStorage under plateplan.v1. Nutrition drafts persist on input. Identity, photo, language and food preferences in My Profile are committed on Save. Profile validity and eligibility for automated recommendations are checked separately. Clearing site data deletes everything. There is no cloud sync, account, encryption or analytics. Avoid shared browser profiles for sensitive information.

The planner stores meals by local calendar date. The first load migrates legacy weekday choices into the current week. Weekly filling skips past dates. A confirmed copy overwrites only matching, compatible and uneaten slots on chosen destinations. Historical portions are preserved on profile changes. Nutrition values are approximate. The ingredient table uses typical values per 100 g. Energy uses 4/4/9 kcal per gram. Portions prioritize energy and then macronutrient fit. The sources dialog explains screening rules and assumptions. Each adapted recipe links to its inspiration. This tool does not provide medical care, allergy checks or individual dietary prescriptions.
