'use strict';
/* Pixel engine: shapes are filled with 5-tone hue-shifted ramps, lit from the
   upper left, then wrapped in a tinted outline. All art in the game uses it. */
const hexRgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
function rgbHsl([r, g, b]) {
  r /= 255; g /= 255; b /= 255; const a = Math.max(r, g, b), i = Math.min(r, g, b), d = a - i, l = (a + i) / 2; let h = 0;
  if (d) h = a === r ? ((g - b) / d + 6) % 6 : a === g ? (b - r) / d + 2 : (r - g) / d + 4;
  return [h * 60, d ? d / (1 - Math.abs(2 * l - 1)) : 0, l];
}
function hslRgb(h, s, l) { const f = n => { const k = (n + h / 30) % 12; return Math.round(255 * (l - s * Math.min(l, 1 - l) * Math.max(-1, Math.min(k - 3, 9 - k, 1)))); }; return [f(0), f(8), f(4)]; }
const toHex = ([r, g, b]) => '#' + [r, g, b].map(v => clamp(Math.round(v), 0, 255).toString(16).padStart(2, '0')).join('');
const pack = ([r, g, b]) => (255 << 24 | b << 16 | g << 8 | r) >>> 0;
const hueTo = (h, t, d) => { const q = ((t - h + 540) % 360) - 180; return (h + clamp(q, -d, d) + 360) % 360; };
const rampCache = {};
function rampHex(hex) {
  const [h, s, l] = rgbHsl(hexRgb(hex));
  return [-2, -1, 0, 1, 2].map(k => k < 0
    ? toHex(hslRgb(hueTo(h, 262, -k * 10), clamp(s + .05 * -k), l * (1 + k * .22)))
    : toHex(hslRgb(hueTo(h, 50, k * 7), clamp(s), l + (1 - l) * k * .23)));
}
const ramp = hex => rampCache[hex] ||= rampHex(hex).map(c => pack(hexRgb(c)));
const mix = (a, b, k) => { const x = hexRgb(a), y = hexRgb(b); return toHex(x.map((v, i) => lerp(v, y[i], k))); };
const rgba = (hex, a) => { const c = hexRgb(hex); return `rgba(${c[0]},${c[1]},${c[2]},${a})`; };
function mkCanvas(w, h) { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; }

class Px {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); this.ox = 0; this.oy = 0; }
  set(x, y, hex) { x = Math.round(x + this.ox); y = Math.round(y + this.oy); if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = hex ? pack(hexRgb(hex)) : 0; return this; }
  fill(x0, y0, x1, y1, inside, col, o = {}) {
    const r = ramp(col), w = x1 - x0 + 1, h = y1 - y0 + 1, { ox, oy } = this;
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      const X = x + Math.round(ox), Y = y + Math.round(oy);
      if (X < 0 || Y < 0 || X >= this.w || Y >= this.h || !inside(x + .5, y + .5)) continue;
      let t;
      if (o.flat !== undefined) t = o.flat;
      else {
        const v = o.v ? o.v(x + .5, y + .5) : .62 - (y - y0) / h * 1 - (x - x0) / w * .45;
        t = 2 + Math.round(v * 1.45 + (o.b || 0));
        if (!inside(x + .5, y - .5)) t++; if (!inside(x + .5, y + 1.5)) t--;
      }
      this.d[Y * this.w + X] = r[clamp(t, 0, 4)];
    }
    return this;
  }
  rect(x, y, w, h, col, o) { return this.fill(x, y, x + w - 1, y + h - 1, (a, b) => a >= x && a < x + w && b >= y && b < y + h, col, o); }
  ell(cx, cy, rx, ry, col, o = {}) {
    return this.fill(cx - rx - 1, cy - ry - 1, cx + rx + 1, cy + ry + 1, (x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1 && (!o.clip || o.clip(x, y)), col,
      { v: (x, y) => -((x - cx) / rx * .5 + (y - cy) / ry * .85), ...o });
  }
  poly(p, col, o) {
    const xs = p.map(a => a[0]), ys = p.map(a => a[1]);
    return this.fill(Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys), (x, y) => {
      let c = false; for (let i = 0, j = p.length - 1; i < p.length; j = i++) { const [a, b] = p[i], [d, e] = p[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c;
    }, col, o);
  }
  cap(x0, y0, x1, y1, r, col, o = {}) {
    const r2 = o.r2 ?? r, m = Math.max(r, r2), dx = x1 - x0, dy = y1 - y0, L = dx * dx + dy * dy || 1;
    return this.fill(Math.min(x0, x1) - m, Math.min(y0, y1) - m, Math.max(x0, x1) + m, Math.max(y0, y1) + m, (x, y) => {
      const k = clamp(((x - x0) * dx + (y - y0) * dy) / L); return Math.hypot(x - x0 - dx * k, y - y0 - dy * k) <= lerp(r, r2, k);
    }, col, o);
  }
  path(pts, r, col, o) { for (let i = 1; i < pts.length; i++) this.cap(...pts[i - 1], ...pts[i], r, col, o); return this; }
  outline(k = .3) {
    const { w, h, d } = this, o = d.slice();
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x; if (d[i]) continue;
      const n = (x && d[i - 1]) || (x < w - 1 && d[i + 1]) || (y && d[i - w]) || (y < h - 1 && d[i + w]);
      if (n) o[i] = pack([(n & 255) * k + 8, (n >> 8 & 255) * k + 4, (n >> 16 & 255) * k + 18]);
    }
    this.d = o; return this;
  }
  canvas() { const c = mkCanvas(this.w, this.h); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(this.d.buffer), this.w, this.h), 0, 0); return c; }
}
const D2R = Math.PI / 180;
/* Local frame along an angle: (u along, v across) → world. Used by weapons. */
const frame = (x, y, deg) => { const c = Math.cos(deg * D2R), s = Math.sin(deg * D2R); return (u, v = 0) => [x + u * c - v * s, y + u * s + v * c]; };
