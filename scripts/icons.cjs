const sharp = require("sharp");
const fs = require("fs");
const svg = fs.readFileSync("public/icon.svg", "utf8");
const mask = svg
  .replace('rx="18"', 'rx="0"')
  .replace("<path", '<path transform="translate(7.04 7.04) scale(.78)"');
async function build() {
  for (const size of [192, 512])
    await sharp(Buffer.from(svg))
      .resize(size)
      .png()
      .toFile("public/icon" + size + ".png");
  await sharp(Buffer.from(mask))
    .resize(512)
    .png()
    .toFile("public/maskable.png");
  const manifest = JSON.parse(
    fs.readFileSync("public/manifest.webmanifest", "utf8"),
  );
  manifest.icons = [
    ...manifest.icons.filter((i) => i.purpose !== "maskable"),
    {
      src: "/maskable.png",
      sizes: "512x512",
      type: "image/png",
      purpose: "maskable",
    },
  ];
  fs.writeFileSync(
    "public/manifest.webmanifest",
    JSON.stringify(manifest, null, 2) + "\n",
  );
}
build();
