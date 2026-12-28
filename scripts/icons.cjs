const sharp = require("sharp"),
  fs = require("node:fs");
const green = "#09634f";
const source = fs.readFileSync("public/icon.svg", "utf8");
const heart = source.match(/mask="url\(#cut\)" d="([^"]+)"/)[1];
const utensils = source.match(/fill="black" d="([^"]+)"/)[1];
// The white keyline follows the outside only. Keep the cutlery white on green.
const outlined = `<defs><clipPath id="heart"><path d="${heart}"/></clipPath></defs>
  <path d="${heart}" fill="${green}" stroke="white" stroke-width="5" stroke-linejoin="round" paint-order="stroke fill"/>
  <path d="${utensils}" clip-path="url(#heart)" fill="white"/>`;
const logo = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="2 2 60 60" role="img" aria-label="MealMate">
  ${outlined}
</svg>`;
fs.writeFileSync("public/logo-outlined.svg", logo);
const mark = logo.replace(
  'width="512" height="512" viewBox="2 2 60 60"',
  'width="110" height="110" x="-55" y="-55" viewBox="2 2 60 60"',
);
const art =
  mark +
  '<text text-anchor="middle" y="104" font-family="Helvetica Neue,Arial,sans-serif" font-weight="bold" font-size="38" letter-spacing="-2" fill="white">MealMate</text>';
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
    const launchIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-100 -100 200 200">
        <rect x="-100" y="-100" width="200" height="200" fill="${green}"/>
        <g transform="translate(0 ${name === "apple-touch-icon" ? 0 : 6.25}) scale(${maskable ? 2.55 : 2.95}) translate(-32 -31)">
          ${outlined}
        </g>
      </svg>`;
    const raster = sharp(Buffer.from(launchIcon))
      .resize(size)
      .flatten({ background: green });
    const output = "public/" + name + ".png";
    // Preserve antialiased edges while keeping the launcher opaque.
    await raster.removeAlpha().png().toFile(output);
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
