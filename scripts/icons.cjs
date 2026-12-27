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
  for (const [name, size, view] of [
    ["mealmate-192", 192, "-6 -6 76 76"],
    ["mealmate-512", 512, "-6 -6 76 76"],
    ["mealmate-maskable", 512, "-9 -9 82 82"],
    ["icon192", 192, "-6 -6 76 76"],
    ["icon512", 512, "-6 -6 76 76"],
    ["apple-touch-icon", 180, "-6 -6 76 76"],
    ["maskable", 512, "-9 -9 82 82"],
  ]) {
    if (name.startsWith("mealmate-")) {
      const maskable = name.endsWith("maskable");
      // Opaque artwork: never rely on the launcher to composite the utensil mask.
      const heart = logo.match(/mask="url\(#cut\)" d="([^"]+)"/)[1];
      const utensils = logo.match(/fill="black" d="([^"]+)"/)[1];
      const launchIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-100 -100 200 200">
        <defs>
          <linearGradient id="brand" x2=".8" y2="1"><stop stop-color="#10745c"/><stop offset="1" stop-color="#063b31"/></linearGradient>
          <clipPath id="heart"><path d="${heart}"/></clipPath>
        </defs>
        <rect x="-100" y="-100" width="200" height="200" rx="${maskable ? 0 : 100}" fill="url(#brand)"/>
        <g transform="scale(${maskable ? 2.48 : 2.75}) translate(-32 -32)">
          <path d="${heart}" fill="#0a8866" stroke="#96ead0" stroke-width="1.6"/>
          <path d="${utensils}" clip-path="url(#heart)" fill="white"/>
        </g>
      </svg>`;
      await sharp(Buffer.from(launchIcon))
        .resize(size)
        .flatten({ background: maskable ? green : "#fff" })
        .png()
        .toFile("public/" + name + ".png");
      continue;
    }
    if (process.argv.includes("--webapk")) continue;
    await sharp(Buffer.from(logo.replace("4 4 56 56", view)))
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
  fs.mkdirSync("public/launch", { recursive: true });
  for (const [w, h, d] of screens)
    await sharp(Buffer.from(svg(w, h)), { density: 72 * d })
      .png({ palette: true })
      .toFile("public/launch/" + w + "-" + h + "-" + d + ".png");
  fs.writeFileSync("src/app/screens.json", JSON.stringify(screens));
}
build();
