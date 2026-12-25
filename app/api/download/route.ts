import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const url = new URL(request.url);
  const product = url.searchParams.get("product");
  if (product !== "rainy-lens") {
    return NextResponse.json({ error: "Unknown product" }, { status: 404 });
  }

  const body = [
    "RAINY LENS v1.0.0",
    "RAINY STUDIO · agent.rainy.studio",
    "",
    "Энэ бол демо таталтын багц. Бодит Windows суулгагч лиценз баталгаажсаны дараа business@rainy.studio хаягаар илгээгдэнэ.",
    "This demo package stands in for the signed Windows installer.",
  ].join("\n");

  return new NextResponse(body, {
    headers: {
      "Content-Type": "application/octet-stream",
      "Content-Disposition":
        'attachment; filename="RainyLens-1.0.0-Setup.exe"',
    },
  });
}
