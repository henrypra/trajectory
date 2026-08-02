/** Julian Date conversions and the range our ephemeris model is valid over. */

const MS_PER_DAY = 86400000;
const JD_UNIX_EPOCH = 2440587.5;

export function dateMsToJD(ms) {
  return ms / MS_PER_DAY + JD_UNIX_EPOCH;
}

export function jdToDate(jd) {
  return new Date((jd - JD_UNIX_EPOCH) * MS_PER_DAY);
}

/** Month is 1-based here, unlike Date.UTC. */
export function jdFromUTC(year, month, day, hour = 0, minute = 0) {
  return dateMsToJD(Date.UTC(year, month - 1, day, hour, minute));
}

export function nowJd() {
  return dateMsToJD(Date.now());
}

/** The Standish elements are only accurate 1800–2050; we hard-stop just inside. */
export const EPHEMERIS_MIN_JD = jdFromUTC(1800, 1, 2);
export const EPHEMERIS_MAX_JD = jdFromUTC(2049, 12, 30);

export function clampJd(jd) {
  return Math.max(EPHEMERIS_MIN_JD, Math.min(EPHEMERIS_MAX_JD, jd));
}
