const sharp = require("sharp"),
  fs = require("node:fs");
const green = "#09634f";
const logo = fs
  .readFileSync("public/icon.svg", "utf8")
  .replace('fill="#09634f"', 'fill="#ffffff"');
fs.writeFileSync("public/logo-white.svg", logo);
const mark = logo.replace(
  'width="512" height="512" viewBox="4 4 56 56"',
  'width="110" height="110" x="-55" y="-55" viewBox="4 4 56 56"',
);
const art =
  '<g fill="none" stroke="white"><circle r="76" opacity=".18"/><circle r="86" opacity=".08"/><path d="M-76 0A76 76 0 0 1 -38 -65.82 M38 65.82A76 76 0 0 0 76 0" stroke-width="2" stroke-linecap="round" opacity=".6"/></g><circle cy="-76" r="3.5" fill="#ffb18d"/><circle cx="65.82" cy="38" r="3.5" fill="#f4dc78"/><circle cx="-65.82" cy="38" r="3.5" fill="#cdb4ff"/>' +
  mark +
  '<text text-anchor="middle" y="145" font-family="Helvetica Neue,Arial,sans-serif" font-weight="bold" font-size="38" letter-spacing="-2" fill="white">MealMate</text>';
const svg = (w, h) =>
  '<svg xmlns="http://www.w3.org/2000/svg" width="' +
  w +
  '" height="' +
  h +
  '"><rect width="100%" height="100%" fill="' +
  green +
  '"/><g transform="translate(' +
  w / 2 +
  " " +
  (h / 2 - 34) +
  ')">' +
  art +
  "</g></svg>";
async function build() {
  await sharp("public/mealmate-tab.svg")
    .resize(32)
    .png()
    .toFile("public/mealmate-tab.png");
  fs.mkdirSync("public/launch", { recursive: true });
  for (const [name, size] of [
    ["launch/android-192", 192],
    ["launch/android-512", 512],
    ["launch/android-maskable", 512],
    ["mealmate-192", 192],
    ["mealmate-512", 512],
    ["mealmate-maskable", 512],
    ["icon192", 192],
    ["icon512", 512],
    ["apple-touch-icon", 180],
    ["maskable", 512],
  ]) {
    const maskable = name.endsWith("maskable") || name === "apple-touch-icon";
    // Opaque artwork: never rely on the launcher to composite the utensil mask.
    const heart = logo.match(/mask="url\(#cut\)" d="([^"]+)"/)[1];
    const utensils = logo.match(/fill="black" d="([^"]+)"/)[1];
    const launchIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-100 -100 200 200">
        <defs>
          <radialGradient id="brand"><stop stop-color="#137c60"/><stop offset="1" stop-color="${green}"/></radialGradient>
          <clipPath id="heart"><path d="${heart}"/></clipPath>
        </defs>
        <rect x="-100" y="-100" width="200" height="200" fill="url(#brand)"/>
        <g transform="scale(${maskable ? 0.87 : 1})">
          <circle r="84" stroke="#a6ebd2" stroke-opacity=".34" stroke-width="2" fill="none"/>
          <circle r="84" stroke="#dafcef" stroke-width="3" stroke-linecap="round" stroke-dasharray="101 427" transform="rotate(-163)" fill="none"/>
          <circle cx="0" cy="-84" r="5" fill="#ffb192"/>
          <circle cx="72.75" cy="42" r="5" fill="#f9d772"/>
          <circle cx="-72.75" cy="42" r="5" fill="#ccb5ff"/>
        </g>
        <g transform="scale(${maskable ? 2.12 : 2.42}) translate(-32 -32)">
          <path d="${heart}" fill="#075743" stroke="#c1f4df" stroke-width="1.6"/>
          <path d="${utensils}" clip-path="url(#heart)" fill="white"/>
        </g>
      </svg>`;
    await sharp(Buffer.from(launchIcon))
      .resize(size)
      .flatten({ background: green })
      .png()
      .toFile("public/" + name + ".png");
  }
  if (process.argv.includes("--webapk")) return;
  fs.writeFileSync("public/launch.svg", svg(320, 340));
  const screens = [
    [320, 568, 2],
    [375, 667, 2],
    [375, 812, 3],
    [390, 844, 3],
    [393, 852, 3],
    [402, 874, 3],
    [414, 896, 2],
    [414, 896, 3],
    [428, 926, 3],
    [430, 932, 3],
    [440, 956, 3],
    [768, 1024, 2],
    [820, 1180, 2],
    [1024, 1366, 2],
  ];
  for (const [w, h, d] of screens)
    await sharp(Buffer.from(svg(w, h)), { density: 72 * d })
      .png({ palette: true })
      .toFile("public/launch/" + w + "-" + h + "-" + d + ".png");
  fs.writeFileSync("src/app/screens.json", JSON.stringify(screens));
}
build();
