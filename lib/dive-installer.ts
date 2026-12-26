import type { ResolvedDownload } from "./github-releases";

// Stream from the release CDN. Never buffer the full installer in the Worker or
// forward customer cookies, QPay credentials or the GitHub API token upstream.
export async function serveDive(request: Request, file: ResolvedDownload): Promise<Response> {
  const headers = new Headers({
    "User-Agent": "rainy-studio-storefront",
    "Accept-Encoding": "identity",
  });
  for (const key of ["range", "if-range"]) {
    const value = request.headers.get(key);
    if (value) headers.set(key, value);
  }

  const head = request.method === "HEAD";
  try {
    const upstream = await fetch(file.url, {
      method: head ? "HEAD" : "GET",
      headers, cache: "no-store", redirect: "follow",
    });
    if (upstream.status === 416) {
      await upstream.body?.cancel();
      const range = upstream.headers.get("content-range");
      return new Response(null, {
        status: 416, headers: range ? { "Content-Range": range } : {},
      });
    }
    const type = upstream.headers.get("content-type") ?? "";
    if ((upstream.status === 200 || upstream.status === 206) && file.asset &&
        !/text\/|json|html/i.test(type) && (head || upstream.body)) {
      const output = new Headers({
        "Content-Type": "application/octet-stream",
        "Content-Disposition": `attachment; filename="${file.asset}"`,
        "Cache-Control": "private, no-store, no-transform",
        "X-Content-Type-Options": "nosniff",
      });
      for (const key of ["content-length", "content-range", "accept-ranges", "etag", "last-modified"]) {
        const value = upstream.headers.get(key);
        if (value) output.set(key, value);
      }
      return new Response(head ? null : upstream.body, { status: upstream.status, headers: output });
    }
    await upstream.body?.cancel();
  } catch {
    // If this edge cannot reach the CDN, let the browser request the same EXE.
  }
  return new Response(null, {
    status: 302,
    headers: { Location: file.url, "Cache-Control": "no-store" },
  });
}
