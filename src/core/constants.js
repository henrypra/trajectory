/**
 * Physical constants, ephemeris elements and body properties.
 * Units: distances in AU, times in days, masses relative to the Sun — the
 * native units of the integrator. km/s values are derived via KMS.
 */

export const AU_KM = 149597870.7;
export const KMS = AU_KM / 86400;               // divide AU/day by this to get km/s
export const GG = 2.9591220828559115e-4;        // G·M☉ in AU³/day²
export const J2000 = 2451545.0;
export const DEG = Math.PI / 180;

/**
 * JPL approximate Keplerian elements (Standish), valid 1800–2050.
 * [a, e, I, L, varpi, Omega, da, de, dI, dL, dvarpi, dOmega] — rates per Julian century.
 */
export const ELEM = {
  Mercury: [0.38709927, 0.20563593, 7.00497902, 252.25032350, 77.45779628, 48.33076593,
            0.00000037, 0.00001906, -0.00594749, 149472.67411175, 0.16047689, -0.12534081],
  Venus:   [0.72333566, 0.00677672, 3.39467605, 181.97909950, 131.60246718, 76.67984255,
            0.00000390, -0.00004107, -0.00078890, 58517.81538729, 0.00268329, -0.27769418],
  Earth:   [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0.0,
            0.00000562, -0.00004392, -0.01294668, 35999.37244981, 0.32327364, 0.0],
  Mars:    [1.52371034, 0.09339410, 1.84969142, -4.55343205, -23.94362959, 49.55953891,
            0.00001847, 0.00007882, -0.00813131, 19140.30268499, 0.44441088, -0.29257343],
  Jupiter: [5.20288700, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909,
            -0.00011607, -0.00013253, -0.00183714, 3034.74612775, 0.21252668, 0.20469106],
  Saturn:  [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448,
            -0.00125060, -0.00050991, 0.00193609, 1222.49362201, -0.41897216, -0.28867794],
  Uranus:  [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.95427630, 74.01692503,
            -0.00196176, -0.00004397, -0.00242939, 428.48202785, 0.40805281, 0.04240589],
  Neptune: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574,
            0.00026291, 0.00005105, 0.00035372, 218.45945325, -0.32241464, -0.00508664],
};

/** Masses relative to the Sun. */
export const MASS = {
  Sun: 1, Mercury: 1.6601e-7, Venus: 2.4478e-6, Earth: 3.0035e-6, Mars: 3.2272e-7,
  Jupiter: 9.5479e-4, Saturn: 2.8586e-4, Uranus: 4.3662e-5, Neptune: 5.1514e-5, Moon: 3.6944e-8,
};

/** Mean radii in km. */
export const RADIUS = {
  Sun: 696000, Mercury: 2440, Venus: 6052, Earth: 6371, Mars: 3390,
  Jupiter: 69911, Saturn: 58232, Uranus: 25362, Neptune: 24622, Moon: 1737,
};

/** Extra km above the surface that still counts as contact (atmosphere, corona). */
export const CRASH_MARGIN = { Sun: 300000, Earth: 90, Moon: 15 };
export const DEFAULT_CRASH_MARGIN = 30;

export const PLANET_NAMES = ['Mercury', 'Venus', 'Earth', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune'];

/** Radius of the Moon's sphere of influence, in km. */
export const MOON_SOI_KM = 66100;

// ---------------------------------------------------------------------------
// Launch configuration
// ---------------------------------------------------------------------------

/** Parking-orbit altitude every mission departs from, in km. */
export const PARK_ALT_KM = 300;
export const R_EARTH_KM = RADIUS.Earth;
export const R0_KM = R_EARTH_KM + PARK_ALT_KM;

/** Cosmetic ascent animation on the ground view, in days. */
export const ASCENT_DAYS = 0.0015;
/** Smoothing window right after the cosmetic ascent hands over to real physics. */
export const ASCENT_BLEND_DAYS = 0.004;
/** Downrange / altitude the cosmetic ascent covers, in km. */
export const ASCENT_DOWNRANGE_KM = 120;
export const ASCENT_ALTITUDE_KM = 200;

// ---------------------------------------------------------------------------
// Textbook gravitational parameters (km³/s²) — used by the maths modules, which
// work in km and seconds so their output matches the printed formulas directly.
// ---------------------------------------------------------------------------

export const MU_EARTH = 398600.4418;
export const MU_SUN = 1.32712440018e11;
export const MU_MOON = 4902.800;

export const V_ESCAPE = Math.sqrt(2 * MU_EARTH / R0_KM);   // 10.932 km/s at 300 km
export const V_CIRCULAR = Math.sqrt(MU_EARTH / R0_KM);     //  7.730 km/s at 300 km

// ---------------------------------------------------------------------------
// Presentation
// ---------------------------------------------------------------------------

export const PLANET_COLOR = {
  Mercury: '#9c9890', Venus: '#e6ddc6', Earth: '#3d7ad1', Mars: '#c1603d',
  Jupiter: '#c99e6a', Saturn: '#ddcf9f', Uranus: '#a9dde0', Neptune: '#4f6fd6',
};

export const PLANET_LABEL = {
  Mercury: 'Merkur', Venus: 'Venus', Earth: 'Erde', Mars: 'Mars',
  Jupiter: 'Jupiter', Saturn: 'Saturn', Uranus: 'Uranus', Neptune: 'Neptun', Moon: 'Mond', Sun: 'Sonne',
};

/** Minimum on-screen radius in px, so distant planets stay visible. */
export const PLANET_MIN_PX = {
  Mercury: 2.2, Venus: 3.0, Earth: 3.3, Mars: 2.7,
  Jupiter: 4.4, Saturn: 3.9, Uranus: 3.6, Neptune: 3.5,
};

/** Sidereal orbital periods in days, for drawing orbit rings. */
export const PLANET_PERIOD = {
  Mercury: 88, Venus: 225, Earth: 365.3, Mars: 687,
  Jupiter: 4333, Saturn: 10759, Uranus: 30687, Neptune: 60195,
};
