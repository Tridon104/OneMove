import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import "./globals.css";

const nunito = Nunito({
  variable: "--font-nunito",
  subsets: ["latin"],
  weight: ["500", "700", "800"],
});

export const metadata: Metadata = {
  title: "One Move — Daily chess tactics",
  description:
    "A two-minute chess snack. Find the one winning move, keep a streak, and open a daily chest.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="en"
      className={`${nunito.variable} dark h-full antialiased`}
    >
      <body className="min-h-full flex flex-col bg-[#101820]">{children}</body>
    </html>
  );
}
