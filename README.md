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

## Data and scope

The app stores a confirmed profile, unfinished edits, units, language, favorites and swaps in localStorage under plateplan.v1. Drafts persist on input. Only a valid submission updates the plan. Clearing site data deletes everything. There is no cloud sync, account, encryption or analytics. Avoid shared browser profiles for sensitive information.

The meal plan represents a recurring Monday–Sunday template. Nutrition values are approximate. The ingredient table uses typical values per 100 g. Energy uses 4/4/9 kcal per gram. Portions prioritize energy and then macronutrient fit. The sources dialog explains screening rules and assumptions. Each adapted recipe links to its inspiration. This tool does not provide medical care, allergy checks or individual dietary prescriptions.
