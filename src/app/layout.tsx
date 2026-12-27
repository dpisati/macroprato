import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/manrope/index.css";
import "../ui/palette.css";
import "./style.css";
import "../ui/primitives.css";
export const metadata = {
  title: "MealMate • Meal planner",
  description: "Plan your meals and track weekly targets.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg?heart=2", apple: "/icon192.png" },
};
export const viewport = { themeColor: "#143c31" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US">
      <body>{children}</body>
    </html>
  );
}
