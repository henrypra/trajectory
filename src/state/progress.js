/**
 * Progress and settings, persisted to localStorage.
 *
 * Storage is best-effort: private-mode browsers throw on write, and a corrupt
 * blob should never stop the game from starting, so every access is guarded.
 */

const KEY = 'trajectory.v2';

const DEFAULTS = {
  completed: {},          // missionId -> { at, stats }
  attempts: {},           // missionId -> count
  solvedPractice: {},     // practiceId -> true
  lastMission: 'leo',
  mode: 'learn',          // 'learn' | 'play'
  seenIntro: false,
};

function read() {
  try {
    const raw = localStorage.getItem(KEY);
    if (!raw) return { ...DEFAULTS };
    // An earlier build stored a `theme` key; extra keys are simply ignored.
    return { ...DEFAULTS, ...JSON.parse(raw) };
  } catch {
    return { ...DEFAULTS };
  }
}

let data = read();

function persist() {
  try {
    localStorage.setItem(KEY, JSON.stringify(data));
  } catch {
    /* storage unavailable — the session still works, it just won't be remembered */
  }
}

export function getProgress() {
  return data;
}

export function updateProgress(patch) {
  data = { ...data, ...patch };
  persist();
  return data;
}

export function markAttempt(missionId) {
  data.attempts = { ...data.attempts, [missionId]: (data.attempts[missionId] || 0) + 1 };
  data.lastMission = missionId;
  persist();
}

export function markCompleted(missionId, stats) {
  if (!data.completed[missionId]) {
    data.completed = { ...data.completed, [missionId]: { at: Date.now(), stats } };
    persist();
  }
}

export function markPracticeSolved(practiceId) {
  if (!practiceId || data.solvedPractice[practiceId]) return;
  data.solvedPractice = { ...data.solvedPractice, [practiceId]: true };
  persist();
}

export function isCompleted(missionId) {
  return Boolean(data.completed[missionId]);
}

export function completedCount(missionIds) {
  return missionIds.filter(isCompleted).length;
}

export function resetProgress() {
  data = { ...DEFAULTS, mode: data.mode };
  persist();
  return data;
}
