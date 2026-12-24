// MOTEUR MÉTIER : fonctions pures, sans affichage ni stockage.
import { DIMS, LEVELS, STAGES, SCALE, Q_EN, LEGACY, INSTRUMENT } from './config.js';
import { L } from './i18n.js';

export const MIN_COVER = 0.6;
const avg = (a) => a.length ? a.reduce((x, y) => x + y, 0) / a.length : null;
export const num = (v) => (v === '' || v === null || v === undefined || Number.isNaN(+v)) ? null : +v;
export const r1 = (v) => Math.round(v * 10) / 10;
export const fr = (v, d = 1) => v === null || v === undefined ? 'n.r.' : (+v).toLocaleString(L.v === 'en' ? 'en-GB' : 'fr-FR', { maximumFractionDigits: d }).replace(/\u202f/g, '\u00a0');
export const sc = (v) => v === null || v === undefined ? 'n.r.' : r1(v).toFixed(1).replace('.', L.v === 'en' ? '.' : ',');
export const dimOf = (id) => DIMS.find((d) => d.id === id);
export const maturity = (v) => v === null ? 'Non évalué' : SCALE[Math.min(4, Math.max(0, Math.round(r1(v)) - 1))].n;

/** Affirmations d'une dimension : version du projet si elle a été modifiée, sinon version de référence. */
/** Affirmations d'une dimension : texte modifié pour ce projet, sinon version de l'instrument utilisée par le projet. */
export const qOf = (P, id, lang = 'fr') => { const c = P?.meta?.method?.q?.[id], v1 = P?.id && P.meta.mv !== INSTRUMENT; return dimOf(id).q.map((q, i) => { const o = LEGACY[`${id}-${i + 1}`]; return c?.[i] && c[i] !== q && c[i] !== o?.[0] ? c[i] : v1 && o ? o[lang === 'en' ? 1 : 0] : lang === 'en' ? Q_EN[id][i] : q; }); };
export const leversOf = (P, id) => dimOf(id).levers.map((l, i) => { const c = P?.meta?.method?.lv?.[id]?.[i]; return c ? [c[0] || l[0], c[1] || l[1], l[2], l[3], c[2] || l[4]] : l; });
export const minCover = (P) => { const v = num(P?.meta?.method?.min); return v === null ? MIN_COVER : Math.min(1, Math.max(.2, v / 100)); };
export const respOf = (P, lv) => (P.respondents || []).filter((r) => r.lv === lv);
/** Valeur d'une affirmation pour un niveau : moyenne des personnes interrogées, sinon réponse de groupe. */
export function lvVal(P, id, i, lv) { const v = respOf(P, lv).map((r) => num(r.a?.[id]?.['q' + i])).filter((x) => x !== null); return v.length ? avg(v) : num(P.answers[id]?.['q' + i]?.[lv]); }
/** Sans objet pour un niveau : toutes les personnes interrogées l'ont indiqué. */
export const lvNa = (P, id, i, lv) => { const r = respOf(P, lv); return r.length > 0 && r.every((x) => x.na?.[`${id}-${i + 1}`]); };
export const peopleCount = (P, lv) => { const n = respOf(P, lv).filter((r) => Object.values(r.a || {}).some((d) => Object.values(d).some((v) => num(v) !== null))).length; return n ? String(n) : (P.meta.people || {})[lv]; };
/** Score d'une dimension. Moyenne par niveau, puis moyenne des niveaux : chaque niveau pèse autant. */
export function dimScore(P, id) {
  const a = P.answers[id] || {}, qs = dimOf(id).q.map((_, i) => { const v = Object.fromEntries(LEVELS.map((l) => [l.id, lvVal(P, id, i, l.id)])), nas = LEVELS.filter((l) => lvNa(P, id, i, l.id)).length; return { ...v, nas, na: a['q' + i]?.na || (nas > 0 && LEVELS.every((l) => v[l.id] === null)) }; }).filter((x) => !x.na);
  const lv = {}; let filled = 0;
  for (const l of LEVELS) { const v = qs.map((x) => num(x[l.id])).filter((x) => x !== null); filled += v.length; lv[l.id] = avg(v); }
  const have = LEVELS.map((l) => lv[l.id]).filter((x) => x !== null);
  const need = qs.reduce((t, x) => t + LEVELS.length - x.nas, 0), cover = need ? filled / need : 0;
  const asked = qs.length ? qs.filter((x) => LEVELS.some((l) => num(x[l.id]) !== null)).length / qs.length : 0;
  const auto = asked >= minCover(P) ? avg(have) : null;
  const k = (P.meta.kept || {})[id] || {}, kv = num(k.v), adjusted = auto !== null && kv !== null && !!(k.why || '').trim();
  const gap = have.length > 1 ? Math.max(...have) - Math.min(...have) : null;
  return { id, lv, levels: have.length, cover, asked, auto, final: adjusted ? kv : auto, adjusted, why: k.why || '', gap, weight: num((P.meta.weights || {})[id]) ?? 1 };
}
export function scoring(P) {
  const dims = DIMS.map((d) => ({ ...dimScore(P, d.id), n: d.n })), ok = dims.filter((d) => d.final !== null && d.weight > 0);
  const w = ok.reduce((s, d) => s + d.weight, 0), mean = w ? ok.reduce((s, d) => s + d.final * d.weight, 0) / w : null;
  return { dims, evaluated: ok.length, mean, index: mean === null ? null : Math.round((mean - 1) / 4 * 100), cover: avg(dims.map((d) => d.cover)),
    ranked: [...ok].sort((a, b) => a.final - b.final) };
}
export function leadTime(P) {
  const s = P.meta.stages || {}, rows = STAGES.map(([id, n]) => ({ id, n, work: num(s[id]?.w), wait: num(s[id]?.q) }));
  const known = rows.filter((r) => r.work !== null || r.wait !== null);
  const work = known.reduce((t, r) => t + (r.work || 0), 0), wait = known.reduce((t, r) => t + (r.wait || 0), 0);
  const top = [...known].sort((a, b) => (b.wait || 0) - (a.wait || 0))[0];
  return { rows, known: known.length, work, wait, total: work + wait, top: top && top.wait ? top : null };
}
/** Preuve ou hypothèse : décidé par la présence d'au moins une preuve enregistrée, jamais par une déclaration. */
export const proven = (P, f) => (f.ev || []).some((id) => P.evidence.some((e) => e.id === id));
export const evOf = (P, f) => (f.ev || []).map((id) => P.evidence.find((e) => e.id === id)).filter(Boolean);
/** Niveaux qui confirment une contrainte : déduits des preuves des constats reliés et des cases cochées par le consultant. */
export function constraintEval(P, k) {
  const sy = (k.sy || []).map((id) => P.findings.find((f) => f.id === id)).filter(Boolean);
  const nums = [num(k.impact), num(k.recur), num(k.cost)], full = nums.every((x) => x !== null);
  const score = full ? Math.round(nums.reduce((a, b) => a + b, 0) / 15 * 100) : null;
  const lv = LEVELS.filter((l) => (k.lv || {})[l.id]).length;
  const crit = [
    { n: 'Sa levée agit sur plusieurs symptômes observés', ok: sy.length >= 2, d: `${sy.length} constat${sy.length > 1 ? 's' : ''} relié${sy.length > 1 ? 's' : ''}` },
    { n: 'Elle est confirmée par les trois niveaux interrogés', ok: lv === 3, d: `${lv} niveau${lv > 1 ? 'x' : ''} sur 3` },
    { n: 'Elle n’est pas la conséquence d’une contrainte en amont', ok: !!k.root && !!(k.test || '').trim(), d: k.root && (k.test || '').trim() ? 'Test de suppression documenté' : 'Test de suppression à documenter' }];
  return { sy, score, lv, crit, ok: crit.every((c) => c.ok) && score !== null };
}
/** Classement. À moins de 10 points d'écart, la triangulation l'emporte sur l'impact (règle du manuel ASSESS). */
export function rankConstraints(P) {
  const list = P.constraints.map((k) => ({ k, e: constraintEval(P, k) }));
  const out = [], pool = list.sort((a, b) => (b.e.score ?? -1) - (a.e.score ?? -1));
  while (pool.length) { const top = pool[0].e.score ?? -1; let best = 0; pool.forEach((x, i) => { if (top - (x.e.score ?? -1) <= 10 && x.e.lv > pool[best].e.lv) best = i; }); out.push(...pool.splice(best, 1)); }
  return out;
}
export const priority = (P) => { const k = P.constraints.find((x) => x.id === P.meta.priority); return k ? { k, e: constraintEval(P, k) } : null; };
export function controls(P) {
  const n = P.constraints.length, all3 = P.constraints.filter((k) => constraintEval(P, k).lv === 3).length;
  return { ratio: P.meta.priority && n ? n : null, cross: n ? all3 / n : null };
}
export function recoClass(r) {
  const i = num(r.impact), e = num(r.effort); if (i === null || e === null) return null;
  if (i >= 4) return e <= 3 ? 'À lancer d’abord' : 'Chantier structurant';
  return e <= 2 ? 'Gain rapide' : 'À différer';
}
const RANK = { 'À lancer d’abord': 0, 'Chantier structurant': 1, 'Gain rapide': 2, 'À différer': 3 };
export const rankRecos = (P) => [...P.recos].sort((a, b) => (RANK[recoClass(a)] ?? 9) - (RANK[recoClass(b)] ?? 9) || (num(b.impact) - num(b.effort)) - (num(a.impact) - num(a.effort)));
/** Pistes proposées à partir des dimensions faibles et de la contrainte. Elles ne deviennent des recommandations qu'une fois reprises par le consultant. */
export function suggestLevers(P) {
  const s = scoring(P), pr = priority(P), used = new Set(P.recos.map((r) => r.lever).filter(Boolean)), out = [];
  const dims = [...s.ranked].sort((a, b) => (b.id === pr?.k.dim) - (a.id === pr?.k.dim) || a.final - b.final);
  for (const d of dims) {
    const f = P.findings.filter((x) => x.dim === d.id && x.type !== 'strength' && x.cls !== 'noise'), main = d.id === pr?.k.dim;
    if (!main && d.final > 3) continue;
    leversOf(P, d.id).forEach(([title, desc, impact, effort, kpi], i) => { const lever = d.id + i; if (!used.has(lever)) out.push({ lever, dim: d.id, title, desc, impact, effort, kpi, findings: f.map((x) => x.id), why: main ? 'Agit sur la contrainte prioritaire' : `Dimension évaluée à ${sc(d.final)} sur 5` }); });
  }
  return out;
}
export function hash(v) { // cyrb53 : empreinte du contenu validé
  const s = JSON.stringify(v); let a = 0xdeadbeef, b = 0x41c6ce57;
  for (let i = 0; i < s.length; i++) { const c = s.charCodeAt(i); a = Math.imul(a ^ c, 2654435761); b = Math.imul(b ^ c, 1597334677); }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909); b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}
export const nextId = (list, p) => p + '-' + String(Math.max(0, ...list.map((x) => +x.id.split('-')[1] || 0)) + 1).padStart(2, '0');
export const dateFr = (s) => { if (!s) return 'n.r.'; const [y, m, d] = s.slice(0, 10).split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(L.v === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
export const money = (v) => fr(v, 0) + '\u00a0FCFA HT';
/** Coût des allers-retours évitables : projets x allers-retours x heures x coût horaire. Rien si une valeur manque. */
export function rework(P) { const c = P.meta.cost || {}, v = ['proj', 'rounds', 'hours', 'rate'].map((k) => num(c[k])); if (v.some((x) => x === null)) return null; const h = v[0] * v[1] * v[2]; return { proj: v[0], rounds: v[1], hours: v[2], rate: v[3], h, month: h * v[3], year: h * v[3] * 12 }; }
/** Photo des scores d'un audit antérieur, copiée dans le dossier pour rester stable. */
export function snapshot(P) { const s = scoring(P); return { pid: P.id, name: P.meta.client.name || '', date: P.meta.mission.date || '', index: s.index, scores: Object.fromEntries(s.dims.map((d) => [d.id, d.final])) }; }
export const addDays = (iso, n) => { const [y, m, d] = iso.split('-').map(Number), t = new Date(y, m - 1, d + n); return `${t.getFullYear()}-${String(t.getMonth() + 1).padStart(2, '0')}-${String(t.getDate()).padStart(2, '0')}`; };

/** Dépouillement : une ligne par affirmation, avec moyennes, écarts, dispersion et commentaires. */
export function detail(P) {
  return DIMS.map((d) => { const S = dimScore(P, d.id), rows = qOf(P, d.id).map((q, i) => {
    const code = `${d.id}-${i + 1}`, lv = Object.fromEntries(LEVELS.map((l) => [l.id, lvVal(P, d.id, i, l.id)])), v = Object.values(lv).filter((x) => x !== null), rs = P.respondents || [], one = rs.map((r) => ({ r, v: num(r.a?.[d.id]?.['q' + i]) })).filter((x) => x.v !== null);
    const spread = Math.max(0, ...LEVELS.map((l) => { const n = one.filter((x) => x.r.lv === l.id).map((x) => x.v); return n.length > 1 ? Math.max(...n) - Math.min(...n) : 0; }));
    return { code, q, lv, na: !!P.answers[d.id]?.['q' + i]?.na, mean: avg(v), gap: v.length > 1 ? Math.max(...v) - Math.min(...v) : null, spread, n: one.length || v.length, nas: rs.filter((r) => r.na?.[code]).length, dks: rs.filter((r) => r.dk?.[code]).length, notes: rs.filter((r) => r.c?.[code]).map((r) => ({ id: r.id, lv: r.lv, t: r.c[code] })) }; });
    return { ...S, n: d.n, rows, notes: (P.respondents || []).filter((r) => r.c?.[d.id]).map((r) => ({ id: r.id, lv: r.lv, t: r.c[d.id] })) }; });
}
/** Constats tirés des réponses par règles fixes. Toujours des propositions, jamais ajoutées sans accord. */
export function proposals(P) {
  const out = [], have = new Set(P.findings.map((f) => f.auto).filter(Boolean)), src = P.evidence.filter((e) => e.resp && respOf(P, e.lv).some((r) => r.id === e.resp)).map((e) => e.id), nm = { d: 'la direction', m: 'le management créatif', e: 'les exécutants' }, add = (x) => { if (!have.has(x.auto)) out.push({ kind: 'finding', desc: '', ...x, ev: src }); };
  for (const d of detail(P)) {
    if (d.final === null) continue; const low = d.rows.filter((r) => r.mean !== null && r.mean <= 2).sort((a, b) => a.mean - b.mean).slice(0, 3), up = d.rows.filter((r) => r.mean !== null && r.mean >= 3.5).sort((a, b) => b.mean - a.mean).slice(0, 3), say = (l) => l.map((r) => `« ${r.q.replace(/\.$/, '')} » (${sc(r.mean)} sur 5)`).join(', ');
    if (d.final < 2.5) add({ auto: 'low-' + d.id, type: 'weak', cls: 'symptom', dim: d.id, impact: d.final < 1.75 ? 5 : 4, title: `${d.n} : pratique évaluée à ${sc(d.final)} sur 5`, desc: low.length ? `Affirmations les moins bien notées : ${say(low)}.` : 'Aucune affirmation ne dépasse nettement les autres.', why: 'Dimension sous 2,5 sur 5' });
    if (d.gap !== null && d.gap >= 1.5) { const v = LEVELS.filter((l) => d.lv[l.id] !== null).sort((a, b) => d.lv[b.id] - d.lv[a.id]); add({ auto: 'gap-' + d.id, type: 'weak', cls: 'symptom', dim: d.id, impact: 3, title: `${d.n} : les niveaux ne décrivent pas la même réalité`, desc: `Note de ${sc(d.lv[v[0].id])} pour ${nm[v[0].id]} et de ${sc(d.lv[v.at(-1).id])} pour ${nm[v.at(-1).id]}, soit un écart de ${sc(d.gap)}.`, why: 'Écart d’au moins 1,5 point entre niveaux' }); }
    if (d.final >= 3.5) add({ auto: 'high-' + d.id, type: 'strength', cls: '', dim: d.id, impact: 3, title: `${d.n} : un point d’appui, évalué à ${sc(d.final)} sur 5`, desc: up.length ? `Affirmations les mieux notées : ${say(up)}.` : '', why: 'Dimension à partir de 3,5 sur 5' });
  }
  return out;
}
/** Niveaux qui confirment une faiblesse : moyenne de 2,5 ou moins sur la dimension. */
export const levelsLow = (P, dim) => { if (!dimOf(dim)) return {}; const s = dimScore(P, dim); return Object.fromEntries(LEVELS.filter((l) => s.lv[l.id] !== null && s.lv[l.id] <= 2.5).map((l) => [l.id, true])); };

/** Repères de l'enquête, calculés depuis les fiches reçues. */
export function survey(P) {
  const rs = P.respondents || [], inv = LEVELS.map((l) => num(P.meta.invited?.[l.id])), invited = inv.some((x) => x !== null) ? inv.reduce((t, x) => t + (x || 0), 0) : null, ds = rs.map((r) => r.date).filter(Boolean).sort(), dk = rs.reduce((t, r) => t + Object.keys(r.dk || {}).length, 0), an = rs.reduce((t, r) => t + Object.values(r.a || {}).reduce((x, d) => x + Object.values(d).filter((v) => num(v) !== null).length, 0), 0);
  return { n: rs.length, invited, rate: invited && invited >= rs.length ? rs.length / invited : null, from: ds[0], to: ds.at(-1), dk: dk + an ? dk / (dk + an) : 0, consent: rs.filter((r) => r.cs).length, online: rs.filter((r) => r.sid).length, ai: rs.filter((r) => r.how === 'claude').length, keep: num(P.meta.online?.keep) || 12 };
}
