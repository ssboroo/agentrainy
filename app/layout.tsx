import type { Metadata } from "next";
import { Cormorant_Garamond, Inter, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-manrope",
  display: "swap",
});

const cormorant = Cormorant_Garamond({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  weight: ["500", "600", "700"],
  variable: "--font-cormorant",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "cyrillic", "cyrillic-ext"],
  variable: "--font-inter",
  display: "swap",
});

export const metadata: Metadata = {
  metadataBase: new URL("https://agent.rainy.studio"),
  title: {
    default: "RAINY STUDIO · agent.rainy.studio",
    template: "%s · RAINY STUDIO",
  },
  description:
    "RAINYDIVE болон RAINY LENS — Windows-д зориулсан офлайн дуут агент ба UI орчуулгын давхарга. RAINY STUDIO.",
  applicationName: "RAINY STUDIO",
  keywords: [
    "RAINY STUDIO",
    "RAINYDIVE",
    "RAINY LENS",
    "agent.rainy.studio",
    "QPay",
  ],
  openGraph: {
    title: "RAINY STUDIO · Цааш хар. Цааш бүтээ.",
    description:
      "Хоёр хүчирхэг Windows хэрэгсэл. Нэг тод алсын хараа.",
    url: "https://agent.rainy.studio",
    siteName: "RAINY STUDIO",
    locale: "mn_MN",
    type: "website",
  },
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="mn"
      className={`${manrope.variable} ${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full">{children}</body>
    </html>
  );
}
