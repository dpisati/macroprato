import screens from "./screens.json";
import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/manrope/index.css";
import "../ui/palette.css";
import "./style.css";
import "../ui/primitives.css";
export const metadata = {
  title: "MealMate • Meal planner",
  description: "Plan your meals and track weekly targets.",
  appleWebApp: { capable: true, title: "MealMate", statusBarStyle: "default" },
  manifest: "/manifest.webmanifest",
  icons: {
    icon: [
      { url: "/mealmate-tab.png?v=11", sizes: "32x32", type: "image/png" },
    ],
    apple: "/apple-touch-icon.png?v=11",
  },
};
export const viewport = {
  viewportFit: "cover",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `(() => {
              let value;
              try { value = JSON.parse(localStorage.getItem("plateplan.v1"))?.dark } catch {}
              const dark = value === true || value === "system" && matchMedia("(prefers-color-scheme: dark)").matches;
              const mode = dark ? "dark" : "light";
              document.documentElement.dataset.theme = mode;
              for (const [name, content] of [["theme-color", dark ? "#162622" : "#ffffff"], ["color-scheme", mode]]) {
                document.head.append(Object.assign(document.createElement("meta"), {name, content}));
              }
              const icon = document.createElement("link");
              icon.rel = "icon";
              icon.type = "image/svg+xml";
              icon.href = dark ? "/mealmate-tab-dark.svg?v=11" : "/mealmate-tab.svg?v=11";
              document.head.append(icon);
            })()`,
          }}
        />
        {screens.map(([w, h, d]) => (
          <link
            key={[w, h, d].join("-")}
            rel="apple-touch-startup-image"
            media={`(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: portrait)`}
            href={`/launch/${w}-${h}-${d}.png?v=11`}
          />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}
