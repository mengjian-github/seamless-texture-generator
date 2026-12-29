// The seamless-tile engine: pure, client-safe image maths shared by the tool
// and the example compare. Nothing here touches the DOM; the tool feeds it
// ImageData from a canvas and draws the result back.

export type SeamMode = "offset_blend" | "mirror";

export type EdgeCheck = {
  /** Largest channel delta between the left and right border columns. */
  maxHorizontal: number;
  /** Largest channel delta between the top and bottom border rows. */
  maxVertical: number;
  /** Largest channel delta between opposite corners. */
  maxCorner: number;
};

export type SeamResult = {
  out: ImageData;
  edge: EdgeCheck;
  mode: SeamMode;
  seamWidthPx: number;
  seamWidthPct: number;
  width?: number;
  height?: number;
};

/** Clamp the seam band to something the image can carry (never over a quarter of its short side). */
export function clampSeamWidth(width: number, seamPct: number): number {
  const max = Math.max(4, Math.floor(width / 4));
  return Math.max(4, Math.min(max, Math.round((width * seamPct) / 100)));
}

/**
 * Offset both axes by half the image (the classic wrap shift), then cross-fade
 * each shifted axis back into its original position within the corresponding
 * seam band. Opposite borders retain their original adjacency along the wrap
 * direction, with the same perpendicular blend applied to both borders.
 */
export function makeSeamless(src: ImageData, mode: SeamMode, seamPct: number): SeamResult {
  const { width: w, height: h, data } = src;
  const out = new Uint8ClampedArray(data.length);
  if (mode === "mirror") {
    // Quadrant mirror: every border continues into its own reflection.
    const hw = w >> 1;
    const hh = h >> 1;
    for (let y = 0; y < h; y++) {
      const sy = y < hh ? y : h - 1 - y;
      for (let x = 0; x < w; x++) {
        const sx = x < hw ? x : w - 1 - x;
        const i = (sy * w + sx) * 4;
        const o = (y * w + x) * 4;
        out[o] = data[i];
        out[o + 1] = data[i + 1];
        out[o + 2] = data[i + 2];
        out[o + 3] = data[i + 3];
      }
    }
    const edge = edgeCheck(w, h, out);
    return { out: new ImageData(out, w, h), edge, mode, seamWidthPx: 0, seamWidthPct: 0 };
  }
  // Wrapped copy: W(x,y) = original((x + w/2) % w, (y + h/2) % h)
  const sw = clampSeamWidth(Math.min(w, h), seamPct);
  // The wrap point lies between two pixels, including on odd-sized images.
  // Restore each coordinate independently so a horizontal seam is blended
  // across the whole row, even where there is no vertical seam, and vice versa.
  const band = (size: number) => {
    const weights = new Float64Array(size);
    const seam = size - (size >> 1);
    const radius = Math.max(1, (sw - 1) / 2);
    for (let pos = 1; pos < size - 1; pos++) {
      const distance = Math.max(pos - seam, seam - 1 - pos);
      const t = Math.max(0, 1 - distance / radius);
      weights[pos] = t * t * (3 - 2 * t);
    }
    return weights;
  };
  const blendX = band(w);
  const blendY = band(h);
  for (let y = 0; y < h; y++) {
    const wy = (y + (h >> 1)) % h;
    const ay = blendY[y];
    for (let x = 0; x < w; x++) {
      const wx = (x + (w >> 1)) % w;
      const ax = blendX[x];
      const i = (wy * w + wx) * 4;
      const o = (y * w + x) * 4;
      if (ax === 0 && ay === 0) {
        out[o] = data[i];
        out[o + 1] = data[i + 1];
        out[o + 2] = data[i + 2];
        out[o + 3] = data[i + 3];
        continue;
      }
      const j = (wy * w + x) * 4;
      const k = (y * w + wx) * 4;
      // Premultiply before interpolation to keep invisible colours out of the blend.
      const a = (1 - ax) * (1 - ay) * data[i + 3];
      const b = ax * (1 - ay) * data[j + 3];
      const c = (1 - ax) * ay * data[k + 3];
      const e = ax * ay * data[o + 3];
      const alpha = a + b + c + e;
      out[o + 3] = alpha;
      if (out[o + 3] !== 0) {
        for (let ch = 0; ch < 3; ch++) {
          out[o + ch] = (a * data[i + ch] + b * data[j + ch] +
            c * data[k + ch] + e * data[o + ch]) / alpha;
        }
      }
    }
  }
  const edge = edgeCheck(w, h, out);
  return { out: new ImageData(out, w, h), edge, mode, seamWidthPx: sw, seamWidthPct: seamPct };
}

/** Measure, do not assert: the largest per-channel difference across each pair of opposite borders. */
export function edgeCheck(w: number, h: number, px: Uint8ClampedArray): EdgeCheck {
  let maxH = 0;
  let maxV = 0;
  for (let y = 0; y < h; y++) {
    const l = y * w * 4;
    const r = (y * w + w - 1) * 4;
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(px[l + c] - px[r + c]);
      if (d > maxH) maxH = d;
    }
  }
  for (let x = 0; x < w; x++) {
    const t = x * 4;
    const b = ((h - 1) * w + x) * 4;
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(px[t + c] - px[b + c]);
      if (d > maxV) maxV = d;
    }
  }
  const corner = (x: number, y: number, c: number) => px[(y * w + x) * 4 + c];
  let maxC = 0;
  const pairs: [number, number, number, number][] = [
    [0, 0, w - 1, h - 1],
    [w - 1, 0, 0, h - 1],
    [0, h - 1, w - 1, 0],
    [w - 1, h - 1, 0, 0],
  ];
  for (const [x1, y1, x2, y2] of pairs) {
    for (let c = 0; c < 4; c++) {
      const d = Math.abs(corner(x1, y1, c) - corner(x2, y2, c));
      if (d > maxC) maxC = d;
    }
  }
  return { maxHorizontal: maxH, maxVertical: maxV, maxCorner: maxC };
}

// ---- Procedural sample swatches (original material, generated in the browser, zero network requests) ----

export type SampleKind = "limestone" | "slate" | "twill";
export const SAMPLE_SIZE = 640;

/** Deterministic hash noise in [0,1). */
function hash(x: number, y: number, s: number): number {
  let n = (x | 0) * 374761393 + (y | 0) * 668265263 + (s | 0) * 1274126177;
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967295;
}

function valueNoise(x: number, y: number, freq: number, seed: number): number {
  const gx = Math.floor(x * freq);
  const gy = Math.floor(y * freq);
  const fx = x * freq - gx;
  const fy = y * freq - gy;
  const sx = fx * fx * (3 - 2 * fx);
  const sy = fy * fy * (3 - 2 * fy);
  const a = hash(gx, gy, seed);
  const b = hash(gx + 1, gy, seed);
  const c = hash(gx, gy + 1, seed);
  const d = hash(gx + 1, gy + 1, seed);
  return a + (b - a) * sx + (c - a) * sy + (a - b - c + d) * sx * sy;
}

function fbm(x: number, y: number, seed: number, octaves = 4, fx = 8, fy = 8): number {
  let v = 0;
  let amp = 0.5;
  let norm = 0;
  for (let o = 0; o < octaves; o++) {
    v += valueNoise(x, y, fx, seed + o * 101) * amp;
    norm += amp;
    amp *= 0.5;
    fx *= 2;
    fy *= 2;
  }
  return v / norm;
}

/** Draw one sample swatch onto a canvas of the given size. */
export function drawSample(kind: SampleKind, canvas: HTMLCanvasElement, size = SAMPLE_SIZE): void {
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return;
  const img = ctx.createImageData(size, size);
  const px = img.data;
  for (let y = 0; y < size; y++) {
    const ny = y / size;
    for (let x = 0; x < size; x++) {
      const nx = x / size;
      let r = 0;
      let g = 0;
      let b = 0;
      if (kind === "limestone") {
        const v = fbm(nx, ny, 11, 4, 5, 5);
        const grain = valueNoise(nx, ny, 120, 31);
        const base = 196 + (v - 0.5) * 56 + (grain - 0.5) * 14;
        r = base + 10;
        g = base + 3;
        b = base - 10;
        if (hash(x, y, 77) > 0.996) {
          r -= 46;
          g -= 46;
          b -= 46;
        }
      } else if (kind === "slate") {
        const v = fbm(nx, ny, 23, 5, 6, 18);
        const crack = Math.abs(fbm(nx, ny, 41, 3, 4, 9) - 0.5);
        const base = 112 + (v - 0.5) * 44 - (crack < 0.015 ? 26 : 0);
        r = base - 6;
        g = base + 4;
        b = base;
      } else {
        // Twill weave: diagonal ribs with a soft thread wobble.
        const wobble = (valueNoise(nx, ny, 24, 57) - 0.5) * 2.4;
        const rib = ((x + y) * 0.5 + wobble) % 9;
        const thread = rib < 4.5 ? 1 : 0;
        const fuzz = valueNoise(nx, ny, 90, 63);
        const base = (thread ? 150 : 116) + (fuzz - 0.5) * 16;
        r = base + 6;
        g = base;
        b = base - 14;
      }
      const o = (y * size + x) * 4;
      px[o] = r;
      px[o + 1] = g;
      px[o + 2] = b;
      px[o + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
}

export const SAMPLES: { kind: SampleKind; label: string }[] = [
  { kind: "limestone", label: "Limestone" },
  { kind: "slate", label: "Slate" },
  { kind: "twill", label: "Twill fabric" },
];
