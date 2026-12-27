// LexAscend — components/profile.js
import { FIRM_GROUPS } from "../data/firms.js";
import { $, escHtml } from "../utils/dom.js";

export function populateFirms() {
  const sel = $('prof-firm'); if (!sel) return;
  sel.innerHTML = Object.entries(FIRM_GROUPS).map(([grp, list]) => `<optgroup label="${escHtml(grp)}">${list.map(f=>`<option value="${escHtml(f)}">${escHtml(f)}</option>`).join('')}</optgroup>`).join('') + '<option value="__CUSTOM__">Autre cabinet (personnaliser…)</option>';
}
