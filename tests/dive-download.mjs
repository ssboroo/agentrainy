import assert from "node:assert/strict";
import { test } from "node:test";
import { serveDive } from "../lib/dive-installer.ts";

const endpoint = "https://agent.rainy.studio/api/download?product=rainydive";
const release = {
  tag_name: "v2.5.0", prerelease: false, draft: false,
  assets: [
    { name: "source.zip", size: 500, state: "uploaded" },
    { name: "Rainydive_2.5.0_x64-setup.exe", size: 1234, state: "uploaded" },
  ],
};

const freshResolver = async (key) =>
  (await import("../lib/github-releases.ts?case=" + key)).resolveLatestDownload;

test("uses the stable x64 installer, caches it and refreshes after a minute", async (t) => {
  const resolve = await freshResolver("latest");
  const api = t.mock.method(globalThis, "fetch", async (url) => {
    assert.equal(url, "https://api.github.com/repos/ssboroo/Rainydive/releases/latest");
    return Response.json(release);
  });
  const file = await resolve("rainydive");
  assert.equal(file.url, "https://github.com/ssboroo/Rainydive/releases/download/v2.5.0/Rainydive_2.5.0_x64-setup.exe");
  assert.equal((await resolve("rainydive")).tag, "v2.5.0");
  assert.equal(api.mock.callCount(), 1);
  const future = Date.now() + 61000;
  t.mock.method(Date, "now", () => future);
  api.mock.mockImplementation(async () => new Response(null, { status: 503 }));
  assert.equal((await resolve("rainydive")).url, file.url);
  assert.equal(api.mock.callCount(), 2);
});

for (const [kind, data] of Object.entries({
  unavailable: null, preview: { ...release, prerelease: true }, draft: { ...release, draft: true },
  missing: { ...release, assets: [] }, malformed: { ...release, tag_name: "../other" },
})) {
  test(kind + " falls back directly to a known setup EXE", async (t) => {
    t.mock.method(globalThis, "fetch", async () => data ? Response.json(data) : new Response(null, { status: 403 }));
    const resolve = await freshResolver(kind);
    const file = await resolve("rainydive");
    assert.equal(file.source, "fallback");
    assert.match(file.url, /\/releases\/download\/v2\.4\.0\/Rainydive_2\.4\.0_x64-setup\.exe$/);
  });
}

test("streams a resumable attachment without forwarding credentials", async (t) => {
  const resolve = await freshResolver("range");
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(release));
  const file = await resolve("rainydive");
  fetch.mock.mockImplementation(async (url, options) => {
    assert.equal(url, file.url);
    assert.equal(options.headers.get("range"), "bytes=0-1");
    assert.equal(options.headers.get("authorization"), null);
    assert.equal(options.headers.get("cookie"), null);
    return new Response(new Uint8Array([77, 90]), {
      status: 206, headers: { "Content-Range": "bytes 0-1/1234", "Set-Cookie": "upstream=test" },
    });
  });
  const result = await serveDive(new Request(endpoint, {
    headers: { Range: "bytes=0-1", Cookie: "session=test", Authorization: "Bearer test" },
  }), file);
  assert.equal(result.status, 206);
  assert.equal(result.headers.get("content-range"), "bytes 0-1/1234");
  assert.equal(result.headers.get("content-disposition"), 'attachment; filename="Rainydive_2.5.0_x64-setup.exe"');
  assert.equal(result.headers.get("set-cookie"), null);
  assert.equal(await result.text(), "MZ");
});

test("CDN error cannot turn a GitHub HTML page into a downloaded EXE", async (t) => {
  const resolve = await freshResolver("cdn");
  const fetch = t.mock.method(globalThis, "fetch", async () => Response.json(release));
  const file = await resolve("rainydive");
  fetch.mock.mockImplementation(async () => new Response("error", { headers: { "Content-Type": "text/html" } }));
  const result = await serveDive(new Request(endpoint), file);
  assert.equal(result.status, 302);
  assert.equal(result.headers.get("location"), file.url);
});
