/** German number, distance and date formatting. */

import { jdToDate } from '../core/time.js';

const WEEKDAYS = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];

const pad = (n) => String(n).padStart(2, '0');

export function fmtKm(km) {
  if (!isFinite(km)) return '—';
  return Math.round(km).toLocaleString('de-DE') + ' km';
}

/** Millions of km, for interplanetary distances. */
export function fmtMioKm(km) {
  if (!isFinite(km)) return '—';
  return (km / 1e6).toFixed(2).replace('.', ',') + ' Mio km';
}

export function ddmmyy(jd) {
  const d = jdToDate(jd);
  return pad(d.getUTCDate()) + '-' + pad(d.getUTCMonth() + 1) + '-' + d.getUTCFullYear();
}

export function fmtDate(jd) {
  return WEEKDAYS[jdToDate(jd).getUTCDay()] + ' · ' + ddmmyy(jd);
}

export function fmtTime(jd) {
  const d = jdToDate(jd);
  return pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ':' + pad(d.getUTCSeconds()) + ' UTC';
}

export function fmtBoth(jd) {
  const d = jdToDate(jd);
  return ddmmyy(jd) + ' · ' + pad(d.getUTCHours()) + ':' + pad(d.getUTCMinutes()) + ' UTC';
}

/** Fixed-decimal number with a German decimal comma. */
export function nf(x, digits = 3) {
  if (!isFinite(x)) return '—';
  return x.toFixed(digits).replace('.', ',');
}

/** Grouped number with German separators. */
export function ng(x, digits = 0) {
  if (!isFinite(x)) return '—';
  const v = +x.toFixed(digits);
  return v.toLocaleString('de-DE', { minimumFractionDigits: digits, maximumFractionDigits: digits });
}

export function signed(x, digits = 3) {
  return (x >= 0 ? '+' : '−') + Math.abs(x).toFixed(digits).replace('.', ',');
}

/** Escape text destined for innerHTML. */
export function esc(s) {
  return String(s).replace(/[&<>"']/g, (c) => (
    { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]
  ));
}
