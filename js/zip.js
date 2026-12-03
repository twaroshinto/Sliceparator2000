/* Minimal ZIP reader/rewriter (3MF is a ZIP) — no dependencies.
 * Reads method 0 (stored), 8 (deflate via DecompressionStream) and ZIP64.
 * rewrite() produces a new archive: unchanged entries are copied byte-for-byte (still compressed),
 * replaced entries are deflated again, deleted entries are dropped.
 * Errors are thrown with i18n keys as messages. */
"use strict";
const Zip = (() => {
  const td = new TextDecoder();
  const te = new TextEncoder();
  const big = (dv, o) => Number(dv.getBigUint64(o, true));

  const CRC_TABLE = (() => {
    const t = new Uint32Array(256);
    for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c >>> 0; }
    return t;
  })();
  function crc32(u8) {
    let c = 0xffffffff;
    for (let i = 0; i < u8.length; i++) c = CRC_TABLE[(c ^ u8[i]) & 255] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  }
  async function deflate(u8) {
    const s = new Blob([u8]).stream().pipeThrough(new CompressionStream("deflate-raw"));
    return new Uint8Array(await new Response(s).arrayBuffer());
  }

  async function open(buf) {
    const dv = new DataView(buf);
    const u8 = new Uint8Array(buf);
    let eocd = -1;
    const stop = Math.max(0, buf.byteLength - 22 - 65535);
    for (let i = buf.byteLength - 22; i >= stop; i--) {
      if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; }
    }
    if (eocd < 0) throw new Error("errNotZip");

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

    const entries = new Map(); // lower-case name -> entry (insertion order = archive order)
    let p = cdOff;
    for (let n = 0; n < count; n++) {
      if (dv.getUint32(p, true) !== 0x02014b50) throw new Error("errBadZip");
      const method = dv.getUint16(p + 10, true);
      const time = dv.getUint16(p + 12, true), date = dv.getUint16(p + 14, true);
      const crc = dv.getUint32(p + 16, true);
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
      entries.set(name.toLowerCase(), { name, method, csize, usize, lho, crc, time, date });
      p = xend + clen;
    }

    function rawData(e) {
      const lnl = dv.getUint16(e.lho + 26, true);
      const lxl = dv.getUint16(e.lho + 28, true);
      const start = e.lho + 30 + lnl + lxl;
      return u8.subarray(start, start + e.csize);
    }

    async function read(name) {
      const e = entries.get(name.toLowerCase());
      if (!e) return null;
      const data = rawData(e);
      if (e.method === 0) return data;
      if (e.method === 8) {
        const stream = new Blob([data]).stream().pipeThrough(new DecompressionStream("deflate-raw"));
        return new Uint8Array(await new Response(stream).arrayBuffer());
      }
      throw new Error("errCompression");
    }

    /** @param changes Map(name -> string | Uint8Array | null). null deletes the entry. @returns Blob */
    async function rewrite(changes) {
      const ch = new Map([...changes].map(([k, v]) => [k.toLowerCase(), v]));
      const parts = [], central = [];
      let offset = 0;
      for (const [key, e] of entries) {
        if (ch.has(key) && ch.get(key) === null) continue;
        let data, crc, usize, method;
        if (ch.has(key)) {
          const v = ch.get(key);
          const raw = typeof v === "string" ? te.encode(v) : v;
          data = await deflate(raw); crc = crc32(raw); usize = raw.length; method = 8;
        } else {
          data = rawData(e); crc = e.crc; usize = e.usize; method = e.method;
        }
        if (data.length > 0xfffffffe || usize > 0xfffffffe || offset > 0xfffffffe) throw new Error("errTooBig");
        const name = te.encode(e.name);
        const lh = new DataView(new ArrayBuffer(30));
        lh.setUint32(0, 0x04034b50, true); lh.setUint16(4, 20, true); lh.setUint16(6, 0x0800, true);
        lh.setUint16(8, method, true); lh.setUint16(10, e.time, true); lh.setUint16(12, e.date, true);
        lh.setUint32(14, crc, true); lh.setUint32(18, data.length, true); lh.setUint32(22, usize, true);
        lh.setUint16(26, name.length, true); lh.setUint16(28, 0, true);
        parts.push(lh.buffer, name, data);
        const ch2 = new DataView(new ArrayBuffer(46));
        ch2.setUint32(0, 0x02014b50, true); ch2.setUint16(4, 20, true); ch2.setUint16(6, 20, true);
        ch2.setUint16(8, 0x0800, true); ch2.setUint16(10, method, true); ch2.setUint16(12, e.time, true);
        ch2.setUint16(14, e.date, true); ch2.setUint32(16, crc, true); ch2.setUint32(20, data.length, true);
        ch2.setUint32(24, usize, true); ch2.setUint16(28, name.length, true); ch2.setUint32(42, offset, true);
        central.push(ch2.buffer, name);
        offset += 30 + name.length + data.length;
      }
      const cdSize = central.reduce((s, b) => s + b.byteLength, 0);
      const n = central.length / 2;
      const end = new DataView(new ArrayBuffer(22));
      end.setUint32(0, 0x06054b50, true); end.setUint16(8, n, true); end.setUint16(10, n, true);
      end.setUint32(12, cdSize, true); end.setUint32(16, offset, true);
      return new Blob([...parts, ...central, end.buffer], { type: "model/3mf" });
    }

    return {
      names: () => [...entries.values()].map((e) => e.name),
      has: (n) => entries.has(n.toLowerCase()),
      read,
      rewrite,
      async text(n) { const d = await read(n); return d ? td.decode(d) : null; },
    };
  }

  return { open, crc32 };
})();
