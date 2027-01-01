// LexAscend — utils/dom.js


export const $ = (id) => document.getElementById(id);

export const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));

export const on = (el, ev, fn) => { const n = typeof el === 'string' ? $(el) : el; if (n) n.addEventListener(ev, fn); };

export const setText = (id, t) => { const n = $(id); if (n && n.textContent !== String(t??'')) n.textContent = t; };

export const setHTML = (id, h) => { const n = $(id); if (n) n.innerHTML = h; };

export const setVal = (id, v) => { const n = $(id); if (n && n.value !== String(v??'')) n.value = v; };

export const escHtml = (s) => String(s ?? '').replace(/[&<>"']/g, (m) => ({ '&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;' }[m]));
