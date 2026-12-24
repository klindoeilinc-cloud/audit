// MISE EN PAGE A4 : blocs vers pages d'instructions de dessin (points PDF).
// L'aperçu SVG, le PDF et les images du DOCX rejouent exactement les mêmes instructions.
import M from './metrics.js';
import { L as LG, tt, inLang } from './i18n.js';
export const W = 595.28, H = 841.89, MX = 54, CW = W - 2 * MX, TOP = 78, BOT = H - 62;
export const C = { cobalt: '#243BFF', navy: '#101A3A', cream: '#FFF8EA', sun: '#FFD84D', white: '#FFFFFF', deep: '#1A2CD6', soft: '#DDE1FF', ink2: '#4A5270', line: '#E3DCCB' };
export const clean = (s) => (LG.v === 'en' ? String(s ?? '') : String(s ?? '').replace(/« /g, '«\u00a0').replace(/ ([»:;?!%])/g, '\u00a0$1')).replace(/\u202f/g, '\u00a0').replace(/→/g, '-').replace(/≥/g, '>=').replace(/≤/g, '<=').replace(/[✓✔]/g, '').replace(/\t/g, ' ').replace(/[^\x20-\x7e\u00a0-\u00ff\u0152\u0153\u2013\u2014\u2018\u2019\u201c\u201d\u2026\u2022\u2122\u20ac\n]/g, '');
export const width = (s, f, z) => { const w = M[f].w; let t = 0; for (const c of s) t += w[c] ?? 600; return t * z / 1000; };
/** Découpe un texte (gras **ainsi**) en lignes de fragments. */
export function wrap(x, f, z, max) {
  const lines = [[]]; let cur = 0, bold = false;
  const put = (t, ff) => { const l = lines.at(-1), p = l.at(-1); if (p && p.f === ff) p.s += t; else l.push({ s: t, f: ff }); };
  for (const part of clean(x).split('**')) {
    const ff = bold ? 'semi' : f; bold = !bold;
    for (const tok of part.split(/( |\n)/)) {
      if (tok === '') continue; if (tok === '\n') { lines.push([]); cur = 0; continue; }
      let w = width(tok, ff, z);
      if (tok === ' ') { if (cur > 0) { put(' ', ff); cur += w; } continue; }
      if (cur + w > max && cur > 0) { lines.push([]); cur = 0; }
      let t = tok; while (w > max) { let n = t.length; while (n > 1 && width(t.slice(0, n), ff, z) > max) n--; put(t.slice(0, n), ff); lines.push([]); t = t.slice(n); w = width(t, ff, z); }
      put(t, ff); cur += w;
    }
  }
  for (const l of lines) { const e = l.at(-1); if (e) e.s = e.s.replace(/ +$/, ''); }
  return lines.length ? lines : [[]];
}
const lineW = (l, z) => l.reduce((t, r) => t + width(r.s, r.f, z), 0);
const T = (o, x, y, s, f, z, c, a) => { s = clean(tt(s)); if (!s) return; o.push({ k: 't', x: a === 'r' ? x - width(s, f, z) : a === 'c' ? x - width(s, f, z) / 2 : x, y, s, f, z, c }); };
const R = (o, x, y, w, h, c, r = 0) => o.push({ k: 'r', x, y, w, h, c, r });
const L = (o, x1, y1, x2, y2, c, w = .7) => o.push({ k: 'l', x1, y1, x2, y2, c, w });
const P = (o, p, c) => o.push({ k: 'p', p, c });
/** Texte sur plusieurs lignes. y : haut du bloc. Renvoie la hauteur. */
function para(o, x, y, lines, z, lh, c, a, max) { lines.forEach((l, i) => { let cx = x + (a === 'r' ? max - lineW(l, z) : 0); for (const r of l) { if (r.s) o.push({ k: 't', x: cx, y: y + i * lh + z * .95, s: r.s, f: r.f, z, c }); cx += width(r.s, r.f, z); } }); return lines.length * lh; }
export const f1 = (v) => v === null || v === undefined ? 'n.r.' : (Math.round(v * 10) / 10).toString().replace('.', LG.v === 'en' ? '.' : ',');

// GRAPHIQUES : chaque fonction dessine dans la largeur donnée et renvoie sa hauteur.
export const CHARTS = {
  bars(o, x, y, w, d) {
    const lab = 132, val = 34, bw = w - lab - val, rh = 27; const px = (v) => x + lab + (v - 1) / 4 * bw;
    for (let i = 1; i <= 5; i++) { L(o, px(i), y + 14, px(i), y + 18 + d.length * rh, C.line, .6); T(o, px(i), y + 9, String(i), 'mono', 7.5, C.ink2, 'c'); }
    d.forEach((r, i) => { const cy = y + 20 + i * rh; T(o, x, cy + 11, r.n, 'semi', 9.5, C.navy); if (r.v === null) { T(o, x + lab + 4, cy + 11, 'Non évalué', 'reg', 8.5, C.ink2); return; }
      R(o, x + lab, cy + 1, Math.max(2, px(r.v) - x - lab), 14, r.v < 2.5 ? C.navy : C.cobalt);
      ['d', 'm', 'e'].forEach((l, j) => { if (r.lv[l] === null) return; const c = px(r.lv[l]); o.push({ k: 'c', x: c, y: cy + 8, r: 3.4, c: [C.sun, C.white, C.cream][j], s: C.navy, w: 1 }); if (j === 1) o.push({ k: 'c', x: c, y: cy + 8, r: 1.3, c: C.navy }); if (j === 2) L(o, c - 2, cy + 8, c + 2, cy + 8, C.navy, 1.2); });
      T(o, x + w, cy + 12, r.v.toFixed(1).replace('.', LG.v === 'en' ? '.' : ','), 'semi', 11, C.navy, 'r'); });
    const ly = y + 34 + d.length * rh; let lx = w < 400 ? x : x + lab;
    [['Direction', C.sun, 0], ['Management créatif', C.white, 1], ['Exécutants', C.cream, 2]].forEach(([n0, c, j]) => { const n = tt(n0); o.push({ k: 'c', x: lx + 3.4, y: ly - 2.8, r: 3.4, c, s: C.navy, w: 1 }); if (j === 1) o.push({ k: 'c', x: lx + 3.4, y: ly - 2.8, r: 1.3, c: C.navy }); if (j === 2) L(o, lx + 1.4, ly - 2.8, lx + 5.4, ly - 2.8, C.navy, 1.2); T(o, lx + 11, ly, n, 'reg', 8.5, C.ink2); lx += 24 + width(n, 'reg', 8.5); });
    return 40 + d.length * rh;
  },
  lead(o, x, y, w, d) {
    const max = Math.max(1, ...d.map((r) => (r.work || 0) + (r.wait || 0))), lab = 78, bw = w - lab - 96, rh = 25, top = Math.max(...d.map((r) => r.wait || 0));
    d.forEach((r, i) => { const cy = y + i * rh, a = (r.work || 0) / max * bw, b = (r.wait || 0) / max * bw; T(o, x, cy + 12, r.n, 'semi', 9.5, C.navy);
      if (r.work === null && r.wait === null) { T(o, x + lab, cy + 12, 'Non renseigné', 'reg', 8.5, C.ink2); return; }
      if (a) R(o, x + lab, cy + 2, a, 14, C.cobalt); if (b) R(o, x + lab + a + (a ? 1.5 : 0), cy + 2, b, 14, r.wait === top ? C.sun : C.soft);
      T(o, x + lab + a + b + 8, cy + 12.5, `${f1(r.work || 0)} ${LG.v === 'en' ? 'd' : 'j'} + ${f1(r.wait || 0)} ${LG.v === 'en' ? 'd' : 'j'}`, 'mono', 8, C.navy); });
    const ly = y + d.length * rh + 12; let lx = x + lab; [[C.cobalt, 'Travail'], [C.soft, 'Attente'], [C.sun, 'Attente la plus longue']].forEach(([c, n0]) => { const n = tt(n0); R(o, lx, ly - 7, 8, 8, c); T(o, lx + 12, ly, n, 'reg', 8.5, C.ink2); lx += 28 + width(n, 'reg', 8.5); });
    return d.length * rh + 20;
  },
  matrix(o, x, y, w, d) {
    const h = 210, ax = 22, gw = w - ax, gh = h - 24, px = (v) => x + ax + (v - .5) / 5 * gw, py = (v) => y + gh - (v - .5) / 5 * gh;
    R(o, x + ax, y, gw, gh, C.cream); R(o, x + ax, y, px(3.5) - x - ax, py(3.5) - y, C.soft); L(o, px(3.5), y, px(3.5), y + gh, C.white, 1.5); L(o, x + ax, py(3.5), x + ax + gw, py(3.5), C.white, 1.5);
    T(o, x + ax + 8, y + 14, 'À lancer d’abord', 'semi', 8.5, C.deep); T(o, x + w - 8, y + 14, 'Chantier structurant', 'reg', 8.5, C.ink2, 'r'); T(o, x + ax + 8, y + gh - 8, 'Gain rapide', 'reg', 8.5, C.ink2); T(o, x + w - 8, y + gh - 8, 'À différer', 'reg', 8.5, C.ink2, 'r');
    const cell = {}; d.forEach((p) => (cell[p.x + '-' + p.y] ||= []).push(p));
    Object.values(cell).forEach((g) => g.forEach((p, i) => { const n = g.length, bw = 30, col = Math.min(n, 3), cx = px(p.x) + ((i % 3) - (col - 1) / 2) * (bw + 3), cy = py(p.y) + (Math.floor(i / 3)) * 19; const hot = p.y >= 4 && p.x <= 3; R(o, cx - bw / 2, cy - 8, bw, 16, hot ? C.cobalt : C.navy, 3); T(o, cx, cy + 3, p.id, 'mono', 8, C.white, 'c'); }));
    T(o, x + ax, y + h - 8, 'Effort faible', 'reg', 8.5, C.ink2); T(o, x + w, y + h - 8, 'Effort élevé', 'reg', 8.5, C.ink2, 'r'); o.push({ k: 't', x: x + 9, y: y + gh, s: tt('Impact faible'), f: 'reg', z: 8.5, c: C.ink2, rot: 1 }); o.push({ k: 't', x: x + 9, y: y + width(tt('Impact élevé'), 'reg', 8.5), s: tt('Impact élevé'), f: 'reg', z: 8.5, c: C.ink2, rot: 1 });
    return h;
  },
  gantt(o, x, y, w, d) {
    const max = Math.max(30, Math.ceil(Math.max(...d.map((r) => r.b)) / 30) * 30), lab = 40, gw = w - lab, px = (v) => x + lab + v / max * gw, rh = 23, step = max <= 180 ? 30 : max <= 360 ? 60 : 90;
    for (let v = 0; v <= max; v += step) { L(o, px(v), y + 14, px(v), y + 18 + d.length * rh, C.line, .6); T(o, px(v), y + 9, v ? (LG.v === 'en' ? 'D' : 'J') + v : 'Lancement', 'mono', 7.5, C.ink2, v ? (v === max ? 'r' : 'c') : ''); }
    d.forEach((r, i) => { const cy = y + 20 + i * rh, a = px(Math.max(0, r.a - 1)), b = Math.max(3, px(r.b) - a); T(o, x, cy + 11, r.id, 'mono', 8, C.navy); R(o, a, cy, b, 16, i % 2 ? C.navy : C.cobalt, 2);
      let s = clean(r.n); if (width(s, 'semi', 8) < b - 12) T(o, a + 6, cy + 10.8, s, 'semi', 8, C.white); else { const right = x + w - a - b - 8, left = a - x - lab - 8, go = width(s, 'semi', 8) <= right || right >= left, room = go ? right : left; if (width(s, 'semi', 8) > room) { while (s && width(s + '…', 'semi', 8) > room) s = s.slice(0, -1); s = s.trimEnd() + '…'; } if (s.length > 3) R(o, go ? a + b + 3 : a - 9 - width(s, 'semi', 8), cy + 2, width(s, 'semi', 8) + 6, 12, C.white); if (s.length > 3) T(o, go ? a + b + 6 : a - 6, cy + 10.8, s, 'semi', 8, C.navy, go ? '' : 'r'); } });
    return 26 + d.length * rh;
  },
  tree(o, x, y, w, d) { // contrainte à gauche, constats expliqués à droite
    const lw = w * .36, rx = x + w * .44, rw = w * .56, items = d.s.map((r) => ({ ...r, l: wrap(r.n, 'semi', 9.4, rw - 52) })), hs = items.map((r) => r.l.length * 12.6 + 25), tot = hs.reduce((a, b) => a + b + 8, 0) - 8;
    const tl = wrap(d.title, 'semi', 11.4, lw - 24), lh = tl.length * 15 + 36, h = Math.max(tot, lh), ly = y + (h - lh) / 2, mid = x + (lw + w * .44) / 2; let ry = y + (h - tot) / 2; const first = ry + hs[0] / 2;
    R(o, x, ly, lw, lh, C.sun); T(o, x + 12, ly + 18, 'Contrainte prioritaire', 'mono', 7.6, C.navy); para(o, x + 12, ly + 25, tl, 11.4, 15, C.navy); L(o, x + lw, ly + lh / 2, mid, ly + lh / 2, C.navy, 1.1);
    let last = first; items.forEach((r, i) => { const bh = hs[i], cy = ry + bh / 2; L(o, mid, cy, rx, cy, C.navy, 1.1); R(o, rx, ry, rw, bh, r.c === 'cause' ? C.soft : C.cream); if (r.c !== 'cause') o.push({ k: 'b', x: rx, y: ry, w: rw, h: bh, c: C.navy }); T(o, rx + 10, ry + 16, r.id, 'mono', 8, C.cobalt); para(o, rx + 42, ry + 7, r.l, 9.4, 12.6, C.navy); T(o, rx + 42, ry + bh - 8, tt(r.c === 'cause' ? 'Cause probable' : 'Symptôme') + (r.ok ? '' : ', ' + tt('Hypothèse').toLowerCase()), 'reg', 8, C.ink2); last = cy; ry += bh + 8; });
    L(o, mid, Math.min(first, ly + lh / 2), mid, Math.max(last, ly + lh / 2), C.navy, 1.1); return h + 4;
  },
};
/** Un graphique seul, pour les images du DOCX et les écrans. */
export const chartOps = (k, d, w = CW, lang = 'fr') => inLang(lang, () => { const o = [], h = CHARTS[k](o, 0, 0, w, d); return { ops: o, w, h }; });

function measureTable(b) { // hauteurs de lignes
  const z = b.small ? 8.2 : 9.2, lh = z * 1.36, tot = b.cols.reduce((s, c) => s + c.w, 0), ws = b.cols.map((c) => c.w / tot * CW);
  const cell = (c, i, head) => { const x = typeof c === 'object' ? c : { x: c }; return wrap(x.x, head || x.b ? 'semi' : 'reg', head ? 8.2 : z, ws[i] - 12); };
  const head = b.plain ? null : b.cols.map((c, i) => cell(c.h, i, 1));
  return { z, lh, ws, head, hh: head ? Math.max(...head.map((l) => l.length)) * 11 + 10 : 0, rows: b.rows.map((r) => { const c = r.map((v, i) => cell(v, i)); return { c, h: Math.max(...c.map((l) => l.length)) * lh + 9 }; }) };
}
const tableTop = (b) => { const m = measureTable(b); return m.hh + m.rows.slice(0, 2).reduce((a, r) => a + r.h, 0) + 26; };
/** opt : { client, mark, lang, foot, imgs:{src:{w,h}}, logo } */
export const layout = (secs, opt = {}) => inLang(opt.lang, () => run_(secs, opt));
function run_(secs, opt) {
  const pages = [], toc = []; let o, y, title = '';
  const page = (kind) => { o = []; pages.push({ ops: o, kind, title }); y = TOP; };
  const need = (h) => { if (y + h > BOT && y > TOP + 1) page('body'); };
  const run = {
    h(b, nx) { const l = wrap(b.x, 'semi', 13, CW), h = l.length * 17; need(h + 14 + (nx?.t === 'chart' ? Math.min(280, CHARTS[nx.k]([], 0, 0, CW, nx.d)) : nx?.t === 'table' ? tableTop(nx) : 34)); if (y > TOP + 1) y += 12; para(o, MX, y, l, 13, 17, C.cobalt); y += h + 6; },
    p(b) { text(b.x, MX, CW, 10.4, 15.6); y += 8; },
    note(b) { text(b.x, MX, CW, 8.4, 12, C.ink2); y += 8; },
    ul(b) { for (const i of b.items) { need(16); R(o, MX + 1, y + 5, 5, 5, C.cobalt); text(i, MX + 16, CW - 16, 10.4, 15.2); y += 4; } y += 6; },
    kpis(b) { need(76); const w = (CW - 3 * 8) / 4; b.items.forEach(([v, n], i) => { const x = MX + i * (w + 8); R(o, x, y, w, 66, i ? C.cream : C.cobalt); T(o, x + 10, y + 30, v, 'disp', 20, i ? C.navy : C.white); para(o, x + 10, y + 39, wrap(tt(n), 'reg', 8, w - 16), 8, 10, i ? C.ink2 : C.white); }); y += 82; },
    callout(b) { const tl = wrap(b.title, 'semi', 15, CW - 36), xl = b.x ? wrap(b.x, 'reg', 9.6, CW - 36) : [], h = 38 + tl.length * 19 + (xl.length ? xl.length * 13.6 + 6 : 0) + 8; need(h + 12); R(o, MX, y, CW, h, C.sun); T(o, MX + 18, y + 22, b.tag, 'mono', 8.6, C.navy); para(o, MX + 18, y + 32, tl, 15, 19, C.navy); if (xl.length) para(o, MX + 18, y + 38 + tl.length * 19, xl, 9.6, 13.6, C.navy); y += h + 16; },
    table(b) {
      const m = measureTable(b); let first = true;
      const head = () => { if (!m.head) return; R(o, MX, y, CW, m.hh, C.navy); let x = MX; m.head.forEach((l, i) => { para(o, b.grid && i ? x + m.ws[i] / 2 - lineW(l[0], 8.2) / 2 : x + 6, y + 5, l, 8.2, 11, C.white, b.cols[i].a, m.ws[i] - 12); x += m.ws[i]; }); y += m.hh; };
      need(m.hh + (m.rows[0]?.h || 0) + 4); head();
      m.rows.forEach((r, n) => { if (b.grid) r.h = Math.max(r.h, 24); if (b.tall) r.h = Math.max(r.h, 28 * b.tall); if (y + r.h > BOT && !first) { page('body'); head(); } first = false; if (n % 2 && !b.plain) R(o, MX, y, CW, r.h, C.cream); let x = MX; r.c.forEach((l, i) => { para(o, x + 6, y + 4, l, m.z, m.lh, b.plain && !i ? C.ink2 : C.navy, b.cols[i].a, m.ws[i] - 12); if (b.grid && i) R(o, x + m.ws[i] / 2 - 5.5, y + r.h / 2 - 5.5, 11, 11, C.white, 2), o.push({ k: 'b', x: x + m.ws[i] / 2 - 5.5, y: y + r.h / 2 - 5.5, w: 11, h: 11, c: C.navy }); x += m.ws[i]; }); y += r.h; L(o, MX, y, MX + CW, y, C.line, .6); }); y += 14;
    },
    card(b) {
      const tl = wrap(b.title, 'semi', 11.4, CW - 150), xl = b.x ? wrap(b.x, 'reg', 9.6, CW - 24) : [], fw = (CW - 24) / b.facts.length, fl = b.facts.map(([k, v]) => wrap(v, 'reg', 8.6, fw - 10));
      const hT = Math.max(1, tl.length) * 15 + 18, hX = xl.length ? xl.length * 13.4 + 6 : 0, hF = 15 + Math.max(...fl.map((l) => l.length)) * 11.4 + 10, h = hT + hX + hF; need(Math.min(h, BOT - TOP) + 4);
      const bg = { cobalt: C.cobalt, cream: C.white, sun: C.sun }[b.tag[1]], y0 = y; R(o, MX, y, CW, h, C.cream); 
      T(o, MX + 12, y + 20, b.ref, 'mono', 9, C.cobalt); para(o, MX + 48, y + 9, tl, 11.4, 15, C.navy);
      const tw = width(b.tag[0], 'semi', 8.2) + 14; R(o, MX + CW - tw - 10, y + 9, tw, 16, bg, 2); if (b.tag[1] === 'cream') o.push({ k: 'b', x: MX + CW - tw - 10, y: y + 9, w: tw, h: 16, c: C.navy }); T(o, MX + CW - tw - 3, y + 20, b.tag[0], 'semi', 8.2, b.tag[1] === 'cobalt' ? C.white : C.navy);
      if (xl.length) para(o, MX + 12, y + hT, xl, 9.6, 13.4, C.navy); L(o, MX + 12, y + hT + hX, MX + CW - 12, y + hT + hX, C.line, .7);
      b.facts.forEach(([k], i) => { const x = MX + 12 + i * fw; T(o, x, y + hT + hX + 13, k, 'reg', 7.8, C.ink2); para(o, x, y + hT + hX + 17, fl[i], 8.6, 11.4, C.navy); }); y = y0 + h + 9;
    },
    chart(b) { const h = CHARTS[b.k]([], 0, 0, CW, b.d); need(h + 6); CHARTS[b.k](o, MX, y + 4, CW, b.d); y += h + 20; },
    img(b) { const i = opt.imgs?.[b.src]; if (!i) return; const s = Math.min(CW / i.w, 330 / i.h, 1.2), w = i.w * s, h = i.h * s; need(h + 28); o.push({ k: 'i', src: b.src, x: MX, y, w, h }); y += h + 6; text(b.cap, MX, CW, 8.4, 12, C.ink2); y += 12; },
    sign(b) { need(120); y += 14; const w = (CW - 24) / 2; [['Pour MAIORIS', b.lead], ['Pour le client', b.client]].forEach(([k, v], i) => { const x = MX + i * (w + 24); T(o, x, y + 10, k, 'semi', 9.6, C.navy); T(o, x, y + 25, v, 'reg', 9.6, C.ink2); L(o, x, y + 78, x + w, y + 78, C.navy, .8); T(o, x, y + 91, 'Date et signature', 'reg', 8.2, C.ink2); }); y += 104; },
  };
  function text(x, px, w, z, lh, c = C.navy) { for (const l of wrap(x, 'reg', z, w)) { if (y + lh > BOT) page('body'); para(o, px, y, [l], z, lh, c); y += lh; } }

  for (const s of secs) {
    title = s.title;
    if (s.key === 'cover') { page('cover'); cover(o, s.cover, opt); if (secs.length > 1) { title = 'Sommaire'; page('toc'); pages.at(-1).toc = 1; } continue; }
    page('open'); toc.push([s.title, pages.length]);
    const tl = wrap(s.title, 'disp', 27, CW - 40), bh = 92 + tl.length * 31; R(o, 0, 0, W, bh, C.cobalt); P(o, [[W - 118, 0], [W - 72, 26], [W - 72, bh], [W - 118, bh]], C.deep); P(o, [[W - 60, 33], [W, 67], [W, bh], [W - 60, bh]], C.deep);
    para(o, MX, bh - 24 - tl.length * 31, tl, 27, 31, C.white); y = bh + 26;
    s.blocks.forEach((b, i) => run[b.t]?.(b, s.blocks[i + 1]));
  }
  const tp = pages.find((p) => p.toc);
  if (tp) { o = tp.ops; R(o, 0, 0, W, 190, C.navy); T(o, MX, 128, 'Sommaire', 'disp', 34, C.white); T(o, MX, 152, clean(opt.client || ''), 'reg', 12, C.white); let ty = 236; toc.forEach(([n, p]) => { T(o, MX, ty, n, 'semi', 12.5, C.navy); T(o, MX + CW, ty, String(p), 'mono', 11, C.cobalt, 'r'); L(o, MX, ty + 13, MX + CW, ty + 13, C.line, .7); o.push({ k: 'a', x: MX, y: ty - 18, w: CW, h: 32, p }); ty += 39; }); }
  pages.forEach((p, i) => { if (p.kind === 'cover') return; const q = p.ops, light = p.kind !== 'body';
    if (!light) { T(q, MX, 42, 'MAIORIS', 'disp', 9.5, C.cobalt); T(q, MX + CW, 42, p.title, 'reg', 8.4, C.ink2, 'r'); L(q, MX, 54, MX + CW, 54, C.line, .7); } else T(q, MX, 38, 'MAIORIS', 'disp', 9.5, C.white);
    if (opt.mark) { const w = width(tt(opt.mark), 'semi', 7.8) + 16, x = W / 2 - w / 2; R(q, x, 27, w, 17, C.sun, 2); T(q, W / 2, 38.4, opt.mark, 'semi', 7.8, C.navy, 'c'); }
    L(q, MX, H - 42, MX + CW, H - 42, C.line, .7); T(q, MX, H - 28, `Creative Audit™, ${clean(opt.client || tt('client non renseigné'))}`, 'reg', 8, C.ink2); T(q, W / 2 + 60, H - 28, 'Confidentiel', 'reg', 8, C.ink2, 'c'); T(q, MX + CW, H - 28, `${i + 1} / ${pages.length}`, 'mono', 8, C.navy, 'r'); });
  return { pages, toc };
}
function cover(o, d, opt) {
  R(o, 0, 0, W, H, C.cobalt); // panneaux convergents
  P(o, [[318, 150], [404, 200], [404, 642], [318, 642]], C.deep); P(o, [[420, 209], [500, 255], [500, 642], [420, 642]], C.deep); P(o, [[516, 264], [W, 310], [W, 642], [516, 642]], C.deep);
  if (opt.logo) o.push({ k: 'i', src: 'logo', x: 34, y: 32, w: 118, h: 118 }); else T(o, MX, 80, 'MAIORIS', 'disp', 22, C.white);
  T(o, W - MX, 74, 'Confidentiel', 'mono', 9.5, C.white, 'r');
  T(o, MX, 262, d.product, 'disp', 50, C.white);
  const n = clean(d.client || tt('Client non renseigné')); let z = 30, l = wrap(n, 'semi', z, CW); while ((l.length > 2 || l.some((q) => lineW(q, z) > CW)) && z > 18) l = wrap(n, 'semi', --z, CW);
  R(o, MX, 290, 64, 7, C.sun); para(o, MX, 318, l, z, z * 1.18, C.white);
  const sub = wrap(d.sub || '', 'reg', 13, 330).slice(0, 9); para(o, MX, 330 + l.length * z * 1.18, sub, 13, 19, C.white);
  R(o, 0, 642, W, H - 642, C.navy); const f = [['Date du rapport', d.date ? dateLong(d.date) : 'Non renseignée'], ['Référence', d.ref || 'Non renseignée'], ['Version', d.version || 'Non renseignée'], ['Consultant responsable', d.lead || 'Non renseigné']];
  f.forEach(([k, v], i) => { const x = MX + (i % 2) * (CW / 2 + 6), y = 686 + (i >> 1) * 52; T(o, x, y, k, 'reg', 8.8, C.soft); para(o, x, y + 5, wrap(tt(v), 'semi', 12, CW / 2 - 14).slice(0, 2), 12, 15, C.white); });
  T(o, MX, H - 30, 'Creative Leadership. Intelligent Systems. Measurable Performance.', 'reg', 9, C.soft);
  if (opt.mark) { const w = width(tt(opt.mark), 'semi', 9) + 20; R(o, W - MX - w, 86, w, 21, C.sun, 2); T(o, W - MX - w / 2, 100, opt.mark, 'semi', 9, C.navy, 'c'); }
}
const dateLong = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d).toLocaleDateString(LG.v === 'en' ? 'en-GB' : 'fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }); };
const esc = (s) => String(s).replace(/[&<>"']/g, (c) => '&#' + c.charCodeAt(0) + ';');
export const FONT = { reg: 'MRG', semi: 'MSB', mono: 'MMO', disp: 'MDI' };
export function svg(p, urls = {}, label = 'Page') {
  const n = (v) => Math.round(v * 100) / 100;
  return `<svg viewBox="0 0 ${W} ${H}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${esc(label)}"><rect width="${W}" height="${H}" fill="#fff"/>${p.ops.map((q) => q.k === 't' ? `<text xml:space="preserve" x="${n(q.x)}" y="${n(q.y)}" font-family="${FONT[q.f]}" font-size="${q.z}" fill="${q.c}"${q.rot ? ` transform="rotate(-90 ${n(q.x)} ${n(q.y)})"` : ''}>${esc(q.s)}</text>` : q.k === 'r' ? `<rect x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}" rx="${q.r}" fill="${q.c}"/>` : q.k === 'b' ? `<rect x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}" rx="2" fill="none" stroke="${q.c}" stroke-width=".8"/>` : q.k === 'l' ? `<line x1="${n(q.x1)}" y1="${n(q.y1)}" x2="${n(q.x2)}" y2="${n(q.y2)}" stroke="${q.c}" stroke-width="${q.w}"/>` : q.k === 'p' ? `<polygon points="${q.p.map((a) => a.map(n).join()).join(' ')}" fill="${q.c}"/>` : q.k === 'c' ? `<circle cx="${n(q.x)}" cy="${n(q.y)}" r="${q.r}" fill="${q.c}"${q.s ? ` stroke="${q.s}" stroke-width="${q.w}"` : ''}/>` : q.k === 'i' && urls[q.src] ? `<image href="${esc(urls[q.src])}" x="${n(q.x)}" y="${n(q.y)}" width="${n(q.w)}" height="${n(q.h)}"/>` : '').join('')}</svg>`;
}
