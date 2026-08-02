/** Colour interpolation and the sky palette used by the ground view. */

export function rgbOf(col) {
  if (col[0] === '#') {
    const v = parseInt(col.slice(1), 16);
    return [(v >> 16) & 255, (v >> 8) & 255, v & 255];
  }
  const m = col.match(/[\d.]+/g);
  return [+m[0], +m[1], +m[2]];
}

export function hexLerp(a, b, f) {
  const pa = parseInt(a.slice(1), 16), pb = parseInt(b.slice(1), 16);
  const r = Math.round(((pa >> 16) & 255) + (((pb >> 16) & 255) - ((pa >> 16) & 255)) * f);
  const g = Math.round(((pa >> 8) & 255) + (((pb >> 8) & 255) - ((pa >> 8) & 255)) * f);
  const b2 = Math.round((pa & 255) + ((pb & 255) - (pa & 255)) * f);
  return `rgb(${r},${g},${b2})`;
}

export function mixCol(a, b, f) {
  const A = rgbOf(a), B = rgbOf(b);
  return `rgb(${Math.round(A[0] + (B[0] - A[0]) * f)},`
    + `${Math.round(A[1] + (B[1] - A[1]) * f)},`
    + `${Math.round(A[2] + (B[2] - A[2]) * f)})`;
}

export function shade(col, f) {
  const [r, g, b] = rgbOf(col);
  return `rgb(${Math.round(r * f)},${Math.round(g * f)},${Math.round(b * f)})`;
}

/** Smooth 0..1 visibility ramp in log-zoom space: fades in over a..b, out over c..d. */
export function vis(fit, a, b, c, d) {
  const L = Math.log(fit);
  if (L <= Math.log(a) || L >= Math.log(d)) return 0;
  if (L < Math.log(b)) return (L - Math.log(a)) / (Math.log(b) - Math.log(a));
  if (L > Math.log(c)) return (Math.log(d) - L) / (Math.log(d) - Math.log(c));
  return 1;
}

/** Keyframes by sun elevation: [elevation°, sky top→horizon, ground, silhouette, starAlpha]. */
const SKY_KEYS = [
  [-18, ['#2c3166', '#3a3f7a', '#4d4a8c', '#6a5a8f'], '#2b2750', '#1d1a3a', 1.0],
  [-9, ['#5b60b8', '#8a7ac2', '#c793a8', '#e8a37f'], '#332c58', '#221e40', 0.8],
  [-3, ['#8f94e8', '#c9a4de', '#f6ad98', '#ffd9a3'], '#3d3660', '#2a2547', 0.4],
  [4, ['#7d9ce8', '#a9b8ee', '#e8c9c0', '#ffdf9e'], '#5c7264', '#3a4b44', 0.1],
  [15, ['#6bb1f2', '#8fc4f5', '#bcdcf9', '#e6f2fd'], '#7e957f', '#4d5f52', 0.0],
];

export function skyPalette(elevation) {
  const K = SKY_KEYS;
  if (elevation <= K[0][0]) return { sky: K[0][1], ground: K[0][2], sil: K[0][3], starA: K[0][4] };
  const last = K[K.length - 1];
  if (elevation >= last[0]) return { sky: last[1], ground: last[2], sil: last[3], starA: last[4] };
  for (let i = 0; i < K.length - 1; i++) {
    if (elevation >= K[i][0] && elevation < K[i + 1][0]) {
      const f = (elevation - K[i][0]) / (K[i + 1][0] - K[i][0]);
      return {
        sky: K[i][1].map((c, j) => hexLerp(c, K[i + 1][1][j], f)),
        ground: hexLerp(K[i][2], K[i + 1][2], f),
        sil: hexLerp(K[i][3], K[i + 1][3], f),
        starA: K[i][4] + (K[i + 1][4] - K[i][4]) * f,
      };
    }
  }
  return { sky: last[1], ground: last[2], sil: last[3], starA: last[4] };
}

export const SPACE_COLOR = '#0b0f26';
export const TRAJECTORY_COLOR = 'rgba(242,90,45,.9)';
export const BURN_COLOR = '#7c6fd0';
export const CRASH_COLOR = '#e15b6c';
