// COMPOSANTS D'INTERFACE partagés.
import { icon, ACT_IC, titleIcon } from './icons.js';
import { chartOps, svg as pageSvg, W, H } from './layout.js';
export const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
export const get = (o, p) => p.split('.').reduce((a, k) => a?.[k], o);
export const put = (o, p, v) => { const k = p.split('.'), l = k.pop(); let a = o; for (const x of k) a = a[x] ||= {}; a[l] = v; };
const opts = (list, v, empty) => (empty === undefined ? '' : `<option value="">${esc(empty)}</option>`) + list.map((x) => { const [a, b] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(a)}"${String(v ?? '') === String(a) ? ' selected' : ''}>${esc(b)}</option>`; }).join('');
/** Champ. attr : data-b (dossier) ou name (fenêtre). */
export function field({ id, label, v, attr, type = 'text', list, empty, help, wide, rows, ph, req, min, max, step }) {
  const a = `id="${id}" ${attr}${req ? ' required' : ''}${help ? ` aria-describedby="${id}-h"` : ''}`;
  const c = type === 'area' ? `<textarea ${a} rows="${rows || 3}" placeholder="${esc(ph || '')}">${esc(v)}</textarea>` : type === 'select' ? `<select ${a}>${opts(list, v, empty)}</select>` : `<input ${a} type="${type}" value="${esc(v)}" placeholder="${esc(ph || '')}"${min !== undefined ? ` min="${min}"` : ''}${max !== undefined ? ` max="${max}"` : ''}${step ? ` step="${step}"` : ''} autocomplete="off">`;
  return `<div class="f${wide ? ' wide' : ''}"><label for="${id}">${esc(label)}${req ? ' <i>requis</i>' : ''}</label>${c}${help ? `<small id="${id}-h">${esc(help)}</small>` : ''}</div>`;
}
/** Menu de réponses avec « Autre, à préciser ». path : champ du dossier. name : champ d'une fenêtre. bare : version sans intitulé, pour un tableau. */
export function pick({ id, label, v = '', list, path, name, other, req, help, wide, ph, dis, bare, none = 'Choisir' }) {
  v = v ?? ''; const G = list.map((x) => x?.g ? x : { l: [x] }), val = (x) => Array.isArray(x) ? x[0] : x, flat = G.flatMap((g) => g.l.map(val)), o = other || (v !== '' && !flat.includes(String(v))), cur = o ? '*' : String(v);
  const opt = (x) => { const [a, t] = Array.isArray(x) ? x : [x, x]; return `<option value="${esc(a)}"${cur === String(a) ? ' selected' : ''}>${esc(t)}</option>`; };
  const sel = `<select id="${id}" data-other ${path ? `data-pick="${path}"` : `name="${name}"`}${req ? ' required' : ''}${dis ? ' disabled' : ''}${bare ? ` aria-label="${esc(label)}"` : ''}><option value="">${esc(none)}</option>${G.map((g) => g.g ? `<optgroup label="${esc(g.g)}">${g.l.map(opt).join('')}</optgroup>` : g.l.map(opt).join('')).join('')}<option value="*"${o ? ' selected' : ''}>Autre, à préciser</option></select>`, attr = path ? `data-b="${path}" data-r` : `name="${name}__o"`, txt = o ? v : '';
  if (bare) return `<div class="pk">${sel}<div id="${id}-o"${o ? '' : ' hidden'}><input id="${id}-t" ${attr} value="${esc(txt)}" placeholder="${esc(ph || 'Précisez')}" aria-label="${esc(label)}, précisez"></div></div>`;
  return `<div class="f${wide ? ' wide' : ''}"><label for="${id}">${esc(label)}${req ? ' <i>requis</i>' : ''}</label>${sel}${help ? `<small>${esc(help)}</small>` : ''}</div><div id="${id}-o" class="fx${wide ? ' wide' : ''}"${o ? '' : ' hidden'}>${field({ id: id + '-t', label: `${label} : précisez`, v: txt, attr, ph })}</div>`;
}
/** Réponses à toucher au-dessus d'un texte : chaque touche ajoute ou retire une ligne. one : une seule à la fois. */
export const sugg = (target, list, v, one) => { const l = String(v || '').split('\n').map((x) => x.trim()); return `<div class="sg" data-for="${target}"${one ? ' data-one' : ''} role="group" aria-label="Réponses proposées">${list.map((x) => `<button type="button" aria-pressed="${l.includes(x)}">${esc(x)}</button>`).join('')}</div>`; };
/** Texte du dossier avec réponses à toucher. */
export const boundSg = (P, path, label, list, o = {}) => bound(P, path, label, { type: 'area', ...o }).replace(/(<\/label>)/, '$1' + sugg('b-' + path.replace(/\./g, '-'), list, get(P.meta, path), o.one).replace(/\$/g, '$$$$'));
export const bound = (P, path, label, o = {}) => field({ id: 'b-' + path.replace(/\./g, '-'), label, v: get(P.meta, path), attr: `data-b="${path}"`, ...o });
export const tick = (id, attr, on, label, dis) => `<label class="tick" for="${id}"><input type="checkbox" id="${id}" ${attr}${on ? ' checked' : ''}${dis ? ' disabled' : ''}><span>${label}</span></label>`;
export const head = (t, d, act = '') => `<header class="vh"><div><h1 tabindex="-1">${titleIcon(t)}${esc(t)}</h1>${d ? `<p>${esc(d)}</p>` : ''}</div>${act ? `<div class="acts">${act}</div>` : ''}</header>`;
export const btn = (label, act, o = {}) => `<button type="button" class="btn ${o.c || ''}" data-act="${act}"${o.id !== undefined ? ` data-id="${esc(o.id)}"` : ''}${o.dis ? ' disabled' : ''}${o.aria ? ` aria-label="${esc(o.aria)}"` : ''}>${o.ic === 0 ? '' : icon(o.ic || ACT_IC[act])}<span>${esc(label)}</span></button>`;
export const tag = (t, c = '') => `<span class="tag ${c}">${esc(t)}</span>`;
export const empty = (t, d, act = '') => `<div class="empty"><h2>${esc(t)}</h2><p>${esc(d)}</p>${act}</div>`;
export function chart(k, d, label, w = 487) { if (innerWidth < 700) w = Math.min(w, 340); const { ops, h } = chartOps(k, d, w); return `<div class="chart c-${k}">${pageSvg({ ops }, {}, label).replace(`viewBox="0 0 ${W} ${H}"`, `viewBox="0 -2 ${w} ${Math.ceil(h) + 6}"`).replace(/<rect width="595.28"[^>]*>/, '')}</div>`; }
let undoFn = null;
export function toast(msg, undo) { const t = $('#toast'); undoFn = undo; t.innerHTML = `<span>${esc(msg)}</span>${undo ? '<button type="button" id="undo">Annuler</button>' : ''}`; t.hidden = false; clearTimeout(t._t); t._t = setTimeout(() => { t.hidden = true; }, undo ? 9000 : 4500); if (undo) $('#undo').onclick = () => { t.hidden = true; undoFn?.(); }; }
/** Fenêtre de saisie. onOk(données, formulaire) renvoie un message d'erreur, ou rien pour fermer. */
export function modal({ title, body, ok = 'Enregistrer', onOk, danger, wide, after, guard = true }) {
  const d = $('#dlg'); d.className = wide ? 'wide' : '';
  d.innerHTML = `<form method="dialog" novalidate><header><h2 id="dlg-t">${titleIcon(title)}${esc(title)}</h2><button type="button" class="x" data-x aria-label="Fermer">×</button></header><div class="mb">${body}</div><p class="err" role="alert"></p><footer><button type="button" class="btn ghost" data-x>${onOk ? 'Annuler' : 'Fermer'}</button>${onOk ? `<button type="submit" class="btn ${danger ? 'danger' : ''}">${esc(ok)}</button>` : ''}</footer></form>`;
  const f = $('form', d), first = JSON.stringify([...new FormData(f)].map(([k, v]) => [k, typeof v === 'string' ? v : v.name])); let warned = false;
  const close = () => { const now = JSON.stringify([...new FormData(f)].map(([k, v]) => [k, typeof v === 'string' ? v : v.name])); if (onOk && guard && now !== first && !warned) { warned = true; $('.err', d).textContent = 'Des modifications ne sont pas enregistrées. Cliquez encore sur Annuler pour les abandonner.'; return; } d.close(); };
  $$('[data-x]', d).forEach((b) => { b.onclick = close; }); d.oncancel = (e) => { e.preventDefault(); close(); };
  f.onsubmit = async (e) => { e.preventDefault(); const bad = $$('[required]', f).find((i) => !i.value.trim()); if (bad) { $('.err', d).textContent = `Renseignez : ${$(`label[for="${bad.id}"]`, f)?.childNodes[0].textContent.trim()}.`; const dt = bad.closest('details'); if (dt) dt.open = true; bad.focus(); return; }
    const lost = $$('select[data-other]', f).find((q) => q.value === '*' && !$(`#${q.id}-t`, f).value.trim()); if (lost) { $('.err', d).textContent = `Précisez : ${$(`label[for="${lost.id}"]`, f)?.childNodes[0].textContent.trim() || lost.ariaLabel}.`; $(`#${lost.id}-t`, f).focus(); return; }
    const data = Object.fromEntries(new FormData(f)), s = $('[type=submit]', f); for (const k of Object.keys(data)) if (k.endsWith('__o')) { const n = k.slice(0, -3); if (data[n] === '*') data[n] = data[k].trim(); delete data[k]; } s.disabled = true; let m; try { m = await onOk(data, f); } catch (x) { m = x?.message || 'L’opération a échoué. Réessayez.'; } s.disabled = false; if (m) $('.err', d).textContent = m; else d.close(); };
  if (!d.open) d.showModal(); after?.(f, d); return d;
}
export const picks = (name, list, on = [], none) => list.length ? `<div class="picks">${list.map((x) => `<label class="tick"><input type="checkbox" name="${name}:${esc(x.id)}"${on.includes(x.id) ? ' checked' : ''}><span><b class="m">${esc(x.id)}</b> ${esc(x.title)}</span></label>`).join('')}</div>` : `<p class="muted">${esc(none)}</p>`;
export const picked = (data, name) => Object.keys(data).filter((k) => k.startsWith(name + ':')).map((k) => k.slice(name.length + 1));
export const rate = (name, label, v, lo, hi, help) => `<fieldset class="rate"><legend>${esc(label)}</legend>${help ? `<small>${esc(help)}</small>` : ''}<div class="seg">${[1, 2, 3, 4, 5].map((n) => `<label><input type="radio" name="${name}" value="${n}"${+v === n ? ' checked' : ''}><span>${n}</span></label>`).join('')}</div><small class="ends"><span>${esc(lo)}</span><span>${esc(hi)}</span></small></fieldset>`;

// MISE À JOUR DE L'ÉCRAN : compare l'ancien et le nouveau contenu et ne touche que ce qui change.
// Le curseur, le défilement et les animations en cours sont conservés.
const keyOf = (n) => n.nodeType !== 1 ? null : n.id || (n.dataset?.act ? n.dataset.act + ':' + (n.dataset.id ?? '') : n.dataset?.k) || null;
export function morph(root, html) { const t = document.createElement('template'); t.innerHTML = html; kids(root, t.content); }
function kids(a, b) {
  const map = new Map(); for (const c of a.childNodes) { const k = keyOf(c); if (k && !map.has(k)) map.set(k, c); }
  let cur = a.firstChild;
  for (const y of [...b.childNodes]) {
    const k = keyOf(y); let x = null;
    if (k) { x = map.get(k); if (x && x.nodeName !== y.nodeName) x = null; map.delete(k); } else { let c = cur; while (c && (keyOf(c) || c.id === 'mic')) c = c.nextSibling; if (c && c.nodeName === y.nodeName) x = c; }
    if (x) { if (x !== cur) a.insertBefore(x, cur); else cur = cur.nextSibling; patch(x, y); } else a.insertBefore(document.importNode(y, true), cur);
  }
  while (cur) { const n = cur.nextSibling; if (cur.id !== 'mic') cur.remove(); cur = n; }
}
function patch(x, y) {
  if (x.nodeType !== 1) { if (x.data !== y.data) x.data = y.data; return; }
  const hold = x.dataset?.keep !== undefined;
  for (const { name, value } of [...y.attributes]) if (x.getAttribute(name) !== value) x.setAttribute(name, value);
  if (!hold) for (const { name } of [...x.attributes]) if (!y.hasAttribute(name)) x.removeAttribute(name);
  if (hold) return;
  const f = x === document.activeElement;
  if (x.nodeName === 'TEXTAREA') { if (!f && x.value !== y.textContent) x.value = y.textContent; return; }
  if (x.nodeName === 'INPUT') { if (/checkbox|radio/.test(x.type)) x.checked = y.hasAttribute('checked'); else if (!f && x.value !== (y.getAttribute('value') || '')) x.value = y.getAttribute('value') || ''; return; }
  kids(x, y); if (x.nodeName === 'SELECT' && !f) { const o = [...x.options].find((q) => q.hasAttribute('selected')); x.value = o ? o.value : x.options[0]?.value; }
}
export const calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
/** Chiffre animé : passe de l'ancienne valeur à la nouvelle. */
const seen = new Map(); export const forget = () => seen.clear();
export const count = (k, v, d = 0) => `<span data-n="${v}" data-k="n-${k}" data-d="${d}">${fmt(v, d)}</span>`;
const fmt = (v, d) => (+v).toLocaleString('fr-FR', { maximumFractionDigits: d });
export function tween(root) {
  for (const e of $$('[data-n]', root)) { const k = e.dataset.k, to = +e.dataset.n, from = seen.get(k) ?? 0, d = +e.dataset.d; seen.set(k, to); if (from === to || calm()) continue;
    const t0 = performance.now(), run = (e._r = {}); const go = (t) => { if (e._r !== run || !e.isConnected || +e.dataset.n !== to) return; const p = Math.min(1, (t - t0) / 800), q = 1 - (1 - p) ** 4; e.textContent = fmt(p === 1 ? to : d ? from + (to - from) * q : Math.round(from + (to - from) * q), d); if (p < 1) requestAnimationFrame(go); }; e.textContent = fmt(from, d); requestAnimationFrame(go); }
}
