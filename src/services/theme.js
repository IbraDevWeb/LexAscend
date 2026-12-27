// LexAscend — services/theme.js
import { SHOP_THEMES } from "../data/progression.js";
import { appState } from "../state/store.js";

export function applyTheme(t) {
  const ok = SHOP_THEMES.some(x => x.id === t) ? t : 'oxford';
  document.documentElement.setAttribute('data-theme', ok);
  appState.profile.theme = ok;
}
