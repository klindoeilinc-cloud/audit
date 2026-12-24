// VERSION AUTONOME : remplace les services de claude.ai par ceux du navigateur.
// Dossiers et pièces jointes : IndexedDB. Rien ne quitte l'ordinateur.
(() => {
  const NAME = 'maioris-studio', urls = new Map(), subs = new Set();
  let chan = null; try { chan = new BroadcastChannel(NAME); } catch { /* une seule fenêtre */ }
  const err = (code, message) => Object.assign(new Error(message), { code });
  const base = new Promise((ok, no) => {
    const r = indexedDB.open(NAME, 1);
    r.onupgradeneeded = () => { r.result.createObjectStore('docs'); r.result.createObjectStore('files'); };
    r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); r.onblocked = () => no(Error('bloqué'));
  });
  base.catch(() => {});
  /** Une transaction, terminée seulement quand le navigateur a vraiment écrit. */
  const tx = async (st, mode, fn) => { const d = await base; return new Promise((ok, no) => { let out; const t = d.transaction(st, mode, mode === 'readwrite' ? { durability: 'strict' } : undefined); t.oncomplete = () => ok(out); t.onerror = t.onabort = () => no(t.error?.name === 'QuotaExceededError' ? err('full', 'Espace plein sur cet ordinateur.') : t.error || Error('Écriture interrompue')); fn(t.objectStore(st), (v) => { out = v; }, t); }); };
  const tell = () => { subs.forEach((f) => f()); chan?.postMessage({ docs: 1 }); };
  const range = (c) => IDBKeyRange.bound(c + '/', c + '0', false, true); // '0' suit '/' dans l'ordre des caractères
  const merge = (a, b) => { for (const k in b) a[k] = b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) ? merge(a[k] && typeof a[k] === 'object' && !Array.isArray(a[k]) ? a[k] : {}, b[k]) : b[k]; return a; };
  const watch = (get, on, bad) => { let last, stop = false, run = Promise.resolve(); const f = () => { run = run.then(async () => { if (stop) return; const s = await get(), j = JSON.stringify(s.docs ? s.docs.map((d) => [d.id, d.data()]) : s.exists ? s.data() : null); if (stop || j === last) return; last = j; on(s); }).catch((e) => bad?.(e)); }; subs.add(f); f(); return () => { stop = true; subs.delete(f); }; };
  const snap = (id, v) => ({ id, exists: v !== undefined, data: () => v, metadata: { fromCache: false, hasPendingWrites: false } });
  let held = null; // dossier ouvert dans cette fenêtre
  const acquire = (p) => new Promise((ok) => {
    if (held?.p === p) return ok({ acquired: true });
    if (!navigator.locks) return ok({ acquired: true });
    navigator.locks.request(NAME + ':' + p, { ifAvailable: true }, (l) => { if (!l) { ok({ acquired: false }); return; } held?.free(); return new Promise((free) => { held = { p, free }; ok({ acquired: true }); }); }).catch(() => ok({ acquired: true }));
  });
  const doc = (p) => {
    const id = p.split('/').pop(), get = async () => snap(id, await tx('docs', 'readonly', (s, r) => { const q = s.get(p); q.onsuccess = () => r(q.result); }));
    return { get, acquire: () => acquire(p), onSnapshot: (on, bad) => watch(get, on, bad),
      set: async (v) => { await tx('docs', 'readwrite', (s) => s.put(v, p)); tell(); },
      update: async (v) => { let miss = false; await tx('docs', 'readwrite', (s) => { const q = s.get(p); q.onsuccess = () => { if (q.result === undefined) miss = true; else s.put(merge(q.result, v), p); }; }); if (miss) throw err('invalid_argument', 'Dossier absent'); tell(); },
      delete: async () => { await tx('docs', 'readwrite', (s) => s.delete(p)); tell(); } };
  };
  const collection = (c) => {
    const n = c.split('/').length + 1, get = async () => { const L = await tx('docs', 'readonly', (s, r) => { const out = [], q = s.openCursor(range(c)); r(out); q.onsuccess = () => { const k = q.result; if (!k) return; if (k.key.split('/').length === n) out.push([k.key.split('/').pop(), k.value]); k.continue(); }; }); return { empty: !L.length, docs: L.map(([i, v]) => snap(i, v)), metadata: { fromCache: false } }; };
    return { get, onSnapshot: (on, bad) => watch(get, on, bad) };
  };
  const keep = (id, b) => { if (!urls.has(id)) urls.set(id, URL.createObjectURL(b)); };
  const put = async (id, blob) => { await tx('files', 'readwrite', (s) => s.put(blob, id)); keep(id, blob); chan?.postMessage({ file: id, blob }); };
  const files = base.then(() => tx('files', 'readonly', (s, r) => { const q = s.openCursor(); r(); q.onsuccess = () => { const c = q.result; if (!c) return; keep(c.key, c.value); c.continue(); }; }));
  files.catch(() => {});
  if (chan) chan.onmessage = ({ data: m }) => { if (m.file) { if (m.blob) keep(m.file, m.blob); else urls.delete(m.file); } else subs.forEach((f) => f()); };
  const assets = {
    upload: async (b, o = {}) => { const id = 'f' + Date.now().toString(36) + Math.random().toString(36).slice(2, 8); await put(id, new Blob([b], { type: o.type || b.type })); return { id }; },
    delete: async (id) => { await tx('files', 'readwrite', (s) => s.delete(id)); const u = urls.get(id); urls.delete(id); if (u) URL.revokeObjectURL(u); chan?.postMessage({ file: id }); return { deleted: true }; } };
  const downloads = { save: async ({ filename, data }) => { const u = URL.createObjectURL(data instanceof Blob ? data : new Blob([data])), a = document.createElement('a'); a.href = u; a.download = filename; a.hidden = true; document.body.append(a); a.click(); a.remove(); setTimeout(() => URL.revokeObjectURL(u), 60000); return { status: 'saved' }; } };
  const S = { db: async () => { await base; navigator.storage?.persist?.().catch(() => {}); return { doc, collection }; }, assets: async () => { await files; return assets; }, downloads: async () => downloads };
  window.claude = { use: async (n) => { if (!S[n]) throw err('unavailable', 'Disponible seulement dans claude.ai'); return S[n](); } };
  const TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif', 'application/pdf'];
  window.LOCAL = {
    url: (id) => urls.get(id) || '',
    /** Ajoute les pièces jointes au fichier de sauvegarde. */
    pack: async (o) => { const f = {}; for (const e of o.evidence || []) for (const id of [e.img, e.file]) if (id && urls.has(id)) { const b = await (await fetch(urls.get(id))).blob(); f[id] = await new Promise((ok, no) => { const r = new FileReader(); r.onload = () => ok(r.result); r.onerror = () => no(r.error); r.readAsDataURL(b); }); } return Object.keys(f).length ? { ...o, files: f } : o; },
    /** Remet les pièces jointes d'une sauvegarde, sous de nouveaux identifiants. Rend le nombre de pièces absentes. */
    unpack: async (P, txt) => { const f = JSON.parse(txt).files || {}; let miss = 0; for (const e of P.evidence) for (const k of ['img', 'file']) { if (!e[k]) continue; const m = typeof f[e[k]] === 'string' && f[e[k]].match(/^data:([\w/+.-]*)(?:;[^,]*)?;base64,([A-Za-z0-9+/=]+)$/); if (!m) { delete e[k]; miss++; continue; } e[k] = (await assets.upload(new Blob([Uint8Array.from(atob(m[2]), (c) => c.charCodeAt(0))], { type: TYPES.includes(m[1]) ? m[1] : 'application/octet-stream' }))).id; delete e.shared; } return miss; } };
})();
