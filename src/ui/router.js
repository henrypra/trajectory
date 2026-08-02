/**
 * Hash router.
 *
 * Screens are sections in index.html; routing toggles which one is active and
 * tells the app to enter or leave it. Using the hash means the back button
 * works, and a lesson or mission can be linked to directly.
 */

export const ROUTES = {
  menu: { path: '/', screen: 'screen-menu' },
  missions: { path: '/missionen', screen: 'screen-missions' },
  academy: { path: '/akademie', screen: 'screen-academy' },
  flight: { path: '/flug', screen: 'screen-flight' },
  settings: { path: '/einstellungen', screen: 'screen-settings' },
  about: { path: '/ueber', screen: 'screen-about' },
};

const DEFAULT_ROUTE = 'menu';

function parse(hash) {
  const clean = (hash || '').replace(/^#/, '') || '/';
  const [, head = '', param = ''] = clean.split('/');
  const name = Object.keys(ROUTES).find((key) => ROUTES[key].path === '/' + head);
  return { name: name || DEFAULT_ROUTE, param: decodeURIComponent(param) };
}

export function hrefFor(name, param) {
  const { path } = ROUTES[name] || ROUTES[DEFAULT_ROUTE];
  return '#' + path + (param ? (path.endsWith('/') ? '' : '/') + encodeURIComponent(param) : '');
}

export function createRouter({ onEnter, onLeave }) {
  let current = null;
  const history = [];

  function apply() {
    const next = parse(location.hash);
    if (current && current.name === next.name && current.param === next.param) return;

    if (current) {
      document.getElementById(ROUTES[current.name].screen)?.classList.remove('is-active');
      onLeave?.(current);
      if (history[history.length - 1]?.name !== current.name) history.push(current);
      if (history.length > 20) history.shift();
    }

    const screen = document.getElementById(ROUTES[next.name].screen);
    if (screen) screen.classList.add('is-active');
    current = next;
    onEnter?.(next);
  }

  return {
    start() {
      addEventListener('hashchange', apply);
      apply();
    },
    navigate(name, param) {
      const href = hrefFor(name, param);
      if (location.hash === href) apply();
      else location.hash = href;
    },
    /** Go back to the previous screen, or the menu if there isn't one. */
    back() {
      const prev = history.pop();
      this.navigate(prev ? prev.name : 'menu', prev ? prev.param : '');
    },
    get current() {
      return current;
    },
  };
}
