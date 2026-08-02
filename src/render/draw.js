/** Shared canvas primitives: the rocket, the trajectory, the Earth, markers. */

import { TRAJECTORY_COLOR, BURN_COLOR } from './palette.js';

/**
 * The rocket's live position. Off-screen it collapses to an edge arrow with a
 * distance label, so you always know where it went.
 */
export function drawRocketMarker(ctx, x, y, W, H, label) {
  const margin = 26;
  if (x < -margin || x > W + margin || y < -margin || y > H + margin) {
    const cx = W / 2, cy = H / 2;
    const dx = x - cx, dy = y - cy;
    const t = Math.max(Math.abs(dx) / (W / 2 - 30), Math.abs(dy) / (H / 2 - 30));
    const ax = cx + dx / t, ay = cy + dy / t;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.rotate(Math.atan2(dy, dx));
    ctx.fillStyle = '#f25a2d';
    ctx.beginPath();
    ctx.moveTo(10, 0); ctx.lineTo(-6, -6); ctx.lineTo(-6, 6); ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.fillStyle = 'rgba(255,176,138,.95)';
    ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = ax > W / 2 ? 'right' : 'left';
    ctx.fillText('🚀 ' + label, ax + (ax > W / 2 ? -16 : 16), ay + 4);
    ctx.textAlign = 'left';
    return;
  }
  const pulse = (performance.now() % 1600) / 1600;
  ctx.strokeStyle = `rgba(242,90,45,${0.75 - 0.6 * pulse})`;
  ctx.lineWidth = 1.5;
  ctx.beginPath(); ctx.arc(x, y, 5 + 9 * pulse, 0, 7); ctx.stroke();
  ctx.fillStyle = '#fff6ec';
  ctx.beginPath(); ctx.arc(x, y, 3.4, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f25a2d';
  ctx.beginPath(); ctx.arc(x, y, 6, 0, 7); ctx.stroke();
}

/**
 * The flown trajectory up to `uptoJd`, decimated to `maxPoints` so a
 * multi-year flight still draws in one frame. Returns the last projected point.
 */
export function drawPath(ctx, ship, project, uptoJd, maxPoints = 2500) {
  const S = ship.samples;
  let n = 0;
  for (const s of S) { if (s.t > uptoJd) break; n++; }
  if (n < 2) return null;

  const stride = Math.max(1, Math.ceil(n / maxPoints));
  ctx.beginPath();
  let first = true;
  for (let i = 0; i < n; i += stride) {
    const p = project(S[i]);
    if (first) { ctx.moveTo(p.x, p.y); first = false; } else ctx.lineTo(p.x, p.y);
  }
  const last = project(S[n - 1]);
  ctx.lineTo(last.x, last.y);

  ctx.strokeStyle = TRAJECTORY_COLOR;
  ctx.lineWidth = 1.6;
  ctx.shadowColor = 'rgba(255,120,70,.35)';
  ctx.shadowBlur = 4;
  ctx.stroke();
  ctx.shadowBlur = 0;

  if (ship.tracker.burnDone && ship.burnJd <= uptoJd) {
    const state = ship.stateAt(ship.burnJd);
    if (state) {
      const p = project(state);
      ctx.fillStyle = BURN_COLOR;
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(Math.PI / 4);
      ctx.fillRect(-3, -3, 6, 6);
      ctx.restore();
    }
  }
  return last;
}

/** Earth with oceans, land, cloud and a day/night terminator. `rot` turns it once a day. */
export function drawEarthTextured(ctx, cx, cy, r, sunAngle, rot) {
  ctx.save();
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.clip();

  const ocean = ctx.createRadialGradient(cx - r * .3, cy - r * .3, r * .05, cx, cy, r);
  ocean.addColorStop(0, '#4b93d8');
  ocean.addColorStop(1, '#1e4f88');
  ctx.fillStyle = ocean;
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.fill();

  if (r > 3) {
    const land = [
      [0.00, .42, .46, .30], [0.55, .38, .30, .44], [1.15, .55, .34, .22],
      [1.95, .30, .26, .34], [2.60, .60, .40, .20], [3.45, .35, .28, .30],
      [4.60, .52, .22, .26], [5.40, .28, .30, .22],
    ];
    ctx.fillStyle = '#4f8a5b';
    for (const [a, rr, w, h] of land) {
      const A = a + rot;
      ctx.beginPath();
      ctx.ellipse(cx + Math.cos(A) * r * rr, cy + Math.sin(A) * r * rr, w * r * .5, h * r * .5, A * .7, 0, 7);
      ctx.fill();
    }
    ctx.globalAlpha = .5;
    ctx.fillStyle = '#d9e9dc';
    ctx.beginPath();
    ctx.ellipse(cx + Math.cos(rot * 1.1) * r * .2, cy - r * .72, r * .5, r * .16, 0.3, 0, 7);
    ctx.fill();
    ctx.beginPath();
    ctx.ellipse(cx - Math.cos(rot * 0.9) * r * .3, cy + r * .66, r * .55, r * .18, -0.2, 0, 7);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const nx = -Math.cos(sunAngle), ny = -Math.sin(sunAngle);
  const night = ctx.createLinearGradient(cx - nx * r, cy - ny * r, cx + nx * r, cy + ny * r);
  night.addColorStop(0, 'rgba(4,8,22,0)');
  night.addColorStop(.5, 'rgba(4,8,22,.18)');
  night.addColorStop(1, 'rgba(4,8,22,.8)');
  ctx.fillStyle = night;
  ctx.fillRect(cx - r, cy - r, r * 2, r * 2);
  ctx.restore();

  ctx.strokeStyle = 'rgba(150,200,255,.55)';
  ctx.lineWidth = Math.max(1, r * .05);
  ctx.beginPath(); ctx.arc(cx, cy, r, 0, 7); ctx.stroke();
}

/** The Moon, with a couple of craters once it is big enough to show them. */
export function drawMoonDisc(ctx, x, y, r) {
  const g = ctx.createRadialGradient(x - r * .35, y - r * .35, 0, x, y, r);
  g.addColorStop(0, '#ffffff');
  g.addColorStop(1, '#b9b6cc');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
  ctx.strokeStyle = 'rgba(255,255,255,.3)';
  ctx.lineWidth = 1;
  ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.stroke();
  if (r > 7) {
    ctx.fillStyle = 'rgba(120,114,150,.35)';
    ctx.beginPath(); ctx.arc(x - r * .25, y - r * .1, r * .26, 0, 7); ctx.fill();
    ctx.beginPath(); ctx.arc(x + r * .3, y + r * .28, r * .17, 0, 7); ctx.fill();
  }
}

export function drawPalm(ctx, x, y, h, col) {
  ctx.strokeStyle = col;
  ctx.fillStyle = col;
  ctx.lineWidth = Math.max(1, h * .1);
  ctx.beginPath();
  ctx.moveTo(x, y);
  ctx.quadraticCurveTo(x + h * .18, y - h * .55, x + h * .08, y - h);
  ctx.stroke();
  const tx = x + h * .08, ty = y - h;
  for (const a of [-2.6, -1.9, -1.1, -0.4, 0.3]) {
    ctx.beginPath();
    ctx.moveTo(tx, ty);
    ctx.quadraticCurveTo(
      tx + Math.cos(a) * h * .5, ty + Math.sin(a) * h * .5 - h * .12,
      tx + Math.cos(a) * h * .7, ty + Math.sin(a) * h * .7 + h * .1,
    );
    ctx.lineWidth = Math.max(1, h * .07);
    ctx.stroke();
  }
}

/** The rocket itself, base-anchored. `ang` is the math angle of travel (π/2 = straight up). */
export function drawRocket(ctx, xb, yb, h, ang, flameK, sil) {
  ctx.save();
  ctx.translate(xb, yb);
  ctx.rotate(Math.PI / 2 - ang);

  const w = h * 0.24;
  const Y = (v) => -v;
  const lw = Math.max(1, h * .022);

  if (flameK > 0.02) {
    const t = performance.now();
    const fl = h * (0.55 + 0.1 * Math.sin(t * 0.021) + 0.06 * Math.sin(t * 0.0077)) * flameK;
    const g = ctx.createLinearGradient(0, 0, 0, fl);
    g.addColorStop(0, '#ffd166');
    g.addColorStop(1, 'rgba(255,150,80,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(-w * .26, 0);
    ctx.quadraticCurveTo(0, fl * .35, 0, fl);
    ctx.quadraticCurveTo(0, fl * .35, w * .26, 0);
    ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,255,240,.85)';
    ctx.beginPath();
    ctx.moveTo(-w * .12, 0);
    ctx.quadraticCurveTo(0, fl * .2, 0, fl * .5);
    ctx.quadraticCurveTo(0, fl * .2, w * .12, 0);
    ctx.closePath(); ctx.fill();
  }

  // fins
  ctx.fillStyle = '#f25a2d';
  ctx.beginPath();
  ctx.moveTo(-w * .5, Y(h * .07));
  ctx.quadraticCurveTo(-w * 1.02, Y(h * .02), -w * 1.05, Y(0));
  ctx.lineTo(-w * .5, Y(0)); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = sil; ctx.lineWidth = lw * .8; ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(w * .5, Y(h * .07));
  ctx.quadraticCurveTo(w * 1.02, Y(h * .02), w * 1.05, Y(0));
  ctx.lineTo(w * .5, Y(0)); ctx.closePath(); ctx.fill(); ctx.stroke();

  // nozzle
  ctx.fillStyle = sil;
  ctx.beginPath();
  ctx.moveTo(-w * .24, Y(h * .07)); ctx.lineTo(w * .24, Y(h * .07));
  ctx.lineTo(w * .34, Y(0)); ctx.lineTo(-w * .34, Y(0));
  ctx.closePath(); ctx.fill();

  // body + nose
  ctx.beginPath();
  ctx.moveTo(-w * .5, Y(h * .07));
  ctx.lineTo(-w * .5, Y(h * .78));
  ctx.quadraticCurveTo(-w * .5, Y(h * .9), 0, Y(h));
  ctx.quadraticCurveTo(w * .5, Y(h * .9), w * .5, Y(h * .78));
  ctx.lineTo(w * .5, Y(h * .07));
  ctx.closePath();
  ctx.fillStyle = '#ffffff'; ctx.fill();
  ctx.strokeStyle = sil; ctx.lineWidth = lw; ctx.stroke();

  ctx.beginPath();
  ctx.moveTo(-w * .5, Y(h * .82));
  ctx.quadraticCurveTo(-w * .5, Y(h * .9), 0, Y(h));
  ctx.quadraticCurveTo(w * .5, Y(h * .9), w * .5, Y(h * .82));
  ctx.closePath();
  ctx.fillStyle = '#f25a2d'; ctx.fill();

  if (h > 18) {
    ctx.fillStyle = '#f25a2d';
    ctx.fillRect(-w * .5, Y(h * .62), w, h * .05);
    ctx.fillStyle = '#aeb4ee';
    ctx.beginPath(); ctx.arc(0, Y(h * .71), w * .2, 0, 7); ctx.fill();
    ctx.strokeStyle = sil; ctx.lineWidth = lw * .8;
    ctx.beginPath(); ctx.arc(0, Y(h * .71), w * .2, 0, 7); ctx.stroke();
  }
  ctx.restore();
}

export function drawCrashMark(ctx, x, y, size = 12) {
  ctx.fillStyle = '#e15b6c';
  ctx.font = `${size}px sans-serif`;
  ctx.fillText('✕', x - size / 3, y + size / 3);
}
