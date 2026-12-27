import "@fontsource-variable/dm-sans/index.css";
import "@fontsource-variable/manrope/index.css";
import "./style.css";
export const metadata = {
  title: "PortionQuilt • Meal planner",
  description: "Plan your meals and track weekly targets.",
  manifest: "/manifest.webmanifest",
  icons: { icon: "/icon.svg", apple: "/icon192.png" },
};
export const viewport = { themeColor: "#13483d" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en-US">
      <body>{children}</body>
    </html>
  );
}
