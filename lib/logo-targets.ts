/**
 * Sample the real RAINY STUDIO, RAINYDIVE, and RAINY LENS SVG marks into
 * particle target clouds so raindrops can coalesce into the brand emblems.
 */

export type LogoId = "studio" | "dive" | "lens";

export const STUDIO_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64">
  <path d="M32 6C32 6 12 27.4 12 39.4C12 50.2 20.8 58 32 58C43.2 58 52 50.2 52 39.4C52 27.4 32 6 32 6Z" fill="#d7f1ff"/>
  <path d="M32 16C32 16 19.5 31.2 19.5 39.2C19.5 46.2 25 51 32 51C39 51 44.5 46.2 44.5 39.2C44.5 31.2 32 16 32 16Z" fill="#38bdf8"/>
  <ellipse cx="27" cy="34.5" rx="4" ry="6" fill="#ffffff"/>
</svg>`;

export const DIVE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 36 36">
  <circle cx="18" cy="18" r="17.2" fill="#3a7dff"/>
  <path d="M18 7.5C18 7.5 10.8 15.6 10.8 20.6C10.8 24.65 14.02 27.8 18 27.8C21.98 27.8 25.2 24.65 25.2 20.6C25.2 15.6 18 7.5 18 7.5Z" fill="#f4fbff"/>
  <line x1="14.2" y1="22.1" x2="16.4" y2="19.1" stroke="#1764FF" stroke-width="1.9" stroke-linecap="round"/>
  <line x1="17.0" y1="23.3" x2="20.2" y2="17.8" stroke="#1764FF" stroke-width="1.9" stroke-linecap="round"/>
  <line x1="20.3" y1="22.6" x2="22.2" y2="19.4" stroke="#1764FF" stroke-width="1.9" stroke-linecap="round"/>
</svg>`;

export const LENS_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="-18 -18 36 36">
  <g fill="#9aefe6">
    <path fill-rule="evenodd" d="M17 0A17 17 0 1 0 0 17Z M0 -11A11 11 0 1 1 0 11A11 11 0 1 1 0 -11"/>
    <path d="M17 2A17 17 0 0 1 2 17Z"/>
    <circle cx="3" cy="-4" r="2.4" fill="#ffffff"/>
  </g>
</svg>`;

const SVG_BY_LOGO: Record<LogoId, string> = {
  studio: STUDIO_SVG,
  dive: DIVE_SVG,
  lens: LENS_SVG,
};

export type LogoCloud = {
  positions: Float32Array;
  tint: Float32Array;
};

function loadSvgImage(svg: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image();
    const blob = new Blob([svg], { type: "image/svg+xml" });
    const url = URL.createObjectURL(blob);
    image.onload = () => {
      URL.revokeObjectURL(url);
      resolve(image);
    };
    image.onerror = () => {
      URL.revokeObjectURL(url);
      reject(new Error("Failed to rasterize brand SVG"));
    };
    image.src = url;
  });
}

function seeded(i: number, salt: number) {
  const x = Math.sin(i * 12.9898 + salt * 78.233) * 43758.5453;
  return x - Math.floor(x);
}

function fallbackCloud(count: number, logo: LogoId): LogoCloud {
  const positions = new Float32Array(count * 3);
  const tint = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const t = i / count;
    const a = t * Math.PI * 2;
    tint[i] = 0.45;
    if (logo === "lens") {
      const ring = 0.78 + (i % 5) * 0.03;
      positions[i * 3] = Math.cos(a) * ring * 1.15;
      positions[i * 3 + 1] = Math.sin(a) * ring * 1.15;
      positions[i * 3 + 2] = (seeded(i, 3) - 0.5) * 0.12;
    } else if (logo === "dive") {
      const ring = i % 3 === 0 ? 0.42 : 1.12;
      positions[i * 3] = Math.cos(a) * ring;
      positions[i * 3 + 1] = Math.sin(a) * ring;
      positions[i * 3 + 2] = (seeded(i, 4) - 0.5) * 0.1;
    } else {
      const y = 1.15 - t * 2.3;
      const belly = Math.sin(Math.PI * Math.pow(t, 0.76)) * Math.pow(1 - t, 0.52) * 0.92;
      positions[i * 3] = Math.cos(a * 8.0) * belly;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = Math.sin(a * 8.0) * belly * 0.28;
    }
  }
  return { positions, tint };
}

function pixelTint(r: number, g: number, b: number) {
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  if (max > 230 && min > 210) return 1;
  if (b > r + 20 && g > 140) return 0.72;
  if (b > r + 30) return 0.28;
  return 0.5;
}

export async function sampleLogoTargets(logo: LogoId, count: number): Promise<LogoCloud> {
  try {
    const image = await loadSvgImage(SVG_BY_LOGO[logo]);
    const size = 512;
    const canvas = document.createElement("canvas");
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext("2d", { willReadFrequently: true });
    if (!ctx) return fallbackCloud(count, logo);

    ctx.clearRect(0, 0, size, size);
    ctx.drawImage(image, 0, 0, size, size);
    const pixels = ctx.getImageData(0, 0, size, size).data;

    const filled: number[] = [];
    const edges: number[] = [];
    let minX = size;
    let minY = size;
    let maxX = 0;
    let maxY = 0;

    for (let y = 1; y < size - 1; y += 1) {
      for (let x = 1; x < size - 1; x += 1) {
        const i = (y * size + x) * 4;
        if (pixels[i + 3] < 48) continue;
        filled.push(x, y);
        minX = Math.min(minX, x);
        minY = Math.min(minY, y);
        maxX = Math.max(maxX, x);
        maxY = Math.max(maxY, y);
        const left = pixels[(y * size + (x - 1)) * 4 + 3];
        const right = pixels[(y * size + (x + 1)) * 4 + 3];
        const up = pixels[((y - 1) * size + x) * 4 + 3];
        const down = pixels[((y + 1) * size + x) * 4 + 3];
        if (left < 48 || right < 48 || up < 48 || down < 48) edges.push(x, y);
      }
    }

    if (filled.length < 8) return fallbackCloud(count, logo);

    const boxW = Math.max(1, maxX - minX);
    const boxH = Math.max(1, maxY - minY);
    const cx = (minX + maxX) * 0.5;
    const cy = (minY + maxY) * 0.5;
    const target = logo === "studio" ? 1.72 : 1.58;
    const scale = target / Math.max(boxW, boxH);

    const positions = new Float32Array(count * 3);
    const tint = new Float32Array(count);
    const salt = logo === "studio" ? 1 : logo === "dive" ? 2 : 3;

    for (let i = 0; i < count; i += 1) {
      const useEdge = edges.length > 12 && i % 5 !== 0;
      const pool = useEdge ? edges : filled;
      const pick = Math.floor(seeded(i, salt) * (pool.length / 2));
      const px = pool[pick * 2] + (seeded(i, 11) - 0.5) * 0.55;
      const py = pool[pick * 2 + 1] + (seeded(i, 12) - 0.5) * 0.55;
      const sampleX = Math.max(0, Math.min(size - 1, Math.round(px)));
      const sampleY = Math.max(0, Math.min(size - 1, Math.round(py)));
      const pi = (sampleY * size + sampleX) * 4;
      const nx = (px - cx) * scale;
      const ny = (cy - py) * scale;
      const radial = Math.hypot(nx, ny);
      positions[i * 3] = nx;
      positions[i * 3 + 1] = ny;
      positions[i * 3 + 2] = 0.16 - radial * 0.045 + (seeded(i, 13) - 0.5) * 0.05;
      tint[i] = pixelTint(pixels[pi], pixels[pi + 1], pixels[pi + 2]);
    }

    return { positions, tint };
  } catch {
    return fallbackCloud(count, logo);
  }
}

export function buildRainField(count: number) {
  const rain = new Float32Array(count * 3);
  const seed = new Float32Array(count);
  const speed = new Float32Array(count);
  const scale = new Float32Array(count);
  for (let i = 0; i < count; i += 1) {
    const depth = seeded(i, 21);
    rain[i * 3] = (seeded(i, 22) * 2 - 1) * 8.6;
    rain[i * 3 + 1] = (seeded(i, 23) * 2 - 1) * 7.4;
    rain[i * 3 + 2] = -4.4 + depth * 5.6;
    seed[i] = seeded(i, 24);
    speed[i] = 0.62 + depth * 1.45 + seeded(i, 25) * 0.35;
    scale[i] = 0.018 + depth * 0.028;
  }
  return { rain, seed, speed, scale };
}
