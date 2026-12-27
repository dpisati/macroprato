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
    const heart = logo.match(/mask="url\(#cut\)" d="([^"]+)"/)[1];
    const utensils = logo.match(/fill="black" d="([^"]+)"/)[1];
    const launchIcon = `<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="-100 -100 200 200">
        <defs>
          <clipPath id="heart"><path d="${heart}"/></clipPath>
        </defs>
        <rect x="-100" y="-100" width="200" height="200" fill="${green}"/>
        <g transform="translate(0 ${name === "apple-touch-icon" ? 0 : 6.25}) scale(${maskable ? 2.7 : 3.12}) translate(-32 -31)">
          <path d="${heart}" fill="white"/>
          <path d="${utensils}" clip-path="url(#heart)" fill="${green}"/>
        </g>
      </svg>`;
    const raster = sharp(Buffer.from(launchIcon))
      .resize(size)
      .flatten({ background: green });
    const output = "public/" + name + ".png";
    if (name === "apple-touch-icon") {
      await raster.png().toFile(output);
      continue;
    }
    // Keep launcher, WebAPK splash and legacy fallbacks opaque and two-tone.
    const pixels = await raster.removeAlpha().raw().toBuffer();
    const ink = Buffer.from(green.slice(1), "hex");
    for (let i = 0; i < pixels.length; i += 3) {
      if (pixels[i] > 132) pixels.fill(255, i, i + 3);
      else ink.copy(pixels, i);
    }
    await sharp(pixels, { raw: { width: size, height: size, channels: 3 } })
      .png()
      .toFile(output);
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
