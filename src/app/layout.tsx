import {publisher} from "@/lib/advertising";
import type { Metadata } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./globals.css";
import "./play.css";
import "./home.css";
import "./archive.css";
import "./rewards.css";
import "./cup.css";
import "./mobile.css";
import "./friends.css";
import "./dialogs.css";
import "./academy.css";
import "./premium.css";

export const viewport = { viewportFit: "cover", themeColor: "#f6faff" };

export const metadata: Metadata = {
  other:publisher?{"google-adsense-account":publisher}:undefined,
  metadataBase: new URL("https://chessfive.com"),
  openGraph: {title:"ChessFive · Daily Five", description:"5 chess puzzles. 2 minutes. One move each.", images:["/social.png"]},
  twitter: {card:"summary_large_image",images:["/social.png"]},
  icons: {apple:"/rook-192.png"},
  title: "ChessFive · Chess in one move",
  description: "Five chess puzzles a day. Train with Pico, beat your records and challenge friends.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
