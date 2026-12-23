import type { Metadata } from "next";
import "@fontsource-variable/fredoka";
import "@fontsource-variable/nunito";
import "./globals.css";
import "./play.css";
import "./home.css";
import "./rewards.css";

export const metadata: Metadata = {
  title: "OneMove · Scacchi in una mossa",
  description: "Cinque puzzle di scacchi al giorno. Allenati con Pico, sfida i tuoi record e colleziona medaglie.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className="antialiased">
      <body>{children}</body>
    </html>
  );
}
