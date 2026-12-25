/**
 * Resolve the newest downloadable Windows installer from a public GitHub repo's
 * releases (prereleases included, drafts skipped). Results are cached in memory
 * for 5 minutes per isolate so the storefront does not hammer the GitHub API.
 */

export type ReleaseProduct = "rainydive" | "rainy-lens";

export const RELEASE_REPOS: Record<ReleaseProduct, { repo: string; fallback: string }> = {
  rainydive: {
    repo: "ssboroo/Rainydive",
    // Rainydive publishes prereleases only, so /releases/latest would land on the list anyway.
    fallback: "https://github.com/ssboroo/Rainydive/releases",
  },
  "rainy-lens": {
    repo: "ssboroo/Rainy-Lens",
    fallback: "https://github.com/ssboroo/Rainy-Lens/releases/latest",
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
}

interface GhRelease {
  tag_name: string;
  draft: boolean;
  prerelease: boolean;
  published_at: string | null;
  created_at: string;
  assets: GhAsset[];
}

const TTL_MS = 5 * 60 * 1000;
const cache = new Map<ReleaseProduct, { at: number; value: ResolvedDownload }>();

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

function pickAsset(release: GhRelease): GhAsset | null {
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

export async function resolveLatestDownload(product: ReleaseProduct): Promise<ResolvedDownload> {
  const hit = cache.get(product);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.value;

  const { repo, fallback } = RELEASE_REPOS[product];
  const fallbackValue: ResolvedDownload = { product, tag: null, asset: null, url: fallback, source: "fallback" };

  try {
    const headers: Record<string, string> = {
      "User-Agent": "rainy-studio-storefront",
      Accept: "application/vnd.github+json",
      "X-GitHub-Api-Version": "2022-11-28",
    };
    const token = process.env.GITHUB_TOKEN;
    if (token) headers.Authorization = `Bearer ${token}`;

    const response = await fetch(`https://api.github.com/repos/${repo}/releases?per_page=100`, {
      headers,
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return fallbackValue;

    const releases = (await response.json()) as GhRelease[];
    if (!Array.isArray(releases)) return fallbackValue;

    const ordered = releases
      .filter((r) => !r.draft)
      .sort(
        (a, b) =>
          Date.parse(b.published_at ?? b.created_at) - Date.parse(a.published_at ?? a.created_at),
      );

    for (const release of ordered) {
      const asset = pickAsset(release);
      if (asset) {
        const value: ResolvedDownload = {
          product,
          tag: release.tag_name,
          asset: asset.name,
          url: asset.browser_download_url,
          source: "asset",
        };
        cache.set(product, { at: Date.now(), value });
        return value;
      }
    }

    // Releases exist but none carries an installer: send people to the newest release page.
    const newest = ordered[0];
    const value: ResolvedDownload = newest
      ? {
          product,
          tag: newest.tag_name,
          asset: null,
          url: `https://github.com/${repo}/releases/tag/${encodeURIComponent(newest.tag_name)}`,
          source: "fallback",
        }
      : fallbackValue;
    cache.set(product, { at: Date.now(), value });
    return value;
  } catch {
    return fallbackValue;
  }
}
