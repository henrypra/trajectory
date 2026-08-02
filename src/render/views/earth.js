/**
 * Geocentric view: Earth, the Moon and its orbit, the GEO ring.
 *
 * The Moon is always kept in frame, which makes low orbits vanishingly small —
 * so a near-Earth inset takes over whenever the ship is still close to home.
 */

import { AU_KM, RADIUS } from '../../core/constants.js';
import { planetPos, moonRel } from '../../core/ephemeris.js';
import { camera, lerpFit } from '../camera.js';
import { drawPath, drawRocketMarker, drawEarthTextured, drawMoonDisc, drawCrashMark } from '../draw.js';
import { fmtKm } from '../../util/format.js';

const GEO_RADIUS_KM = 42164;
const MAX_BODY_PX = 50000;
const INSET_RANGE_KM = 250000;

export function renderEarth(ctx, { W, H, jd, ship, state }) {
  const ep = planetPos('Earth', jd);
  const m = moonRel(jd);
  const moonDistance = Math.hypot(m.x, m.y);

  let target = moonDistance * 1.22;
  let dE = 0;
  if (state) {
    dE = Math.hypot(state.x - ep.x, state.y - ep.y);
    target = Math.max(target, Math.min(dE * 1.35, 0.02));
  }
  const fit = lerpFit('earth', target);
  const sc = Math.min(W, H) / 2 / fit;
  camera.lastScale.earth = sc;
  const cx = W / 2 - camera.pan.earth.x * sc;
  const cy = H / 2 - camera.pan.earth.y * sc;

  // --- the Moon's orbit ---
  ctx.strokeStyle = 'rgba(150,162,235,.5)';
  ctx.setLineDash([5, 5]);
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  for (let k = 0; k <= 110; k++) {
    const q = moonRel(jd - 13.7 + 27.4 * k / 110);
    if (k) ctx.lineTo(cx + q.x * sc, cy + q.y * sc);
    else ctx.moveTo(cx + q.x * sc, cy + q.y * sc);
  }
  ctx.closePath();
  ctx.stroke();
  ctx.setLineDash([]);
  {
    const q = moonRel(jd + 6.85);
    ctx.fillStyle = 'rgba(150,162,235,.8)';
    ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('Mondbahn', cx + q.x * sc + 6, cy + q.y * sc - 5);
  }

  // --- GEO ring ---
  const geoPx = GEO_RADIUS_KM / AU_KM * sc;
  if (geoPx > 20 && geoPx < Math.max(W, H)) {
    ctx.strokeStyle = 'rgba(242,90,45,.5)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.arc(cx, cy, geoPx, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,150,100,.95)';
    ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText('GEO-Ring', cx + geoPx * .72, cy - geoPx * .72);
  }

  // --- Earth ---
  const er = Math.min(MAX_BODY_PX, Math.max(4, RADIUS.Earth / AU_KM * sc));
  drawEarthTextured(ctx, cx, cy, er, Math.atan2(-ep.y, -ep.x), -(jd % 1) * 2 * Math.PI);
  ctx.fillStyle = 'rgba(214,224,255,.9)';
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('Erde', cx + er + 6, cy - er - 4);

  // --- Moon ---
  const mx = cx + m.x * sc, my = cy + m.y * sc;
  const mr = Math.min(MAX_BODY_PX, Math.max(6, RADIUS.Moon / AU_KM * sc));
  drawMoonDisc(ctx, mx, my, mr);
  ctx.fillStyle = 'rgba(214,224,255,.9)';
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('Mond', mx + mr + 6, my - mr - 3);
  ctx.fillStyle = 'rgba(150,162,235,.85)';
  ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText(fmtKm(moonDistance * AU_KM), mx + mr + 6, my - mr + 8);

  // --- trajectory ---
  if (ship && state) {
    drawPath(ctx, ship, (s) => {
      const e = planetPos('Earth', s.t);
      return { x: cx + (s.x - e.x) * sc, y: cy + (s.y - e.y) * sc };
    }, jd, 2500);
    drawRocketMarker(ctx, cx + (state.x - ep.x) * sc, cy + (state.y - ep.y) * sc, W, H, fmtKm(dE * AU_KM));
  }
  if (ship && ship.crash && jd >= ship.crash.jd) {
    const last = ship.samples[ship.samples.length - 1];
    drawCrashMark(ctx, cx + (last.x - ep.x) * sc, cy + (last.y - ep.y) * sc);
  }

  if (ship && state && dE * AU_KM < INSET_RANGE_KM && !ship.crash) {
    drawNearEarthInset(ctx, W, H, jd, ep, ship, state, dE);
  }
}

/** Keeps satellite missions readable while the Moon stays in the main frame. */
function drawNearEarthInset(ctx, W, H, jd, ep, ship, state, dE) {
  const iw = 196, ih = 152, ix = 14, iy = H - ih - 14, r = 12;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(ix + r, iy);
  ctx.lineTo(ix + iw - r, iy); ctx.quadraticCurveTo(ix + iw, iy, ix + iw, iy + r);
  ctx.lineTo(ix + iw, iy + ih - r); ctx.quadraticCurveTo(ix + iw, iy + ih, ix + iw - r, iy + ih);
  ctx.lineTo(ix + r, iy + ih); ctx.quadraticCurveTo(ix, iy + ih, ix, iy + ih - r);
  ctx.lineTo(ix, iy + r); ctx.quadraticCurveTo(ix, iy, ix + r, iy);
  ctx.closePath();
  ctx.fillStyle = 'rgba(250,249,254,.93)';
  ctx.fill();
  ctx.strokeStyle = 'rgba(222,217,240,1)';
  ctx.lineWidth = 1;
  ctx.stroke();
  ctx.clip();

  const icx = ix + iw / 2, icy = iy + ih / 2 + 6;
  const ifit = Math.max(dE * 1.6, 60000 / AU_KM);
  const isc = (ih * 0.40) / ifit;

  const geoPx = GEO_RADIUS_KM / AU_KM * isc;
  if (geoPx > 8 && geoPx < iw) {
    ctx.strokeStyle = 'rgba(242,90,45,.55)';
    ctx.setLineDash([3, 4]);
    ctx.lineWidth = 1;
    ctx.beginPath(); ctx.arc(icx, icy, geoPx, 0, 7); ctx.stroke();
    ctx.setLineDash([]);
  }

  drawEarthTextured(ctx, icx, icy, Math.max(3, RADIUS.Earth / AU_KM * isc),
    Math.atan2(-ep.y, -ep.x), -(jd % 1) * 2 * Math.PI);

  const S = ship.samples;
  const stride = Math.max(1, Math.ceil(S.length / 700));
  ctx.beginPath();
  let first = true;
  for (let i = 0; i < S.length; i += stride) {
    const s = S[i];
    if (s.t > jd) break;
    const e = planetPos('Earth', s.t);
    const qx = icx + (s.x - e.x) * isc, qy = icy + (s.y - e.y) * isc;
    if (first) { ctx.moveTo(qx, qy); first = false; } else ctx.lineTo(qx, qy);
  }
  ctx.strokeStyle = 'rgba(242,90,45,.9)';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  const rx = icx + (state.x - ep.x) * isc, ry = icy + (state.y - ep.y) * isc;
  ctx.fillStyle = '#2f2a4a';
  ctx.beginPath(); ctx.arc(rx, ry, 3, 0, 7); ctx.fill();
  ctx.strokeStyle = '#f25a2d';
  ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(rx, ry, 5.5, 0, 7); ctx.stroke();

  ctx.fillStyle = 'rgba(107,102,144,.95)';
  ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('ERDNAH · ' + fmtKm(dE * AU_KM), ix + 11, iy + 17);
  ctx.restore();
}
