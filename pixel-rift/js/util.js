'use strict';
/* Shared helpers. Every file is a classic script sharing one global scope. */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v;
const lerp = (a, b, k) => a + (b - a) * k;
const TAU = Math.PI * 2;
const rnd = (a = 1, b) => b === undefined ? Math.random() * a : a + Math.random() * (b - a);
const rint = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a, r = Math.random) => a[Math.floor(r() * a.length)];
const sum = a => a.reduce((x, y) => x + y, 0);
const range = n => Array.from({ length: n }, (_, i) => i);
const easeOut = k => 1 - (1 - k) ** 3;
const easeIn = k => k ** 3;
const easeBack = k => 1 + 2.7 * (k - 1) ** 3 + 1.7 * (k - 1) ** 2;
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
function hash(s) { let h = 2166136261; s = String(s); for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function seeded(s) { let a = typeof s === 'number' ? s >>> 0 : hash(s); return () => { a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function shuffle(a, r = Math.random) { a = [...a]; for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function weighted(list, w, r = Math.random) { let t = r() * sum(list.map(w)); for (const x of list) { t -= w(x); if (t <= 0) return x; } return list[list.length - 1]; }
function fmt(n) {
  n = Math.round(n);
  if (n < 1e4) return n.toLocaleString('en-US');
  for (const [v, s] of [[1e12, 'T'], [1e9, 'B'], [1e6, 'M'], [1e3, 'K']]) if (n >= v) { const q = n / v; return (q < 100 ? q.toFixed(1) : Math.floor(q)) + s; }
}
const pct = v => (Math.round(v * 1000) / 10) + '%';
/* Local calendar day / ISO-ish week, used for daily and weekly resets. */
const dayNum = (d = new Date()) => Math.floor((d.getTime() - d.getTimezoneOffset() * 60000) / 864e5);
const weekNum = () => Math.floor((dayNum() + 3) / 7);
function clock(sec) { sec = Math.max(0, Math.floor(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec % 3600 / 60), s = sec % 60; return h ? `${h}h ${m}m` : `${m}:${String(s).padStart(2, '0')}`; }
function untilMidnight() { const n = new Date(), e = new Date(n); e.setHours(24, 0, 0, 0); return (e - n) / 1000; }
