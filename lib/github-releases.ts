/**
 * Resolve the newest downloadable Windows installer from a public GitHub repo's
 * releases. Dive only offers stable x64 installers. Results are cached briefly
 * per isolate so the storefront does not hammer GitHub.
 *
 * Dive falls back to a verified installer if the release API is unavailable.
 * Lens also supports GitHub's public release feed and latest-download redirect.
 */

export type ReleaseProduct = "rainydive" | "rainy-lens";

const DIVE_REPO = "ssboroo/Rainydive";
const DIVE_FALLBACK = diveInstaller("v2.4.0")!;

export const RELEASE_REPOS: Record<
  ReleaseProduct,
  { repo: string; fallback: string; latestDownload: string | null }
> = {
  rainydive: {
    repo: DIVE_REPO,
    fallback: DIVE_FALLBACK.url,
    latestDownload: null,
  },
  "rainy-lens": {
    repo: "ssboroo/Rainy-Lens",
    fallback: "https://github.com/ssboroo/Rainy-Lens/releases/latest",
    latestDownload:
      "https://github.com/ssboroo/Rainy-Lens/releases/latest/download/Rainy-Lens-Setup.exe",
  },
};

export interface ResolvedDownload {
  product: ReleaseProduct;
  tag: string | null;
  asset: string | null;
  url: string;
  source: "asset" | "fallback";
}

interface GhAsset {
  name: string;
  browser_download_url: string;
  state?: string;
  size?: number;
}

interface GhRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  created_at: string;
  assets: GhAsset[];
}

interface ReleaseCandidate {
  tag: string;
  assets: GhAsset[];
}

const TTL_MS = 60 * 1000;
const cache = new Map<ReleaseProduct, { at: number; value: ResolvedDownload }>();

interface CachedDownload {
  at: number;
  value: ResolvedDownload;
}

function assetScore(name: string): number {
  const n = name.toLowerCase();
  if (/sha256|checksum|\.sig$|\.asc$|\.blockmap$/.test(n)) return -1;
  if (/\.(bin|dll|json|ya?ml|txt|onnx)$/.test(n)) return -1;
  const installer = n.endsWith(".exe") || n.endsWith(".msi");
  const zip = n.endsWith(".zip");
  if (!installer && !zip && !/setup/.test(n)) return -1;

  let score = 0;
  if (/trial|demo/.test(n)) score += 100;
  if (n.endsWith(".exe")) score += 50;
  else if (n.endsWith(".msi")) score += 45;
  else if (/setup/.test(n)) score += 40;
  else if (zip) score += 20;
  if (/x64|win/.test(n)) score += 3;
  if (/offline/.test(n)) score += 2;
  if (/lite/.test(n)) score -= 3;
  return score;
}

function pickAsset(release: ReleaseCandidate): GhAsset | null {
  let best: GhAsset | null = null;
  let bestScore = -1;
  for (const asset of release.assets ?? []) {
    if (asset.state && asset.state !== "uploaded") continue;
    const s = assetScore(asset.name);
    if (s > bestScore) {
      bestScore = s;
      best = asset;
    }
  }
  return bestScore >= 0 ? best : null;
}

function githubHeaders(accept: string): Record<string, string> {
  const headers: Record<string, string> = {
    "User-Agent": "rainy-studio-storefront",
    Accept: accept,
  };
  const token = process.env.GITHUB_TOKEN;
  if (token && accept.includes("github+json")) headers.Authorization = `Bearer ${token}`;
  return headers;
}

/** Direct installer URL that GitHub always redirects to the newest stable asset. */
async function fromLatestDownload(
  product: ReleaseProduct,
  url: string,
): Promise<ResolvedDownload | null> {
  try {
    const response = await fetch(url, {
      method: "HEAD",
      redirect: "manual",
      headers: githubHeaders("*/*"),
      signal: AbortSignal.timeout(8000),
    });
    const location = response.headers.get("location");
    const resolved = location ? new URL(location, url).toString() : url;
    if (!response.ok && response.status !== 302 && response.status !== 301) return null;
    const tagMatch = resolved.match(/\/releases\/download\/([^/]+)\//);
    const assetMatch = resolved.match(/\/releases\/download\/[^/]+\/([^/?#]+)/);
    return {
      product,
      tag: tagMatch ? decodeURIComponent(tagMatch[1]) : null,
      asset: assetMatch ? decodeURIComponent(assetMatch[1]) : null,
      url: resolved.includes("/releases/download/") ? resolved : url,
      source: "asset",
    };
  } catch {
    return null;
  }
}

/** Primary source: GitHub REST API (includes prereleases, marks drafts). */
async function fromApi(repo: string): Promise<ReleaseCandidate[] | null> {
  try {
    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
      headers: { ...githubHeaders("application/vnd.github+json"), "X-GitHub-Api-Version": "2022-11-28" },
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return null;
    const releases = (await response.json()) as GhRelease[];
    if (!Array.isArray(releases)) return null;
    return releases
      .filter((r) => !r.draft)
      .sort(
        (a, b) =>
          Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at),
      )
      .map((r) => ({ tag: r.tag_name, assets: r.assets ?? [] }));
  } catch {
    return null;
  }
}

function decodeEntities(value: string) {
  return value
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'");
}

/**
 * Fallback source: the public github.com releases page (newest first) plus each
 * release's expanded asset list.
 */
async function fromHtml(repo: string): Promise<ReleaseCandidate[] | null> {
  try {
    // The releases Atom feed is small (~50 KB) and lists releases newest first, prereleases included.
    const page = await fetch(`https://github.com/${repo}/releases.atom`, {
      headers: githubHeaders("application/atom+xml"),
      signal: AbortSignal.timeout(8000),
    });
    if (!page.ok) return null;
    const html = await page.text();
    const tagPrefix = `/${repo}/releases/tag/`;
    const tags: string[] = [];
    for (const match of html.matchAll(/href="([^"]+)"/g)) {
      const href = decodeEntities(match[1]);
      const at = href.indexOf(tagPrefix);
      if (at < 0) continue;
      const tag = decodeURIComponent(href.slice(at + tagPrefix.length));
      if (tag && !tags.includes(tag)) tags.push(tag);
    }
    if (tags.length === 0) return [];

    const candidates: ReleaseCandidate[] = [];
    for (const tag of tags.slice(0, 5)) {
      const assetsPage = await fetch(
        `https://github.com/${repo}/releases/expanded_assets/${encodeURIComponent(tag)}`,
        { headers: githubHeaders("text/html"), signal: AbortSignal.timeout(8000) },
      );
      const assets: GhAsset[] = [];
      if (assetsPage.ok) {
        const fragment = await assetsPage.text();
        const dlPrefix = `/${repo}/releases/download/${tag}/`;
        for (const match of fragment.matchAll(/href="([^"]+)"/g)) {
          const href = decodeEntities(match[1]);
          if (!href.startsWith(dlPrefix)) continue;
          const name = decodeURIComponent(href.slice(dlPrefix.length));
          if (!assets.some((a) => a.name === name)) {
            assets.push({ name, browser_download_url: `https://github.com${href}` });
          }
        }
      }
      candidates.push({ tag, assets });
      if (pickAsset({ tag, assets })) break;
    }
    return candidates;
  } catch {
    return null;
  }
}


const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

/** Retry transient failures (shared Cloudflare egress IPs occasionally get throttled by GitHub). */
async function withRetry<T>(fn: () => Promise<T | null>, attempts = 3): Promise<T | null> {
  for (let i = 0; i < attempts; i += 1) {
    const value = await fn();
    if (value !== null) return value;
    if (i < attempts - 1) await sleep(250 * (i + 1));
  }
  return null;
}

interface EdgeCache {
  match(key: string): Promise<Response | undefined>;
  put(key: string, response: Response): Promise<void>;
}

function edgeCache(): EdgeCache | null {
  const store = (globalThis as { caches?: { default?: EdgeCache } }).caches?.default;
  return store ?? null;
}

const edgeKey = (product: ReleaseProduct) =>
  `https://rainy-studio-release-cache.invalid/${product === "rainydive" ? "rainydive-stable-x64" : product}`;

async function readEdge(product: ReleaseProduct): Promise<CachedDownload | null> {
  try {
    const store = edgeCache();
    if (!store) return null;
    const hit = await store.match(edgeKey(product));
    if (!hit) return null;
    const payload = (await hit.json()) as CachedDownload | ResolvedDownload;
    if ("value" in payload && payload.value) return payload;
    if ("url" in payload) return { at: 0, value: payload };
    return null;
  } catch {
    return null;
  }
}

async function writeEdge(product: ReleaseProduct, value: ResolvedDownload) {
  try {
    const store = edgeCache();
    if (!store) return;
    const payload: CachedDownload = { at: Date.now(), value };
    await store.put(
      edgeKey(product),
      new Response(JSON.stringify(payload), {
        headers: { "Content-Type": "application/json", "Cache-Control": "public, max-age=60" },
      }),
    );
  } catch {
    // Cache API unavailable (e.g. local dev): memory cache still applies.
  }
}

function isFresh(entry: CachedDownload | null): entry is CachedDownload {
  return Boolean(entry && Date.now() - entry.at < TTL_MS);
}

// Build the URL from the trusted repository and a numeric release version.
// GitHub Actions artifacts, preview builds and source archives are not installers.
function diveInstaller(tag: string): ResolvedDownload | null {
  if (!/^v[0-9]+\.[0-9]+\.[0-9]+$/.test(tag)) return null;
  const asset = `Rainydive_${tag.slice(1)}_x64-setup.exe`;
  return {
    product: "rainydive", tag, asset, source: "asset",
    url: `https://github.com/${DIVE_REPO}/releases/download/${tag}/${asset}`,
  };
}

async function latestDive(): Promise<ResolvedDownload | null> {
  const { repo } = RELEASE_REPOS.rainydive;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/releases/latest`, {
      headers: githubHeaders("application/vnd.github+json"),
      signal: AbortSignal.timeout(3500),
      cache: "no-store",
    });
    if (!res.ok) return null;
    const release = (await res.json()) as GhRelease;
    if (release.draft || release.prerelease) return null;
    const installer = diveInstaller(release.tag_name);
    if (!installer || !release.assets.some((a) =>
      a.state === "uploaded" && a.name === installer.asset && (a.size ?? 0) > 0
    )) return null;
    return installer;
  } catch {
    return null;
  }
}

export async function resolveLatestDownload(product: ReleaseProduct): Promise<ResolvedDownload> {
  const hit = cache.get(product);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;
  const edgeHit = await readEdge(product);
  if (isFresh(edgeHit) && edgeHit.value.source === "asset") {
    cache.set(product, { at: edgeHit.at, value: edgeHit.value });
    return edgeHit.value;
  }

  if (product === "rainydive") {
    const latest = await latestDive();
    const previous = hit?.value ?? edgeHit?.value;
    const value = latest ?? previous ?? { ...DIVE_FALLBACK, source: "fallback" as const };
    cache.set(product, { at: Date.now(), value });
    if (latest) await writeEdge(product, latest);
    return value;
  }

  const { repo, fallback, latestDownload } = RELEASE_REPOS[product];
  const fallbackValue: ResolvedDownload = {
    product,
    tag: null,
    asset: null,
    url: latestDownload ?? fallback,
    source: "fallback",
  };

  const ordered =
    (await withRetry(() => fromApi(repo), 2)) ?? (await withRetry(() => fromHtml(repo), 3));
  if (!ordered) {
    // GitHub API/HTML unreachable: try the public latest-download redirect, then last good cache.
    if (latestDownload) {
      const redirected = await fromLatestDownload(product, latestDownload);
      if (redirected) {
        const value = { ...redirected, product };
        cache.set(product, { at: Date.now(), value });
        await writeEdge(product, value);
        return value;
      }
    }
    const previous = edgeHit ?? (await readEdge(product));
    return previous?.value ?? fallbackValue;
  }

  for (const release of ordered) {
    const asset = pickAsset(release);
    if (asset) {
      const value: ResolvedDownload = {
        product,
        tag: release.tag,
        asset: asset.name,
        url: asset.browser_download_url,
        source: "asset",
      };
      cache.set(product, { at: Date.now(), value });
      await writeEdge(product, value);
      return value;
    }
  }

  // Releases exist but none carries an installer: send people to the newest release page.
  const newest = ordered[0];
  const value: ResolvedDownload = newest
    ? {
        product,
        tag: newest.tag,
        asset: null,
        url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(newest.tag)}`,
        source: "fallback",
      }
    : fallbackValue;
  cache.set(product, { at: Date.now(), value });
  return value;
}
