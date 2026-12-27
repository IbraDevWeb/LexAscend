// LexAscend — utils/print.js


export function printSection(mode) { document.body.setAttribute('data-print-mode', mode); setTimeout(() => window.print(), 60); }

window.addEventListener('afterprint', () => document.body.removeAttribute('data-print-mode'));
