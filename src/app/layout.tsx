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
      { url: "/mealmate-tab.png", sizes: "32x32", type: "image/png" },
      { url: "/mealmate-tab.svg", sizes: "any", type: "image/svg+xml" },
    ],
    apple: "/apple-touch-icon.png?v=9",
  },
};
export const viewport = {
  themeColor: "#ffffff",
  viewportFit: "cover",
  colorScheme: "light",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US" suppressHydrationWarning>
      <head>
        <script
          dangerouslySetInnerHTML={{
            __html: `try{if(JSON.parse(localStorage.getItem("plateplan.v1"))?.dark===true)document.documentElement.dataset.theme="dark"}catch{}`,
          }}
        />
        {screens.map(([w, h, d]) => (
          <link
            key={[w, h, d].join("-")}
            rel="apple-touch-startup-image"
            media={`(device-width: ${w}px) and (device-height: ${h}px) and (-webkit-device-pixel-ratio: ${d}) and (orientation: portrait)`}
            href={`/launch/${w}-${h}-${d}.png`}
          />
        ))}
      </head>
      <body>{children}</body>
    </html>
  );
}
