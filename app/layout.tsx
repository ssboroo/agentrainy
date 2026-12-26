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
    default: "RAINY STUDIO · Хэлээд хийлгэ. Хараад ойлго.",
    template: "%s · RAINY STUDIO",
  },
  description:
    "RAINYDIVE дуу хоолойгоор Windows удирдана. RAINY LENS дурын программын цэсийг монгол болгоно. Хоёулаа оффлайн ажиллана — 3 хоног үнэгүй туршаарай.",
  applicationName: "RAINY STUDIO",
  keywords: [
    "RAINY STUDIO",
    "RAINYDIVE",
    "RAINY LENS",
    "agent.rainy.studio",
    "Windows",
    "Монгол",
  ],
  openGraph: {
    title: "RAINY STUDIO · Хэлээд хийлгэ. Хараад ойлго.",
    description:
      "RAINYDIVE дуу хоолойгоор Windows удирдана. RAINY LENS дурын программын цэсийг монгол болгоно. 3 хоног үнэгүй туршаарай.",
    url: "https://agent.rainy.studio",
    siteName: "RAINY STUDIO",
    locale: "mn_MN",
    type: "website",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="mn"
      className={`${manrope.variable} ${cormorant.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#070b12] text-[#eef4fb]">{children}</body>
    </html>
  );
}
