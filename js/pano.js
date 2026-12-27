// Foto 360 sebenar. Dua sumber: foto dalam repo (pano/senarai.json, dilihat semua orang) dan foto pengguna (IndexedDB, peranti ini sahaja).
const db = () => new Promise((ok, no) => { const r = indexedDB.open('kelantan360', 1); r.onupgradeneeded = () => r.result.createObjectStore('pano'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); });
const tx = async (mode, f) => { const d = await db(); try { return await new Promise((ok, no) => { const x = d.transaction('pano', mode), o = f(x.objectStore('pano')); x.oncomplete = () => ok(o?.result); x.onerror = x.onabort = () => no(x.error); }); } finally { d.close(); } };
const key = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6);

export const hosted = {}, mine = {};
export const list = (id) => [...(hosted[id] || []), ...(mine[id] || []).filter((m) => !(hosted[id] || []).some((h) => h.k === m.k))];
export const find = (id, k) => list(id).find((x) => x.k === k);

export async function loadHosted() {
  const r = await fetch('pano/senarai.json'); if (!r.ok) return; const j = await r.json();
  for (const [id, a] of Object.entries(j)) if (Array.isArray(a)) hosted[id] = a.filter((x) => x && typeof x.f === 'string').map((x) => ({ k: String(x.k || x.f), url: 'pano/' + x.f.split('/').map(encodeURIComponent).join('/'), f: x.f, n: x.nama || '', h: Number.isFinite(x.arah) ? x.arah : null, by: String(x.oleh || '') }));
}
export async function loadMine(ids) {
  const K = await tx('readonly', (s) => s.getAllKeys()), V = await tx('readonly', (s) => s.getAll()), old = [];
  K.forEach((k, i) => { const v = V[i], id = String(k).split('|')[0]; if (!ids.includes(id)) return; // rekod lama ialah Blob dengan kunci id tempat
    const m = v instanceof Blob ? { k: key(), b: v, n: '', h: null } : { k: String(k).split('|')[1], b: v.b, n: v.n, h: v.h }; if (v instanceof Blob) old.push([k, id, m]); m.url = URL.createObjectURL(m.b); m.own = 1; (mine[id] ||= []).push(m); });
  if (old.length) await tx('readwrite', (s) => { for (const [k, id, m] of old) { s.put({ b: m.b, n: m.n, h: m.h }, `${id}|${m.k}`); s.delete(k); } });
}
export const save = (id, m) => tx('readwrite', (s) => s.put({ b: m.b, n: m.n, h: m.h }, `${id}|${m.k}`));
export const drop = (id, k) => { const a = mine[id], i = a.findIndex((m) => m.k === k); if (i < 0) return; URL.revokeObjectURL(a[i].url); a.splice(i, 1); return tx('readwrite', (s) => s.delete(`${id}|${k}`)); };

// Metadata GPano (Insta360, Theta, Google): arah kompas di tengah gambar dan bahagian yang dipotong
async function gpano(file) {
  const s = new TextDecoder('latin1').decode(await file.slice(0, 262144).arrayBuffer()), g = (n) => { const m = s.match(new RegExp(`GPano:${n}(?:="|>)\\s*([\\d.]+)`)); return m ? +m[1] : null; };
  return { h: g('PoseHeadingDegrees'), fw: g('FullPanoWidthPixels'), fh: g('FullPanoHeightPixels'), cw: g('CroppedAreaImageWidthPixels'), ch: g('CroppedAreaImageHeightPixels'), x: g('CroppedAreaLeftPixels') || 0, y: g('CroppedAreaTopPixels') || 0 };
}
// Kecilkan ke 6144 piksel. Lukisan semula pada kanvas juga membuang EXIF, termasuk lokasi GPS.
export async function read(file, max) {
  const b = await createImageBitmap(file), g = await gpano(file), r = b.width / b.height; let flat = 0, X = 0, Y = 0, W = 1, H = 1;
  if (g.fw && g.fh && g.cw && g.ch && Math.abs(g.fw / g.fh - 2) < .1 && (g.cw < g.fw || g.ch < g.fh)) { X = g.x / g.fw; Y = g.y / g.fh; W = g.cw / g.fw; H = g.ch / g.fh; }
  else if (r > 2.06) { H = 2 / r; Y = (1 - H) / 2; flat = 1; } else if (r < 1.94) flat = 1;
  const w = Math.min(Math.round(b.width / W), 6144, max) & ~1, h = w / 2, c = document.createElement('canvas'), q = c.getContext('2d'); c.width = w; c.height = h; q.fillStyle = '#0a1c1a'; q.fillRect(0, 0, w, h); q.drawImage(b, X * w, Y * h, W * w, H * h); b.close();
  const blob = await new Promise((ok) => c.toBlob(ok, 'image/jpeg', .88)); if (!blob) throw new Error('kanvas'); c.width = c.height = 0;
  return { m: { k: key(), b: blob, n: '', h: g.h === null ? null : g.h % 360, own: 1, url: URL.createObjectURL(blob) }, flat };
}

// ───── Eksport ZIP tanpa mampatan (JPG sudah mampat) ─────
const CT = new Uint32Array(256).map((_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xedb88320 ^ (n >>> 1) : n >>> 1; return n; });
const crc = (u) => { let c = -1; for (let i = 0; i < u.length; i++) c = CT[(c ^ u[i]) & 255] ^ (c >>> 8); return ~c >>> 0; };
export async function zip(files) {
  const E = new TextEncoder(), out = [], cen = []; let off = 0; const d = new Date(), dt = (d.getHours() << 11 | d.getMinutes() << 5 | d.getSeconds() >> 1) + ((d.getFullYear() - 1980 << 9 | d.getMonth() + 1 << 5 | d.getDate()) * 65536);
  for (const [name, data] of files) {
    const n = E.encode(name), u = typeof data === 'string' ? E.encode(data) : new Uint8Array(await data.arrayBuffer()), sum = crc(u);
    const head = (sig, extra) => { const v = new DataView(new ArrayBuffer(extra ? 46 : 30)); let p = 0; const s = (x) => { v.setUint16(p, x, true); p += 2; }, l = (x) => { v.setUint32(p, x >>> 0, true); p += 4; }; l(sig); if (extra) s(20); s(20); s(0x800); s(0); l(dt); l(sum); l(u.length); l(u.length); s(n.length); s(0); if (extra) { s(0); s(0); s(0); l(0); l(off); } return v; };
    cen.push(head(0x02014b50, 1), n); out.push(head(0x04034b50), n, typeof data === 'string' ? u : data); off += 30 + n.length + u.length;
  }
  const cs = cen.reduce((a, x) => a + x.byteLength, 0), v = new DataView(new ArrayBuffer(22)); v.setUint32(0, 0x06054b50, true); v.setUint16(8, files.length, true); v.setUint16(10, files.length, true); v.setUint32(12, cs, true); v.setUint32(16, off, true);
  return new Blob([...out, ...cen, v], { type: 'application/zip' });
}
export async function bundle(ids, by) {
  const L = {}, F = []; for (const id of ids) {
    L[id] = (hosted[id] || []).map((x) => ({ k: x.k, f: x.f, nama: x.n, arah: x.h, oleh: x.by }));
    for (const m of list(id).filter((x) => x.own)) { const f = `${id}/${m.k}.jpg`; L[id].push({ k: m.k, f, nama: m.n, arah: m.h, oleh: by }); F.push(['pano/' + f, m.b]); }
  }
  F.push(['pano/senarai.json', JSON.stringify(L, null, 1) + '\n']); return zip(F);
}
export const count = () => Object.keys(mine).reduce((a, id) => a + list(id).filter((x) => x.own).length, 0);
