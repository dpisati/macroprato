export default {
  async rewrites() {
    return [{ source: "/about", destination: "/about.html" }];
  },
  devIndicators: false,
  async headers() {
    return ["/manifest.webmanifest", "/sw.js"].map((source) => ({
      source,
      headers: [{ key: "Cache-Control", value: "no-cache, must-revalidate" }],
    }));
  },
  allowedDevOrigins: ["127.0.0.1"],
  turbopack: { root: process.cwd() },
};
