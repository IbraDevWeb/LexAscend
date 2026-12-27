// LexAscend — utils/format.js


export const todayKey = (offsetDays = 0) => {
  const d = new Date(); d.setDate(d.getDate() + offsetDays);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

export const isoWeekKey = (dt = new Date()) => {
  const t = new Date(Date.UTC(dt.getFullYear(), dt.getMonth(), dt.getDate()));
  t.setUTCDate(t.getUTCDate() + 4 - (t.getUTCDay() || 7));
  const y = new Date(Date.UTC(t.getUTCFullYear(), 0, 1));
  const w = Math.ceil((((t - y) / 86400000) + 1) / 7);
  return `${t.getUTCFullYear()}-W${String(w).padStart(2, '0')}`;
};

export const migrateWeekKey = (k) => String(k || '').replace(/^(\d{4})-W(\d)$/, '$1-W0$2');

export const safeParseJSON = (txt, fallback = null) => {
  try { return JSON.parse(String(txt || '').replace(/^```json\s*|\s*```$/gi, '').trim()); }
  catch { const m = String(txt || '').match(/\{[\s\S]*\}|\[[\s\S]*\]/); if (m) { try { return JSON.parse(m[0]); } catch {} } return fallback; }
};

export const fmtTime = (sec) => { const s = Math.max(0, Math.floor(sec || 0)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`; };
