/* Minimalny czytnik ZIP (3MF to ZIP) — bez zależności.
 * Obsługuje metodę 0 (stored) i 8 (deflate, przez DecompressionStream) oraz ZIP64. */
"use strict";
const Zip = (() => {
  const td = new TextDecoder();
  const big = (dv, o) => Number(dv.getBigUint64(o, true));

  async function open(buf) {
    const dv = new DataView(buf);
    const u8 = new Uint8Array(buf);
    let eocd = -1;
    const stop = Math.max(0, buf.byteLength - 22 - 65535);
    for (let i = buf.byteLength - 22; i >= stop; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("To nie jest plik ZIP/3MF");

    let count = dv.getUint16(eocd + 10, true);
    let cdOff = dv.getUint32(eocd + 16, true);
    if (cdOff === 0xffffffff || count === 0xffff) {
      const loc = eocd - 20;
      if (loc >= 0 && dv.getUint32(loc, true) === 0x07064b50) {
        const e64 = big(dv, loc + 8);
        count = big(dv, e64 + 32);
        cdOff = big(dv, e64 + 48);
      }
    }

    const entries = new Map(); // lower-case name -> entry
    let p = cdOff;
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("Uszkodzony katalog ZIP");
      const method = dv.getUint16(p + 10, true);
      let csize = dv.getUint32(p + 20, true);
      let usize = dv.getUint32(p + 24, true);
      const nlen = dv.getUint16(p + 28, true);
      const xlen = dv.getUint16(p + 30, true);
      const clen = dv.getUint16(p + 32, true);
      let lho = dv.getUint32(p + 42, true);
      const name = td.decode(u8.subarray(p + 46, p + 46 + nlen));
      let x = p + 46 + nlen;
      const xend = x + xlen;
      while (x + 4 <= xend) {
        const id = dv.getUint16(x, true), sz = dv.getUint16(x + 2, true);
        if (id === 0x0001) {
          let q = x + 4;
          if (usize === 0xffffffff) { usize = big(dv, q); q += 8; }
          if (csize === 0xffffffff) { csize = big(dv, q); q += 8; }
          if (lho === 0xffffffff) { lho = big(dv, q); q += 8; }
        }
        x += 4 + sz;
      }
      entries.set(name.toLowerCase(), { name, method, csize, usize, lho });
      p = xend + clen;
    }

    async function read(name) {
      const e = entries.get(name.toLowerCase());
      if (!e) return null;
      const lnl = dv.getUint16(e.lho + 26, true);
      const lxl = dv.getUint16(e.lho + 28, true);
      const start = e.lho + 30 + lnl + lxl;
      const data = u8.subarray(start, start + e.csize);
      if (e.method === 0) return data;
      if (e.method === 8) {
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        return new Uint8Array(await new Response(stream).arrayBuffer());
      }
      throw new Error(`Nieobsługiwana kompresja ZIP (${e.method}) w ${e.name}`);
    }

    return {
      names: () => [...entries.values()].map((e) => e.name),
      has: (n) => entries.has(n.toLowerCase()),
      read,
      async text(n) { const d = await read(n); return d ? td.decode(d) : null; },
    };
  }

  return { open };
})();
