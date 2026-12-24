// STOCKAGE : base de l'artifact. Un document par élément, une écriture à la fois par document, enregistrement automatique.
export const KINDS = ['answers', 'evidence', 'findings', 'constraints', 'recos', 'sections', 'exports', 'respondents'];
const LISTS = ['evidence', 'findings', 'constraints', 'recos', 'exports', 'respondents'];
export const store = { db: null, mode: 'wait', assets: null, downloads: null, sample: null, dictation: null, mcp: null, onState: () => {} };
const mem = new Map(); // secours si le stockage n'est pas disponible
export const clone = (v) => JSON.parse(JSON.stringify(v));
const api = {
  async list(col) { if (store.db) return (await store.db.collection(col).get()).docs.map((d) => ({ id: d.id, data: clone(d.data()) })); const n = col.split('/').length + 1; return [...mem].filter(([k]) => k.startsWith(col + '/') && k.split('/').length === n).map(([k, v]) => ({ id: k.split('/').pop(), data: clone(v) })); },
  async get(p) { if (store.db) { const s = await store.db.doc(p).get(); return s.exists ? clone(s.data()) : null; } return mem.has(p) ? clone(mem.get(p)) : null; },
  async set(p, v) { if (store.db) return store.db.doc(p).set(clone(v)); mem.set(p, clone(v)); },
  async del(p) { if (store.db) return store.db.doc(p).delete(); mem.delete(p); } };
export async function connect() {
  const use = (n) => window.claude?.use ? window.claude.use(n).catch(() => null) : Promise.resolve(null);
  const rest = Promise.all(['assets', 'downloads', 'sample', 'dictation', 'mcp'].map(async (n) => { store[n] = await use(n); store.onState(); }));
  store.db = await use('db'); store.mode = store.db ? 'db' : 'mem'; store.onState(); return rest;
}
export const blankMeta = () => ({ client: {}, mission: { price: 750000, version: '1.0' }, team: {}, people: {}, stages: {}, weights: {}, kept: {}, checks: {}, created: new Date().toISOString() });
export const blank = (id) => ({ id, meta: { ...blankMeta(), mv: 2 }, answers: {}, evidence: [], findings: [], constraints: [], recos: [], sections: {}, exports: [], respondents: [] });
export const getMethod = () => api.get('settings/method').catch(() => null);
export const getContact = () => api.get('settings/contact').catch(() => null);
export const setContact = (v) => api.set('settings/contact', v);
export const setMethod = (v) => api.set('settings/method', v);
/** Signale si le dossier est déjà ouvert ailleurs. Bail court, renouvelé tant que la fenêtre reste ouverte. */
const tab = Math.random().toString(36).slice(2); let lease = 0;
export function watchLock(id, on) { clearInterval(lease); if (!store.db || !id) return; const go = async () => { try { const r = await store.db.doc('locks/' + id).acquire({ holder: tab, ttlMs: 60000 }); on(!r.acquired); } catch { on(false); } }; go(); lease = setInterval(go, 25000); }
export async function projects() { return (await api.list('projects')).sort((a, b) => (b.data.updated || '').localeCompare(a.data.updated || '')); }
export async function open(id) {
  const meta = await api.get('projects/' + id); if (!meta) return null;
  const P = blank(id); P.meta = { ...blankMeta(), ...meta };
  await Promise.all(KINDS.map(async (k) => { const l = await api.list(`projects/${id}/${k}`); if (LISTS.includes(k)) P[k] = l.map((d) => ({ ...d.data, id: d.id })).sort((a, b) => a.id.localeCompare(b.id, 'fr', { numeric: true })); else for (const d of l) P[k][d.id] = d.data; }));
  return P;
}
const wait = new Map(), busy = new Map(); let failed = 0;
export const pending = () => wait.size + busy.size;
export const state = () => failed ? 'error' : pending() ? 'saving' : 'saved';
const pathOf = (P, k, id) => k === 'meta' ? 'projects/' + P.id : `projects/${P.id}/${k}/${id}`;
const valueOf = (P, k, id) => k === 'meta' ? P.meta : LISTS.includes(k) ? P[k].find((x) => x.id === id) : P[k][id];
const at = (o, p) => p.split('.').reduce((v, k) => v?.[k], o);
const into = (o, p, v) => { const k = p.split('.'), l = k.pop(); let x = o; for (const n of k) x = x[n] && typeof x[n] === 'object' ? x[n] : (x[n] = {}); x[l] = v; };
/** Programme l'écriture d'un élément. Pour « meta », id est le chemin du champ modifié : seul ce champ part en ligne,
 *  ce qui évite d'écraser ce qu'un autre appareil modifie au même moment. Un élément absent du dossier est supprimé. */
export function save(P, kind, id, ms = 350) {
  P.meta.updated = new Date().toISOString();
  if (kind !== 'meta') queue(P, 'meta', 'updated', 1500); queue(P, kind, id, ms);
}
function queue(P, kind, id, ms) {
  const p = pathOf(P, kind, id), old = wait.get(p); clearTimeout(old?.t);
  const dirty = kind === 'meta' ? new Set([...(old?.dirty || []), id || '*']) : null;
  wait.set(p, { P, kind, id, dirty, t: setTimeout(() => write(p), ms) }); store.onState();
}
async function write(p) {
  const w = wait.get(p); if (!w) return; if (busy.has(p)) { clearTimeout(w.t); w.t = setTimeout(() => write(p), 120); return; }
  clearTimeout(w.t); wait.delete(p); busy.set(p, w); store.onState();
  try {
    const v = valueOf(w.P, w.kind, w.id);
    if (w.kind === 'meta' && store.db && !w.dirty.has('*') && [...w.dirty].every((d) => at(w.P.meta, d) !== undefined)) {
      const patch = { updated: w.P.meta.updated, ...(w.P.meta.sum ? { sum: w.P.meta.sum } : {}) }; for (const d of w.dirty) into(patch, d, at(w.P.meta, d));
      try { await store.db.doc(p).update(clone(patch)); } catch (e) { if (e?.code !== 'invalid_argument') throw e; await api.set(p, w.P.meta); }
    } else await (v ? api.set(p, v) : api.del(p));
    failed = 0;
  } catch (e) {
    failed = 1; store.error = e;
    if (['unavailable', 'resource_exhausted', undefined].includes(e?.code)) { const n = wait.get(p); if (n) { if (w.dirty) w.dirty.forEach((d) => n.dirty.add(d)); } else wait.set(p, { ...w, t: setTimeout(() => write(p), 4000) }); }
  }
  busy.delete(p); store.onState();
}
// SYNCHRO EN DIRECT ---------------------------------------------------------------------------
const canon = (v) => Array.isArray(v) ? v.map(canon) : v && typeof v === 'object' ? Object.fromEntries(Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => [k, canon(v[k])])) : v;
const same = (a, b) => JSON.stringify(canon(a)) === JSON.stringify(canon(b));
let subs = [];
export const unlive = () => { subs.forEach((u) => u()); subs = []; };
/** Écoute un dossier. Les éléments en cours de saisie ici gardent leur valeur locale ; tout le reste suit la base.
 *  on(type) : 'change' (un autre appareil a modifié), 'gone' (dossier supprimé), 'lost' (écoute interrompue). */
export function live(P, on) {
  unlive(); if (!store.db) return; const hold = (k, id) => { const p = pathOf(P, k, id); return wait.has(p) || busy.has(p); };
  const err = (e) => { on('lost', e); if (e?.code === 'unavailable') setTimeout(() => { if (subs.length) live(P, on); }, 5000); };
  subs.push(store.db.doc('projects/' + P.id).onSnapshot((s) => {
    if (s.metadata?.fromCache) return; if (!s.exists) return on('gone');
    const r = { ...blankMeta(), ...clone(s.data()) }, p = 'projects/' + P.id, mine = new Set([...(wait.get(p)?.dirty || []), ...(busy.get(p)?.dirty || [])]); if (mine.has('*')) return;
    mine.forEach((d) => { const v = at(P.meta, d); if (v !== undefined) into(r, d, clone(v)); });
    const cut = ({ updated, sum, ...x }) => x; if (same(cut(r), cut(P.meta))) return; P.meta = r; on('change');
  }, err));
  for (const k of KINDS) subs.push(store.db.collection(`projects/${P.id}/${k}`).onSnapshot((s) => {
    if (s.metadata?.fromCache) return; const far = new Map(s.docs.map((d) => [d.id, clone(d.data())])); let next;
    if (LISTS.includes(k)) { next = P[k].filter((x) => hold(k, x.id)); for (const [id, v] of far) if (!hold(k, id)) next.push({ ...v, id }); next.sort((a, b) => a.id.localeCompare(b.id, 'fr', { numeric: true })); }
    else { next = {}; for (const [id, v] of Object.entries(P[k])) if (hold(k, id)) next[id] = v; for (const [id, v] of far) if (!hold(k, id)) next[id] = v; }
    if (same(next, P[k])) return; P[k] = next; on('change', k);
  }, err));
}
/** Écoute le portefeuille. */
export function liveList(on, err) {
  unlive(); if (!store.db) return false;
  subs.push(store.db.collection('projects').onSnapshot((s) => { if (s.metadata?.fromCache && s.empty) return; on(s.docs.map((d) => ({ id: d.id, data: clone(d.data()) })).sort((a, b) => (b.data.updated || '').localeCompare(a.data.updated || ''))); }, err)); return true;
}
if (typeof addEventListener === 'function' && typeof document !== 'undefined') { addEventListener('online', () => { [...wait.keys()].forEach(write); store.onState(); }); addEventListener('offline', () => store.onState()); }
/** Essai réel de chaque service. step(nom, etat, détail). */
export async function probe(step) {
  const id = 'settings/test-' + tab, timed = (p, ms = 15000) => Promise.race([p, new Promise((_, no) => setTimeout(() => no({ message: 'Aucune réponse' }), ms))]);
  const run = async (n, on, fn) => { if (!on) return step(n, 'off'); step(n, 'run'); try { step(n, 'ok', await timed(fn(), ['claude', 'scan', 'online'].includes(n) ? 90000 : 20000)); } catch (e) { step(n, 'ko', e?.code === 'not_granted' ? 'Autorisation refusée' : e?.message || e?.code); } };
  await run('db', store.db, async () => { const d = store.db.doc(id), v = Math.random(); await d.set({ v }); if ((await d.get()).data()?.v !== v) throw { message: 'Lecture incohérente' }; });
  await run('sync', store.db, () => new Promise((ok, no) => { const v = Math.random(), t0 = performance.now(); let u; u = store.db.doc(id).onSnapshot((s) => { if (s.exists && s.data().v === v && !s.metadata?.hasPendingWrites) { setTimeout(() => u?.(), 0); ok(`${Math.round(performance.now() - t0)} ms`); } }, no); store.db.doc(id).set({ v }).catch(no); }));
  if (store.db) await store.db.doc(id).delete().catch(() => {});
  await run('files', store.assets, async () => { const f = await store.assets.upload(new Blob(['Test MAIORIS'], { type: 'text/plain' })); try { const r = await fetch(LOCAL.url(f.id)); if (!r.ok || !(await r.text()).startsWith('Test')) throw { message: 'Fichier illisible' }; } finally { await store.assets.delete(f.id).catch(() => {}); } });
  return { run };
}
export async function flush() { const all = [...wait.keys()]; await Promise.all(all.map(write)); for (let i = 0; i < 80 && busy.size; i++) await new Promise((r) => setTimeout(r, 50)); }
if (typeof document !== "undefined") { addEventListener("visibilitychange", () => { if (document.hidden) flush(); }); addEventListener("pagehide", () => flush()); }
export async function saveAll(P) { const jobs = [['meta', '']]; for (const k of KINDS) (LISTS.includes(k) ? P[k].map((x) => x.id) : Object.keys(P[k])).forEach((id) => jobs.push([k, id])); for (const [k, id] of jobs) await api.set(pathOf(P, k, id), valueOf(P, k, id)); }
async function sharedFile(id, f) { for (const p of await api.list('projects')) if (p.id !== id && (await api.list(`projects/${p.id}/evidence`)).some((e) => e.data.img === f || e.data.file === f)) return true; return false; }
export async function removeProject(id) { const P = await open(id); if (P) { for (const e of P.evidence) for (const f of [e.img, e.file]) if (f && store.assets && !e.shared && !P.meta.demo && !(await sharedFile(id, f))) await store.assets.delete(f).catch(() => {}); for (const k of KINDS) for (const x of LISTS.includes(k) ? P[k].map((v) => v.id) : Object.keys(P[k])) await api.del(pathOf(P, k, x)); } await api.del('projects/' + id); await api.del('locks/' + id).catch(() => {}); }
/** Relit une sauvegarde JSON en n'acceptant que la forme attendue. */
export function fromBackup(txt, id) {
  const j = JSON.parse(txt); if (!j || typeof j.meta !== 'object' || !j.meta?.client) throw Error('forme'); const P = blank(id); P.meta = { ...blankMeta(), ...j.meta };
  for (const k of KINDS) { if (LISTS.includes(k)) P[k] = Array.isArray(j[k]) ? j[k].filter((x) => x && /^[A-Z]-\d+$/.test(x.id)) : []; else P[k] = j[k] && typeof j[k] === 'object' && !Array.isArray(j[k]) ? j[k] : {}; }
  return P;
}
