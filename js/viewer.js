/* Small isometric mesh viewer on <canvas> with pixel-exact picking.
 * Painter's algorithm + flat shading for the picture, an off-screen ID buffer for hit testing,
 * and per-pixel tinting (from the ID buffer) for selection/hover so highlights don't need a re-render. */
"use strict";
const Viewer = (() => {
  const ELEV = (32 * Math.PI) / 180;

  function hexToRgb(h) {
    const m = /^#?([0-9a-f]{6})/i.exec(h || "");
    if (!m) return [154, 163, 178];
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }

  class PlateView {
    /** @param drawables [{tris: Float32Array (9/tri), color, subtype, ...}] */
    constructor(canvas, drawables, { onHover, onClick } = {}) {
      this.c = canvas;
      this.d = drawables;
      this.yaw = (-35 * Math.PI) / 180;
      this.state = new Uint8Array(drawables.length); // bit 1 = A, bit 2 = B
      this.hover = -1;
      this.onHover = onHover;
      this.onClick = onClick;
      canvas.addEventListener("mousemove", (e) => this._move(e));
      canvas.addEventListener("mouseleave", () => this._setHover(-1, null));
      canvas.addEventListener("click", (e) => { const i = this._pick(e); if (i >= 0) this.onClick?.(this.d[i], i); });
      this.layout();
    }

    rotate(deg) { this.yaw += (deg * Math.PI) / 180; this.layout(); }

    setState(fn) {
      let changed = false;
      this.d.forEach((dr, i) => { const s = fn(dr) | 0; if (s !== this.state[i]) { this.state[i] = s; changed = true; } });
      if (changed) this.paint();
    }

    layout() {
      const c = this.c;
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      const W = Math.round(c.clientWidth * dpr) || 560, H = Math.round(c.clientHeight * dpr) || 420;
      c.width = W; c.height = H;
      this.dpr = dpr;

      const ca = Math.cos(this.yaw), sa = Math.sin(this.yaw), se = Math.sin(ELEV), ce = Math.cos(ELEV);
      // Count triangles
      let n = 0;
      for (const dr of this.d) n += dr.tris.length / 9;
      const sx = new Float32Array(n * 3), sy = new Float32Array(n * 3);
      const depth = new Float32Array(n), shade = new Float32Array(n), owner = new Uint32Array(n);
      const front = new Uint8Array(n);
      const L = [-0.35, -0.55, 0.76];
      let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity, zMin = Infinity;
      let bx0 = Infinity, bx1 = -Infinity, by0 = Infinity, by1 = -Infinity;
      let t = 0;
      const P = new Float32Array(9);
      this.d.forEach((dr, di) => {
        const T = dr.tris;
        for (let k = 0; k < T.length; k += 9, t++) {
          for (let v = 0; v < 3; v++) {
            const x = T[k + v * 3], y = T[k + v * 3 + 1], z = T[k + v * 3 + 2];
            if (z < zMin) zMin = z;
            if (x < bx0) bx0 = x; if (x > bx1) bx1 = x; if (y < by0) by0 = y; if (y > by1) by1 = y;
            const X = x * ca - y * sa, Y = x * sa + y * ca;
            P[v * 3] = X; P[v * 3 + 1] = Y; P[v * 3 + 2] = z;
            const px = X, py = -(Y * se + z * ce);
            sx[t * 3 + v] = px; sy[t * 3 + v] = py;
            if (px < minX) minX = px; if (px > maxX) maxX = px; if (py < minY) minY = py; if (py > maxY) maxY = py;
          }
          const ux = P[3] - P[0], uy = P[4] - P[1], uz = P[5] - P[2];
          const vx = P[6] - P[0], vy = P[7] - P[1], vz = P[8] - P[2];
          let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
          const len = Math.hypot(nx, ny, nz) || 1;
          nx /= len; ny /= len; nz /= len;
          // camera looks along (0, ce, -se); front-facing when normal points back at it
          front[t] = ny * ce - nz * se < 0 ? 1 : 0;
          shade[t] = 0.5 + 0.5 * Math.max(0, nx * L[0] + ny * L[1] + nz * L[2]);
          depth[t] = ((P[1] + P[4] + P[7]) / 3) * ce - ((P[2] + P[5] + P[8]) / 3) * se;
          owner[t] = di;
        }
      });
      this.n = n;
      if (!n) { this.paintEmpty(); return; }

      // Ground: footprint rectangle (+12%) at the lowest Z
      const padX = (bx1 - bx0) * 0.12 + 5, padY = (by1 - by0) * 0.12 + 5;
      const ground = [[bx0 - padX, by0 - padY], [bx1 + padX, by0 - padY], [bx1 + padX, by1 + padY], [bx0 - padX, by1 + padY]]
        .map(([x, y]) => { const X = x * ca - y * sa, Y = x * sa + y * ca; return [X, -(Y * se + zMin * ce)]; });
      for (const [gx, gy] of ground) { minX = Math.min(minX, gx); maxX = Math.max(maxX, gx); minY = Math.min(minY, gy); maxY = Math.max(maxY, gy); }

      const pad = 10 * dpr;
      const s = Math.min((W - 2 * pad) / (maxX - minX || 1), (H - 2 * pad) / (maxY - minY || 1));
      const ox = (W - (maxX - minX) * s) / 2 - minX * s, oy = (H - (maxY - minY) * s) / 2 - minY * s;
      for (let i = 0; i < sx.length; i++) { sx[i] = sx[i] * s + ox; sy[i] = sy[i] * s + oy; }

      // Painter's order: normal parts far→near, then modifiers far→near (drawn translucent on top)
      const isMod = this.d.map((dr) => dr.subtype && dr.subtype !== "normal_part");
      const order = [];
      for (let i = 0; i < n; i++) if (front[i]) order.push(i);
      order.sort((a, b) => (isMod[owner[a]] - isMod[owner[b]]) || depth[b] - depth[a]);

      const rgb = this.d.map((dr) => hexToRgb(dr.color));
      const tri = (ctx, i) => {
        const j = i * 3;
        ctx.beginPath();
        ctx.moveTo(sx[j], sy[j]); ctx.lineTo(sx[j + 1], sy[j + 1]); ctx.lineTo(sx[j + 2], sy[j + 2]);
        ctx.closePath();
      };

      // Picture
      const ctx = c.getContext("2d");
      ctx.clearRect(0, 0, W, H);
      ctx.beginPath();
      ground.forEach(([gx, gy], k) => (k ? ctx.lineTo(gx * s + ox, gy * s + oy) : ctx.moveTo(gx * s + ox, gy * s + oy)));
      ctx.closePath();
      ctx.fillStyle = "rgba(128,138,155,0.16)"; ctx.fill();
      ctx.strokeStyle = "rgba(128,138,155,0.45)"; ctx.lineWidth = dpr; ctx.stroke();
      ctx.lineWidth = 1 * dpr;
      ctx.lineJoin = "round";
      for (const i of order) {
        const o = owner[i];
        const [r, g, b] = rgb[o];
        const k = shade[i];
        const col = `rgb(${(r * k) | 0},${(g * k) | 0},${(b * k) | 0})`;
        ctx.globalAlpha = isMod[o] ? 0.4 : 1;
        ctx.fillStyle = col; ctx.strokeStyle = col;
        tri(ctx, i); ctx.fill(); if (!isMod[o]) ctx.stroke();
      }
      ctx.globalAlpha = 1;
      this.base = ctx.getImageData(0, 0, W, H);

      // ID buffer
      const idc = document.createElement("canvas");
      idc.width = W; idc.height = H;
      const ictx = idc.getContext("2d", { willReadFrequently: true });
      ictx.lineWidth = 1.6 * dpr;
      ictx.lineJoin = "round";
      for (const i of order) {
        const v = owner[i] + 1; // 4 bits per channel, centred in each 16-wide bucket → tolerant to rounding
        const col = `rgb(${((v & 15) << 4) | 8},${(((v >> 4) & 15) << 4) | 8},${(((v >> 8) & 15) << 4) | 8})`;
        ictx.fillStyle = col; ictx.strokeStyle = col;
        tri(ictx, i); ictx.fill(); ictx.stroke();
      }
      const id = ictx.getImageData(0, 0, W, H).data;
      this.ids = new Int32Array(W * H).fill(-1);
      for (let p = 0, q = 0; p < this.ids.length; p++, q += 4) {
        if (id[q + 3] < 160) continue; // antialiased outer edges
        const v = (id[q] >> 4) | ((id[q + 1] >> 4) << 4) | ((id[q + 2] >> 4) << 8);
        if (v > 0 && v <= this.d.length) this.ids[p] = v - 1;
      }
      this.paint();
    }

    paintEmpty() {
      const ctx = this.c.getContext("2d");
      ctx.clearRect(0, 0, this.c.width, this.c.height);
      this.base = null;
    }

    paint() {
      if (!this.base) return;
      const out = new ImageData(new Uint8ClampedArray(this.base.data), this.base.width, this.base.height);
      const px = out.data, ids = this.ids, st = this.state, hov = this.hover;
      const A = [47, 111, 219], B = [214, 84, 20], AB = [124, 58, 237];
      for (let p = 0, q = 0; p < ids.length; p++, q += 4) {
        const i = ids[p];
        if (i < 0) continue;
        const s = st[i];
        if (s) {
          const c = s === 3 ? AB : s === 1 ? A : B;
          px[q] = px[q] * 0.35 + c[0] * 0.65; px[q + 1] = px[q + 1] * 0.35 + c[1] * 0.65; px[q + 2] = px[q + 2] * 0.35 + c[2] * 0.65;
        }
        if (i === hov) { px[q] = px[q] + (255 - px[q]) * 0.35; px[q + 1] = px[q + 1] + (255 - px[q + 1]) * 0.35; px[q + 2] = px[q + 2] + (255 - px[q + 2]) * 0.35; }
      }
      this.c.getContext("2d").putImageData(out, 0, 0);
    }

    _pick(e) {
      if (!this.ids) return -1;
      const r = this.c.getBoundingClientRect();
      const x = Math.floor(((e.clientX - r.left) / r.width) * this.c.width);
      const y = Math.floor(((e.clientY - r.top) / r.height) * this.c.height);
      if (x < 0 || y < 0 || x >= this.c.width || y >= this.c.height) return -1;
      // look in a small neighbourhood so thin parts and edges are still clickable
      const W = this.c.width;
      for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1], [2, 2], [-2, -2], [2, -2], [-2, 2]]) {
        const xx = x + dx, yy = y + dy;
        if (xx >= 0 && yy >= 0 && xx < W && yy < this.c.height) { const i = this.ids[yy * W + xx]; if (i >= 0) return i; }
      }
      return -1;
    }

    _move(e) {
      const i = this._pick(e);
      const r = this.c.getBoundingClientRect();
      this._setHover(i, i >= 0 ? { x: e.clientX - r.left, y: e.clientY - r.top } : null);
    }

    _setHover(i, pos) {
      this.c.style.cursor = i >= 0 ? "pointer" : "default";
      if (i !== this.hover) { this.hover = i; this.paint(); }
      this.onHover?.(i >= 0 ? this.d[i] : null, pos);
    }
  }

  return { PlateView };
})();
