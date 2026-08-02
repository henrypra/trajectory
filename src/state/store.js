/**
 * A minimal observable store for UI state.
 *
 * Deliberately small: only things that make screens re-render live here —
 * current screen, selected mission, mode, settings, progress. The simulation
 * itself is hot, mutable and frame-driven, and lives in sim/world.js instead.
 */

export function createStore(initial) {
  let state = { ...initial };
  const subscribers = new Set();

  function notify(changed) {
    for (const fn of subscribers) fn(state, changed);
  }

  return {
    get() {
      return state;
    },

    /** Shallow-merge a patch. Subscribers are notified only if something changed. */
    set(patch) {
      const changed = [];
      for (const key of Object.keys(patch)) {
        if (state[key] !== patch[key]) changed.push(key);
      }
      if (!changed.length) return state;
      state = { ...state, ...patch };
      notify(changed);
      return state;
    },

    /** Subscribe to every change. Returns an unsubscribe function. */
    subscribe(fn) {
      subscribers.add(fn);
      return () => subscribers.delete(fn);
    },

    /** Subscribe to changes of specific keys only. */
    on(keys, fn) {
      const watch = Array.isArray(keys) ? keys : [keys];
      return this.subscribe((s, changed) => {
        if (changed.some((k) => watch.includes(k))) fn(s, changed);
      });
    },
  };
}
