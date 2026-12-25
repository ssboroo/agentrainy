import { NextResponse } from "next/server";

const PRODUCTS: Record<
  string,
  {
    name: string;
    version: string;
    filename: string;
    summary: string;
  }
> = {
  rainydive: {
    name: "RAINYDIVE",
    version: "v2.1.0",
    filename: "RainyDive-2.1.0-Demo-Setup.exe",
    summary: "Windows 10/11-д зориулсан оффлайн монгол дуут агент — 3 хоног үнэгүй демо.",
  },
  "rainy-lens": {
    name: "RAINY LENS",
    version: "v1.0.0",
    filename: "RainyLens-1.0.0-Demo-Setup.exe",
    summary: "Windows 10/11 программын цэс орчуулагч давхарга — 3 хоног үнэгүй демо.",
  },
};

export async function GET(request: Request) {
  const url = new URL(request.url);
  const product = url.searchParams.get("product") ?? "";
  const meta = PRODUCTS[product];

  if (!meta) {
    return NextResponse.json(
      { error: "Unknown product. Use product=rainydive or product=rainy-lens." },
      { status: 404 },
    );
  }

  const body = [
    `${meta.name} ${meta.version} — 3 хоног үнэгүй демо (72 цагийн бүрэн туршилт)`,
    "RAINY STUDIO · agent.rainy.studio",
    "",
    meta.summary,
    "",
    "Энэ бол туршилтын таталтын багц. Гарын үсэгтэй бүрэн Windows 10/11 суулгагчийг авах болон байгууллагын туршилт хийх бол business@rainy.studio эсвэл 90220101 дугаарт холбогдоно уу.",
    "This demo package represents the 3-day (72-hour) free trial Windows installer.",
  ].join("\n");

  return new NextResponse(body, {
    status: 200,
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition": `attachment; filename="${meta.filename}"`,
      "Cache-Control": "no-store",
    },
  });
}
