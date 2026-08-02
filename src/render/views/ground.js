/**
 * Ground view: Cape Canaveral, in a frame that rotates with the Earth at the
 * pad's real longitude, lit by the real position of the Sun.
 *
 * The first fraction of a day is a cosmetic ascent animation — a real gravity
 * turn is out of scope — which is then blended into the true trajectory with a
 * Hermite curve that matches both position and heading at the handover.
 */

import {
  RADIUS, AU_KM, ASCENT_DAYS, ASCENT_BLEND_DAYS, ASCENT_DOWNRANGE_KM, ASCENT_ALTITUDE_KM,
} from '../../core/constants.js';
import { planetPos, moonRel, bodyVel } from '../../core/ephemeris.js';
import { lerpFit } from '../camera.js';
import { skyPalette, mixCol, shade, vis, hexLerp, SPACE_COLOR } from '../palette.js';
import { drawRocket, drawRocketMarker, drawPalm, drawCrashMark } from '../draw.js';
import { fmtKm } from '../../util/format.js';

/** Longitude 80.577° W expressed as hours behind UTC (mean solar time). */
const CAPE_TZ = 80.577 / 15;
/** Past this many km the rotating pad frame stops being meaningful. */
const GROUND_MAX_KM = 600;
/** Distance over which the cosmetic ascent offset fades out, in km. */
const OFFSET_FADE_KM = 40000;

function padSolarHours(jd) {
  const utc = ((jd + 0.5) % 1) * 24;
  return ((utc - CAPE_TZ) % 24 + 24) % 24;
}

/** Local up/east basis and pad position at the Cape, in heliocentric AU. */
function localFrame(jd) {
  const ep = planetPos('Earth', jd);
  const rm = Math.hypot(ep.x, ep.y);
  const rHx = ep.x / rm, rHy = ep.y / rm;               // away from the Sun
  const psi = (padSolarHours(jd) - 12) / 24 * 2 * Math.PI;  // 0 at local solar noon
  const ax = -rHx, ay = -rHy;                            // at noon the pad faces the Sun
  const ux = ax * Math.cos(psi) - ay * Math.sin(psi);
  const uy = ax * Math.sin(psi) + ay * Math.cos(psi);    // local "up"
  return {
    px: ep.x + ux * RADIUS.Earth / AU_KM,
    py: ep.y + uy * RADIUS.Earth / AU_KM,
    ux, uy, tx: -uy, ty: ux,                             // tx/ty = local east / downrange
  };
}

function toLocalKm(x, y, F) {
  const dx = x - F.px, dy = y - F.py;
  return { x: (dx * F.tx + dy * F.ty) * AU_KM, y: (dx * F.ux + dy * F.uy) * AU_KM };
}

/** Position, heading and engine glow of the rocket in local pad coordinates. */
function displayedRocket(jd, ship, state, F) {
  const T = jd - ship.jd0;
  const trueLocal = toLocalKm(state.x, state.y, F);
  const { handoff, end } = ship.ascent;

  if (T < ASCENT_DAYS) {
    const f = Math.max(1e-3, Math.min(1, T / ASCENT_DAYS));
    return {
      disp: {
        x: ASCENT_DOWNRANGE_KM * Math.pow(f, 2.6),
        y: ASCENT_ALTITUDE_KM * Math.pow(f, 1.6),
        ang: Math.atan2(ASCENT_ALTITUDE_KM * 1.6 * Math.pow(f, 0.6),
                        ASCENT_DOWNRANGE_KM * 2.6 * Math.pow(f, 1.6)),
      },
      flameK: 1,
    };
  }

  if (handoff && T < ASCENT_DAYS + ASCENT_BLEND_DAYS) {
    // Hermite blend: matches position AND direction of travel at both ends.
    const handLocal = toLocalKm(handoff.x, handoff.y, localFrame(handoff.t));
    const offset = { x: ASCENT_DOWNRANGE_KM - handLocal.x, y: ASCENT_ALTITUDE_KM - handLocal.y };
    const Fe = localFrame(end.t);
    const endLocal = toLocalKm(end.x, end.y, Fe);
    const fade = Math.max(0, 1 - Math.max(0, Math.hypot(endLocal.x, endLocal.y) - 400) / OFFSET_FADE_KM);
    const P1 = { x: endLocal.x + offset.x * fade, y: endLocal.y + offset.y * fade };
    const V0 = { x: ASCENT_DOWNRANGE_KM * 2.6 / ASCENT_DAYS, y: ASCENT_ALTITUDE_KM * 1.6 / ASCENT_DAYS };
    const V1 = {
      x: (end.vx * Fe.tx + end.vy * Fe.ty) * 86400,
      y: (end.vx * Fe.ux + end.vy * Fe.uy) * 86400,
    };
    const u = Math.max(0, Math.min(1, (T - ASCENT_DAYS) / ASCENT_BLEND_DAYS));
    const h00 = 2 * u ** 3 - 3 * u * u + 1, h10 = u ** 3 - 2 * u * u + u;
    const h01 = -2 * u ** 3 + 3 * u * u, h11 = u ** 3 - u * u;
    const d00 = 6 * u * u - 6 * u, d10 = 3 * u * u - 4 * u + 1;
    const d01 = -6 * u * u + 6 * u, d11 = 3 * u * u - 2 * u;
    return {
      disp: {
        x: h00 * ASCENT_DOWNRANGE_KM + h10 * ASCENT_BLEND_DAYS * V0.x + h01 * P1.x + h11 * ASCENT_BLEND_DAYS * V1.x,
        y: h00 * ASCENT_ALTITUDE_KM + h10 * ASCENT_BLEND_DAYS * V0.y + h01 * P1.y + h11 * ASCENT_BLEND_DAYS * V1.y,
        ang: Math.atan2(
          d00 * ASCENT_ALTITUDE_KM + d10 * ASCENT_BLEND_DAYS * V0.y + d01 * P1.y + d11 * ASCENT_BLEND_DAYS * V1.y,
          d00 * ASCENT_DOWNRANGE_KM + d10 * ASCENT_BLEND_DAYS * V0.x + d01 * P1.x + d11 * ASCENT_BLEND_DAYS * V1.x,
        ),
      },
      flameK: Math.max(0, 1 - u),
    };
  }

  if (!ship.ascent.handLocal) {
    const h = handoff || ship.stateAt(ship.jd0 + ASCENT_DAYS);
    ship.ascent.handLocal = toLocalKm(h.x, h.y, localFrame(h.t));
  }
  const offset = {
    x: ASCENT_DOWNRANGE_KM - ship.ascent.handLocal.x,
    y: ASCENT_ALTITUDE_KM - ship.ascent.handLocal.y,
  };
  const fade = Math.max(0, 1 - Math.max(0, Math.hypot(trueLocal.x, trueLocal.y) - 400) / OFFSET_FADE_KM);
  const ev = bodyVel('Earth', jd);
  const vx = state.vx - ev.x, vy = state.vy - ev.y;
  return {
    disp: {
      x: trueLocal.x + offset.x * fade,
      y: trueLocal.y + offset.y * fade,
      ang: Math.atan2(vx * F.ux + vy * F.uy, vx * F.tx + vy * F.ty),
    },
    flameK: Math.max(0, 1 - (T - ASCENT_DAYS) / (ASCENT_DAYS * 0.35)),
  };
}

export function renderGround(ctx, { W, H, jd, ship, state, stars, trail }) {
  const F = localFrame(jd);

  let disp = null, flameK = 0;
  if (ship && state) {
    ({ disp, flameK } = displayedRocket(jd, ship, state, F));
    // Trail, time-aware so rewinding trims it. Only recorded while we are still
    // in the local scene — beyond that the rotating frame smears it into a spiral.
    while (trail.length && trail[trail.length - 1].t > jd) trail.pop();
    if (Math.hypot(disp.x, disp.y) < 900 && (!trail.length || jd - trail[trail.length - 1].t > 1e-6)) {
      trail.push({ t: jd, x: disp.x, y: disp.y });
      if (trail.length > 600) trail.shift();
    }
  }

  // --- camera ---
  let target = disp ? Math.max(2.5, Math.hypot(disp.x, disp.y) * 1.5) : 2.5;
  target = Math.min(target, GROUND_MAX_KM);
  const fit = lerpFit('ground', target);
  const sc = (H * 0.82) / fit;
  const padX = W * 0.42, padY = H * 0.85;
  const toPx = (q) => ({ x: padX + q.x * sc, y: padY - q.y * sc });

  // --- sun geometry & sky ---
  const sunLocal = toLocalKm(0, 0, F);
  const sunDist = Math.hypot(sunLocal.x, sunLocal.y);
  const sunEl = Math.asin(sunLocal.y / sunDist) * 180 / Math.PI;
  const sunAz = Math.atan2(sunLocal.y, sunLocal.x);
  const P = skyPalette(sunEl);

  // above ~15 km of view height the air thins out: blend the sky toward space
  const spaceF = Math.max(0, Math.min(0.9, (Math.log(fit) - Math.log(15)) / (Math.log(400) - Math.log(15))));
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, mixCol(P.sky[0], SPACE_COLOR, spaceF));
  sky.addColorStop(.42, mixCol(P.sky[1], SPACE_COLOR, spaceF * 0.92));
  sky.addColorStop(.75, mixCol(P.sky[2], SPACE_COLOR, spaceF * 0.72));
  sky.addColorStop(1, mixCol(P.sky[3], SPACE_COLOR, spaceF * 0.45));
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  if (P.starA > 0.02 || spaceF > 0.05) {
    ctx.save();
    for (const s of stars) {
      ctx.globalAlpha = s.a * Math.max(P.starA, spaceF);
      ctx.fillStyle = '#ffffff';
      ctx.beginPath(); ctx.arc(s.x, s.y * 0.8, s.r, 0, 7); ctx.fill();
    }
    ctx.restore();
  }

  const glowI = Math.exp(-Math.abs(sunEl) / 9) * 0.7;
  if (glowI > 0.04) {
    const gx = padX + Math.cos(sunAz) * W * 0.42;
    const gy = padY - Math.max(0, Math.sin(sunAz)) * H * 0.45;
    const g = ctx.createRadialGradient(gx, gy, 0, gx, gy, Math.max(W, H) * 0.55);
    g.addColorStop(0, `rgba(255,208,140,${glowI})`);
    g.addColorStop(1, 'rgba(255,208,140,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, W, H);
  }

  const domeR = Math.min(W, H) * 0.42;
  if (sunEl > -1.2) {
    const sx = padX + Math.cos(sunAz) * domeR, sy = padY - Math.sin(sunAz) * domeR * 0.95;
    const warm = Math.max(0, Math.min(1, (8 - sunEl) / 10));
    const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, 34);
    g.addColorStop(0, 'rgba(255,220,150,.8)');
    g.addColorStop(1, 'rgba(255,220,150,0)');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(sx, sy, 34, 0, 7); ctx.fill();
    ctx.fillStyle = hexLerp('#ffd45e', '#ff9a55', warm);
    ctx.beginPath(); ctx.arc(sx, sy, 10, 0, 7); ctx.fill();
  }

  // --- the Moon at its true position, so it scales with zoom like the rocket ---
  const mRel = moonRel(jd);
  const ep = planetPos('Earth', jd);
  const mLocal = toLocalKm(ep.x + mRel.x, ep.y + mRel.y, F);
  if (mLocal.y > 0) {
    const mp = toPx(mLocal);
    const mRad = Math.max(4, RADIUS.Moon * sc);
    const inFrame = mp.x > -mRad && mp.x < W + mRad && mp.y > -mRad && mp.y < H + mRad;
    const dx = Math.max(14, Math.min(W - 14, mp.x));
    const dy = Math.max(14, Math.min(H - 14, mp.y));
    const rr = inFrame ? mRad : 7;
    const g = ctx.createRadialGradient(dx - rr * .35, dy - rr * .35, 0, dx, dy, rr);
    g.addColorStop(0, '#ffffff');
    g.addColorStop(1, '#c8c5da');
    ctx.fillStyle = g;
    ctx.beginPath(); ctx.arc(dx, dy, rr, 0, 7); ctx.fill();
    if (rr > 9) {
      ctx.fillStyle = 'rgba(150,145,180,.35)';
      ctx.beginPath(); ctx.arc(dx - rr * .28, dy - rr * .12, rr * .25, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(dx + rr * .3, dy + rr * .26, rr * .16, 0, 7); ctx.fill();
    }
    ctx.fillStyle = 'rgba(255,252,255,.8)';
    ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
    ctx.textAlign = dx > W * 0.72 ? 'right' : 'left';
    ctx.fillText('Mond · ' + fmtKm(Math.hypot(mLocal.x, mLocal.y)),
      dx + (dx > W * 0.72 ? -(rr + 6) : (rr + 6)), dy + 3);
    ctx.textAlign = 'left';
  }

  // --- the ground and everything standing on it ---
  const earthRpx = RADIUS.Earth * sc;
  const showPad = sc > 0.35;   // structures stop drawing once they are sub-pixel
  drawTerrain(ctx, padX, padY, sc, P, W, H, earthRpx);
  if (showPad) {
    drawPadStructures(ctx, padX, padY, sc, P);
    drawSkyline(ctx, padX, padY, sc, P, W, H, earthRpx);
  }
  drawFarLand(ctx, padX, padY, sc, P, W, H, earthRpx, fit);
  drawAltitudeCues(ctx, padX, padY, sc, W, H, fit);

  // --- the rocket ---
  const standH = 0.098;
  if ((!ship || !state) && showPad) {
    drawRocket(ctx, padX, padY - 0.02 * sc, standH * sc, Math.PI / 2, 0, P.sil);
  } else if (ship && state) {
    if (ship.crash && jd >= ship.crash.jd) {
      const q = toPx(disp);
      drawCrashMark(ctx, q.x, q.y, 14);
    } else {
      if (trail.length > 1) {
        ctx.beginPath();
        let first = true;
        for (const g of trail) {
          const q = toPx(g);
          if (first) { ctx.moveTo(q.x, q.y); first = false; } else ctx.lineTo(q.x, q.y);
        }
        ctx.strokeStyle = 'rgba(255,250,242,.7)';
        ctx.lineWidth = 1.8;
        ctx.stroke();
      }
      const q = toPx(disp);
      if (q.x < -24 || q.x > W + 24 || q.y < -24 || q.y > H + 24) {
        drawRocketMarker(ctx, q.x, q.y, W, H, fmtKm(Math.hypot(disp.x, disp.y)));
      } else {
        drawRocket(ctx, q.x, q.y, Math.max(11, Math.min(260, standH * sc)), disp.ang, flameK, P.sil);
      }
    }
  }

  const lh = padSolarHours(jd);
  const lt = String(Math.floor(lh)).padStart(2, '0') + ':' + String(Math.floor(lh % 1 * 60)).padStart(2, '0');
  ctx.fillStyle = 'rgba(255,252,255,.6)';
  ctx.font = '10px ui-monospace, Menlo, Consolas, monospace';
  ctx.fillText('CAPE CANAVERAL, FLORIDA · wahre Ortszeit ' + lt, 14, H - 12);
}

/** True curvature of the Earth (sagitta dx²/2R), stable at any zoom. */
function groundY(x, padX, padY, earthRpx, H) {
  const dx = x - padX;
  return padY + Math.min(H * 2, dx * dx / (2 * earthRpx));
}

/** A textured Florida coastal landscape in the current light. */
function drawTerrain(ctx, padX, padY, sc, P, W, H, earthRpx) {
  const gy = (x) => groundY(x, padX, padY, earthRpx, H);
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(-4, H + 6);
  for (let i = 0; i <= 80; i++) { const x = -4 + (W + 8) * i / 80; ctx.lineTo(x, gy(x)); }
  ctx.lineTo(W + 4, H + 6);
  ctx.closePath();
  const g = ctx.createLinearGradient(0, padY, 0, H);
  g.addColorStop(0, P.ground);
  g.addColorStop(1, shade(P.ground, 0.55));
  ctx.fillStyle = g;
  ctx.fill();
  ctx.clip();

  const X = (km) => padX + km * sc;
  // Banana River lagoon to the west, Atlantic surf to the east
  ctx.globalAlpha = .5;
  ctx.fillStyle = '#7fb9d6';
  ctx.fillRect(X(-8.4), padY - 0.006 * sc, 2.6 * sc, 0.006 * sc + 2);
  ctx.fillRect(X(5.4), padY - 0.005 * sc, 9 * sc, 0.005 * sc + 2);
  // the crawlerway from the VAB out to the pad
  ctx.globalAlpha = .28;
  ctx.fillStyle = shade(P.ground, 1.5);
  ctx.beginPath();
  ctx.moveTo(X(-4.4), padY); ctx.lineTo(X(-0.14), padY);
  ctx.lineTo(X(-0.1), padY + 0.012 * sc); ctx.lineTo(X(-4.4), padY + 0.02 * sc);
  ctx.closePath(); ctx.fill();

  ctx.globalAlpha = .5;
  ctx.strokeStyle = shade(P.ground, 1.6);
  ctx.lineWidth = Math.max(1, 0.0016 * sc);
  ctx.beginPath();
  for (let i = 0; i <= 80; i++) {
    const x = -4 + (W + 8) * i / 80;
    if (i) ctx.lineTo(x, gy(x)); else ctx.moveTo(x, gy(x));
  }
  ctx.stroke();

  if (sc > 60) {
    ctx.globalAlpha = .4;
    ctx.fillStyle = shade(P.ground, 0.7);
    for (let k = -9; k <= 9; k += 0.11) {
      const x = X(k);
      if (x < -10 || x > W + 10) continue;
      const t = 0.004 + 0.0035 * Math.abs(Math.sin(k * 9.1));
      ctx.fillRect(x, gy(x) - t * sc, Math.max(1, 0.0012 * sc), t * sc);
    }
  }
  ctx.restore();
}

/** Pad structures at real-ish sizes — everything grows and shrinks together. */
function drawPadStructures(ctx, padX, padY, ss, P) {
  ctx.fillStyle = P.sil;
  ctx.fillRect(padX - 0.085 * ss, padY - 0.012 * ss, 0.17 * ss, 0.012 * ss);   // concrete slab
  ctx.fillRect(padX - 0.055 * ss, padY - 0.026 * ss, 0.11 * ss, 0.014 * ss);   // flame mound
  ctx.fillRect(padX - 0.012 * ss, padY - 0.02 * ss, 0.024 * ss, 0.009 * ss);   // launch mount
  const gx0 = padX + 0.03 * ss;
  ctx.fillRect(gx0, padY - 0.088 * ss, 0.011 * ss, 0.088 * ss);                // gantry tower
  for (let i = 1; i <= 4; i++) {
    ctx.fillRect(gx0 - 0.016 * ss, padY - 0.088 * ss * i / 4.6, 0.016 * ss, Math.max(1, 0.0028 * ss));
  }
  ctx.fillRect(gx0 + 0.002 * ss, padY - 0.108 * ss, Math.max(1, 0.0022 * ss), 0.02 * ss); // lightning mast
  ctx.fillRect(padX - 0.16 * ss, padY - 0.02 * ss, 0.05 * ss, 0.02 * ss);      // low building
  if (ss > 85) {
    drawPalm(ctx, padX - 0.21 * ss, padY, 0.028 * ss, P.sil);
    drawPalm(ctx, padX + 0.15 * ss, padY, 0.022 * ss, P.sil);
  }
}

/**
 * Distant Florida: barrier islands, the mainland coast and the low inland ridges.
 * The Lake Wales Ridge tops out near 90 m — there are no mountains here.
 */
function drawFarLand(ctx, padX, padY, sc, P, W, H, earthRpx, fit) {
  const a = vis(fit, 3, 10, 400, 2200);
  if (a <= 0.02) return;
  const gy = (x) => groundY(x, padX, padY, earthRpx, H);
  ctx.save();
  const layers = [[70, 0.09, 0.18], [180, 0.05, 0.30], [420, 0.03, 0.42]]; // [km out, km high, alpha]
  for (const [dist, hgt, al] of layers) {
    ctx.globalAlpha = al * a;
    ctx.fillStyle = P.sil;
    ctx.beginPath();
    ctx.moveTo(-8, H + 8);
    for (let k = -dist * 1.4; k <= dist * 1.4; k += dist / 26) {
      const x = padX + k * sc;
      const rel = Math.abs(k) / dist;
      const hh = hgt * (0.55 + 0.45 * Math.sin(k / dist * 5.1) + 0.25 * Math.sin(k / dist * 11.3))
        * Math.max(0, 1 - rel * 0.35);
      ctx.lineTo(x, gy(x) - Math.max(0, hh) * sc);
    }
    ctx.lineTo(W + 8, H + 8);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
}

/**
 * The Cape skyline in depth layers, everything at its true distance from LC-39B
 * and drawn at true scale, so zooming out reads as real distance.
 */
function drawSkyline(ctx, padX, padY, ss, P, W, H, earthRpx) {
  if (ss > 900) return;
  const X = (km) => padX + km * ss;
  const gy = (x) => groundY(x, padX, padY, earthRpx, H);
  const fade = Math.max(0, Math.min(1, (900 - ss) / 260));   // eases in instead of popping
  ctx.save();

  // far layer: dune ridge and distant tree line, hazed
  ctx.globalAlpha = .22 * fade;
  ctx.fillStyle = P.sil;
  ctx.beginPath();
  ctx.moveTo(-6, gy(-6));
  for (let k = -14; k <= 14; k += 0.5) {
    const x = X(k);
    ctx.lineTo(x, gy(x) - (0.020 + 0.011 * Math.sin(k * 1.7) + 0.007 * Math.sin(k * 4.3)) * ss);
  }
  ctx.lineTo(W + 6, H + 6); ctx.lineTo(-6, H + 6); ctx.closePath(); ctx.fill();

  // mid layer: tree line
  ctx.globalAlpha = .42 * fade;
  ctx.beginPath();
  ctx.moveTo(-6, H + 6);
  for (let k = -14; k <= 14; k += 0.22) {
    const x = X(k);
    ctx.lineTo(x, gy(x) - (0.013 + 0.008 * Math.sin(k * 3.1) + 0.005 * Math.sin(k * 8.9)) * ss);
  }
  ctx.lineTo(W + 6, H + 6); ctx.closePath(); ctx.fill();

  // structures
  ctx.globalAlpha = .85 * fade;
  ctx.fillStyle = P.sil;
  // Vehicle Assembly Building: 160 m tall, 218 m wide, 4.6 km west
  const vx = X(-4.6), vw = 0.218 * ss, vh = 0.160 * ss, vy = gy(vx);
  ctx.fillRect(vx, vy - vh, vw, vh);
  ctx.globalAlpha = .55 * fade;
  ctx.fillRect(vx + vw * .06, vy - vh * .92, vw * .30, vh * .40);   // flag panel
  ctx.fillRect(vx + vw * .44, vy - vh * .52, vw * .50, vh * .52);   // low bay
  ctx.fillRect(vx - vw * .55, vy - vh * .22, vw * .5, vh * .22);    // press site block
  ctx.globalAlpha = .85 * fade;

  // Launch Complex 39A, 4.1 km east, with its lightning masts
  const ax = X(4.1), ay = gy(ax);
  ctx.fillRect(ax, ay - 0.106 * ss, 0.013 * ss, 0.106 * ss);
  ctx.fillRect(ax - 0.022 * ss, ay - 0.030 * ss, 0.055 * ss, 0.030 * ss);
  for (const d of [-0.05, 0.05]) ctx.fillRect(ax + d * ss, ay - 0.13 * ss, Math.max(1, 0.002 * ss), 0.13 * ss);

  // water tower, hangars, antenna farm
  const wx = X(1.9), wy = gy(wx);
  ctx.fillRect(wx - 0.0015 * ss, wy - 0.050 * ss, Math.max(1, 0.003 * ss), 0.050 * ss);
  ctx.beginPath(); ctx.ellipse(wx, wy - 0.055 * ss, 0.014 * ss, 0.010 * ss, 0, 0, 7); ctx.fill();
  ctx.fillRect(X(-1.6), gy(X(-1.6)) - 0.024 * ss, 0.11 * ss, 0.024 * ss);
  ctx.fillRect(X(2.7), gy(X(2.7)) - 0.016 * ss, 0.08 * ss, 0.016 * ss);
  ctx.fillRect(X(-2.9), gy(X(-2.9)) - 0.019 * ss, 0.06 * ss, 0.019 * ss);
  ctx.globalAlpha = .5 * fade;
  for (const k of [-2.3, 3.3, 6.0]) {
    ctx.fillRect(X(k), gy(X(k)) - 0.072 * ss, Math.max(1, 0.0016 * ss), 0.072 * ss);
  }
  ctx.restore();
}

/**
 * Real altitude references, so pulling the camera back reads as height rather
 * than just "smaller". Florida is flat, so these are the honest scale cues here.
 */
function drawAltitudeCues(ctx, padX, padY, sc, W, H, fit) {
  const Y = (km) => padY - km * sc;

  const cloudRow = (altKm, alpha, rx, ry, step, seed) => {
    if (alpha <= 0.01) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = '#ffffff';
    for (let k = -60; k <= 60; k += step) {
      const x = padX + k * sc;
      const y = Y(altKm + Math.sin(k * 1.7 + seed) * altKm * 0.06);
      if (x < -60 || x > W + 60 || y < -40 || y > H + 40) continue;
      ctx.beginPath(); ctx.ellipse(x, y, rx * sc, ry * sc, 0, 0, 7); ctx.fill();
    }
    ctx.restore();
  };
  cloudRow(1.8, .5 * vis(fit, .6, 2, 40, 160), 0.9, 0.16, 3.1, 0);
  cloudRow(9.5, .32 * vis(fit, 3, 12, 140, 600), 3.2, 0.22, 11, 2.2);

  const line = (altKm, alpha, label) => {
    if (alpha <= 0.02) return;
    const y = Y(altKm);
    if (y < -20 || y > H) return;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.strokeStyle = 'rgba(190,215,255,.85)';
    ctx.lineWidth = 1;
    ctx.setLineDash([6, 7]);
    ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(W, y); ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(210,228,255,.9)';
    ctx.font = '9px ui-monospace, Menlo, Consolas, monospace';
    ctx.fillText(label, 14, y - 5);
    ctx.restore();
  };
  line(100, .85 * vis(fit, 20, 60, 700, 2600), 'KÁRMÁN-LINIE · 100 km · Rand des Weltraums');
  line(400, .7 * vis(fit, 90, 240, 1600, 2600), 'HÖHE DER RAUMSTATION · 400 km');
}
