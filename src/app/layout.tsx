import type { Metadata } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./globals.css";
import "./play.css";
import "./home.css";
import "./rewards.css";
import "./cup.css";

export const metadata: Metadata = {
  title: "OneMove · Chess in one move",
  description: "Five chess puzzles a day. Train with Pico, beat your records and challenge friends.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
