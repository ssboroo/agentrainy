import type { Metadata } from "next";
import { Inter, Manrope } from "next/font/google";
import "./globals.css";

const manrope = Manrope({
  subsets: ["latin", "cyrillic"],
  weight: ["500", "600", "700", "800"],
  variable: "--font-manrope",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin", "cyrillic"],
  weight: ["400", "500", "600"],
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
      className={`${manrope.variable} ${inter.variable} h-full antialiased`}
    >
      <body className="min-h-full bg-[#F4F7FB] text-[#0B1220]">{children}</body>
    </html>
  );
}
