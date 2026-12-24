// QUESTIONNAIRE EN LIGNE : fabrique le lien du client et relève les réponses envoyées.
import { DIMS, Q_EN } from './config.js';
import { qOf, hash } from './engine.js';
import { store } from './store.js';
import { CODES, blankSheet, levelOf } from './intake.js';
export const ONLINE = { url: 'https://maioris-questionnaire.netlify.app/', siteId: 'b582ebd5-570a-4abc-8300-f1a54fc31b04', form: 'creative-audit' };
/** Page du questionnaire livrée dans ce projet. Le client renvoie ses réponses par WhatsApp. */
export const NATIVE = new URL('../questionnaire/index.html', location.href).href.replace(/^(http.*)index\.html$/, '$1');
/** Vrai tant que le projet n'est ouvert que sur cet ordinateur : le client ne peut pas atteindre la page. */
export const isPrivate = (u) => !/^https:/.test(u) || /^https:\/\/(localhost|127\.|192\.168\.|10\.)/.test(u);
export const pageOk = (u) => /^https?:\/\/[^\s#]+$/.test(u);
/** 'wa' : page Claude et WhatsApp. 'auto' : page Netlify et réception automatique. */
export const modeOf = () => 'wa'; // la réception automatique n'existe que dans claude.ai
const lang = (P) => P.meta.lang === 'en' ? 'en' : 'fr';
/** Empreinte des 40 affirmations telles que le client les lit. */
export const print = (P) => hash(DIMS.map((d) => qOf(P, d.id, lang(P))));
const custom = (P) => { const q = {}, l = lang(P); for (const d of DIMS) qOf(P, d.id, l).forEach((t, i) => { if (t !== (l === 'en' ? Q_EN[d.id] : d.q)[i]) q[`${d.id}-${i + 1}`] = t; }); return q; };
const digitsOf = (w) => String(w || '').replace(/\D/g, '').replace(/^00/, '');
const pack = async (o) => { const z = new Uint8Array(await new Response(new Blob([JSON.stringify(o)]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); let s = ''; for (const x of z) s += String.fromCharCode(x); return btoa(s).replace(/=+$/, ''); };
/** Lien vers la page Claude : lettres, chiffres et tirets seulement, sans le nom du client. */
export async function nativeLink(P, { w = '', url = NATIVE } = {}) { const q = custom(P), d = digitsOf(w); return `${url}#${P.id}-${lang(P)}-${print(P)}-${d.length <= 15 && d || '0'}${+P.meta.online?.keep && +P.meta.online.keep !== 12 ? '-r' + +P.meta.online.keep : ''}${Object.keys(q).length ? '-x' + (await pack(q)).replace(/\+/g, '-0').replace(/\//g, '-1') : ''}`; }
/** Le lien contient tout : client, langue et affirmations modifiées. Rien n'est à préparer en ligne. */
export async function link(P, { w = '', m = '' } = {}) {
  const q = custom(P), l = lang(P), digits = digitsOf(w), o = { v: 1, p: P.id, c: P.meta.client.name || '', l, e: print(P) }; if (Object.keys(q).length) o.q = q; if (digits) o.w = digits; if (m.trim()) o.m = m.trim();
  const raw = new TextEncoder().encode(JSON.stringify(o)), b64 = (u) => { let s = ''; for (const x of u) s += String.fromCharCode(x); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); };
  let best = 'j' + b64(raw); try { const z = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(new CompressionStream('deflate-raw'))).arrayBuffer()); if (z.length < raw.length) best = 'z' + b64(z); } catch { /* lien simple */ }
  return ONLINE.url + '#' + best;
}
/** Une réponse en ligne devient une fiche, sans interprétation. */
export function sheet(d, name) {
  const r = String(d.reponses || ''); if (!/^[0-5NK]{40}$/.test(r)) throw Error('Cette réponse est incomplète ou modifiée.');
  const S = blankSheet(name); S.lv = ['d', 'm', 'e'].includes(d.niveau) ? d.niveau : levelOf(d.niveau); S.role = String(d.fonction || '').slice(0, 80); S.date = /^\d{4}-\d{2}-\d{2}$/.test(d.date) ? d.date : '';
  [...r].forEach((v, i) => { if (v !== '0') S.a[CODES[i]] = v === 'N' ? 'na' : v === 'K' ? 'dk' : +v; });
  for (const x of String(d.commentaires || '').split(/\r?\n/)) { const m = x.match(/^\[([a-z]+-[1-5])\]\s*(.+)$/); if (m && CODES.includes(m[1])) S.c[m[1]] = m[2]; }
  S.o = [d.frein, d.exemple, d.changement].map((x) => String(x || '').trim()); S.sid = String(d.envoi || '').replace(/[^a-z0-9]/gi, '').slice(0, 40); S.pid = String(d.projet || ''); S.fp = String(d.empreinte || ''); if (/^\d{4}-\d\d-\d\dT[\d:.]+Z( v[\w-]+)?$/.test(d.consentement)) S.cs = d.consentement; if (/^\d{1,3}$/.test(d.duree)) S.dur = +d.duree; if (/^[0-7]{8}$/.test(d.ordre)) S.ord = d.ordre; return S;
}
/** Texte copié depuis la page quand l'envoi direct a échoué. */
export const isCode = (t) => /MAIORIS CREATIVE AUDIT/.test(t);
export function fromText(t, name) {
  const d = { commentaires: '' }; for (const x of t.slice(t.indexOf('MAIORIS CREATIVE AUDIT')).split(/\r?\n/).slice(1)) { if (/^\s*FIN\s*$/.test(x)) break; const m = x.match(/^\s*([a-z]+)\s*:\s*(.*)$/); if (!m) continue; if (m[1] === 'commentaire') d.commentaires += m[2] + '\n'; else d[m[1]] = m[2].trim(); }
  return sheet(d, name);
}
// ---- Boîte de réception : commune à tous les projets, relevée avec le compte Netlify du consultant
export const inbox = { list: null, at: 0, busy: false, err: '', code: '', auto: true };
const WHY = { needs_reauth: 'Votre connexion à Netlify a expiré. Reconnectez Netlify dans les réglages des connecteurs de Claude, puis réessayez.', server_not_connected: 'Netlify n’est pas connecté à votre compte Claude. Ajoutez le connecteur Netlify, puis réessayez.', server_not_found: 'Netlify n’est pas connecté à votre compte Claude. Ajoutez le connecteur Netlify, puis réessayez.', selection_required: 'Plusieurs comptes Netlify sont connectés. Choisissez celui de MAIORIS quand Claude vous le demande.', approval_required: 'Autorisez la lecture des réponses quand Claude vous le demande, puis réessayez.', not_granted: 'Autorisez l’accès à Netlify quand Claude vous le demande, puis réessayez.', consent_required: 'Autorisez l’accès à Netlify quand Claude vous le demande, puis réessayez.', cancelled: 'Vérification annulée.', blocked_by_policy: 'Votre organisation bloque l’accès à Netlify depuis cette page.', server_unavailable: 'Netlify ne répond pas pour le moment. Réessayez dans une minute.', rate_limited: 'Trop de vérifications à la suite. Réessayez dans une minute.' };
const FATAL = ['needs_reauth', 'server_not_connected', 'server_not_found', 'selection_required', 'approval_required', 'not_granted', 'consent_required', 'cancelled', 'blocked_by_policy', 'capability_disabled', 'off'];
function open(r) { let v = r?.payload ?? r?.content?.find((c) => c.type === 'text')?.text; for (let i = 0; i < 3 && typeof v === 'string'; i++) v = JSON.parse(v); if (!Array.isArray(v)) throw { message: 'Réponse de Netlify inattendue.' }; return v; }
const page = async (offset) => open(await store.mcp.callTool('Netlify', 'netlify-project-services-updater', { selectSchema: { operation: 'manage-form-submissions', params: { action: 'get-submissions', siteId: ONLINE.siteId, limit: 50, offset } } }, { cache: false }));
export async function collect() {
  if (!store.mcp) throw { code: 'off', message: 'La réception automatique n’est pas disponible dans cette vue. Ouvrez l’application depuis claude.ai.' }; const all = new Map();
  for (let o = 0; o < 1000; o += 50) { const l = await page(o), n = all.size; for (const x of l) if (x?.id && x.form_name === ONLINE.form && x.data) all.set(x.id, x); if (l.length < 50 || all.size === n) break; }
  const out = []; for (const x of all.values()) try { const S = sheet(x.data, 'Réponse en ligne'); S.got = String(x.created_at || ''); if (S.sid && !out.some((y) => y.sid === S.sid)) out.push(S); } catch { /* envoi étranger au questionnaire */ } return out.sort((a, b) => a.got.localeCompare(b.got));
}
/** Relève la boîte. Renvoie vrai si quelque chose a changé à l'écran. */
export async function check() {
  if (inbox.busy) return false; inbox.busy = true; const t = Date.now(), was = JSON.stringify([inbox.list?.map((x) => x.sid), inbox.err]);
  try { inbox.list = await collect(); inbox.err = inbox.code = ''; inbox.at = Date.now(); inbox.auto = Date.now() - t < 8000; /* une demande d'autorisation a sans doute été affichée : on ne la répète pas seul */ } catch (e) { inbox.code = e?.code || ''; inbox.err = WHY[e?.code] || e?.message || 'Les réponses n’ont pas pu être relevées. Réessayez.'; if (FATAL.includes(e?.code)) inbox.auto = false; }
  inbox.busy = false; return was !== JSON.stringify([inbox.list?.map((x) => x.sid), inbox.err]);
}
export const received = (id) => (inbox.list || []).filter((x) => x.pid === id);
export const fresh = (id, meta) => received(id).filter((x) => !meta?.online?.done?.[x.sid]);

/** Signes d'une réponse trop rapide ou uniforme. Un signal à vérifier, jamais une exclusion automatique. */
export function doubts(S) { const v = Object.values(S.a).filter((x) => typeof x === 'number'), top = Math.max(0, ...[1, 2, 3, 4, 5].map((k) => v.filter((x) => x === k).length)); return [S.dur !== undefined && S.dur < 3 && v.length >= 30 ? `Répondu en ${S.dur || 'moins d’une'} minute${S.dur > 1 ? 's' : ''}` : '', v.length >= 30 && top / v.length >= .9 ? 'Presque toujours la même note' : ''].filter(Boolean); }
