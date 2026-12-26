import { serveDive } from "@/lib/dive-installer";
import { NextResponse } from "next/server";
import { resolveLatestDownload, type ReleaseProduct } from "@/lib/github-releases";

export const dynamic = "force-dynamic";

function parseProduct(value: string | null): ReleaseProduct | null {
  if (value === "rainydive" || value === "rainy-lens") return value;
  return null;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const product = parseProduct(url.searchParams.get("product"));

  if (!product) {
    return NextResponse.json(
      { error: "Unknown product. Use product=rainydive or product=rainy-lens." },
      { status: 404 },
    );
  }

  const resolved = await resolveLatestDownload(product);

  // ?meta=1 lets the page show the live latest version tag without starting a download.
  if (url.searchParams.get("meta") === "1") {
    return NextResponse.json(resolved, {
      headers: { "Cache-Control": "public, max-age=60" },
    });
  }

  if (product === "rainydive") return serveDive(request, resolved);

  return NextResponse.redirect(resolved.url, {
    status: 302,
    headers: { "Cache-Control": "no-store" },
  });
}
