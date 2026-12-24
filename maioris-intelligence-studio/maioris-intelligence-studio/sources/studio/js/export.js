// EXPORTS : PDF vectoriel (jsPDF) et DOCX modifiable (docx). Bibliothèques chargées au premier export.
import { layout, chartOps, W, H, C, FONT, clean, svg } from './layout.js';
import { hash } from './engine.js';
import { tt } from './i18n.js';
const LIB = { jspdf: 'lib/jspdf-4.2.0.js', docx: 'lib/docx-9.5.1.js' };
const load = (k) => window[k] ? Promise.resolve(window[k]) : new Promise((ok, no) => { const s = document.createElement('script'); s.src = LIB[k]; s.onload = () => window[k] ? ok(window[k]) : no(Error(k)); s.onerror = () => no(Error('Bibliothèque d’export inaccessible. Vérifiez la connexion.')); document.head.append(s); });
const LOGO = 'assets/maioris-logo.png';
const bin = async (u) => { if (window.EMBED[u]) return Uint8Array.from(atob(window.EMBED[u]), (c) => c.charCodeAt(0)); const r = await fetch(u); if (!r.ok) throw Error('Fichier introuvable : ' + u); return new Uint8Array(await r.arrayBuffer()); };
const b64 = (a) => { let s = ''; for (let i = 0; i < a.length; i += 8192) s += String.fromCharCode(...a.subarray(i, i + 8192)); return btoa(s); };
const cache = {};
/** Images : converties en JPEG, 1600 px au plus, pour un fichier léger. */
async function image(src) {
  return cache[src] ||= (async () => { const im = new Image(); im.src = src === 'logo' ? 'data:image/png;base64,' + window.EMBED[LOGO] : LOCAL.url(src); await im.decode(); const k = Math.min(1, 1600 / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = im.naturalWidth * k; c.height = im.naturalHeight * k; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); return { w: c.width, h: c.height, url: src === 'logo' ? c.toDataURL('image/png') : c.toDataURL('image/jpeg', .88), png: src === 'logo' }; })().catch(() => { delete cache[src]; return null; });
}
export async function images(secs) { const o = {}; for (const s of ['logo', ...secs.flatMap((x) => x.blocks).filter((b) => b.t === 'img').map((b) => b.src)]) { const i = await image(s); if (i) o[s] = i; } return o; }
export async function pagesFor(secs, opt) { const imgs = await images(secs); return { ...layout(secs, { ...opt, imgs, logo: !!imgs.logo }), imgs }; }
export async function preview(secs, opt) { const r = await pagesFor(secs, opt), u = Object.fromEntries(Object.entries(r.imgs).map(([k, v]) => [k, v.url])); return r.pages.map((p, i) => svg(p, u, `Page ${i + 1}, ${p.title}`)); }

export async function pdf(secs, opt) {
  const [{ jsPDF }, r, ...fonts] = await Promise.all([load('jspdf'), pagesFor(secs, opt), ...['reg', 'semi', 'mono', 'disp'].map((f) => bin(`fonts/${f}.ttf`))]);
  const d = new jsPDF({ unit: 'pt', format: 'a4', compress: true });
  ['reg', 'semi', 'mono', 'disp'].forEach((f, i) => { d.addFileToVFS(f + '.ttf', b64(fonts[i])); d.addFont(f + '.ttf', FONT[f], 'normal'); });
  d.setProperties({ title: `Creative Audit, ${opt.client || ''}`, author: 'MAIORIS Group', subject: opt.mark || 'Rapport validé', creator: 'MAIORIS Intelligence Studio' }); d.setLanguage(opt.lang === 'en' ? 'en-GB' : 'fr-FR');
  r.pages.forEach((p, i) => { if (i) d.addPage(); for (const q of p.ops) {
    if (q.k === 't') { d.setFont(FONT[q.f], 'normal'); d.setFontSize(q.z); d.setTextColor(q.c); d.text(q.s, q.x, q.y, q.rot ? { angle: 90 } : undefined); }
    else if (q.k === 'r') { d.setFillColor(q.c); q.r ? d.roundedRect(q.x, q.y, q.w, q.h, q.r, q.r, 'F') : d.rect(q.x, q.y, q.w, q.h, 'F'); }
    else if (q.k === 'b') { d.setDrawColor(q.c); d.setLineWidth(.8); d.roundedRect(q.x, q.y, q.w, q.h, 2, 2, 'S'); }
    else if (q.k === 'l') { d.setDrawColor(q.c); d.setLineWidth(q.w); d.line(q.x1, q.y1, q.x2, q.y2); }
    else if (q.k === 'p') { d.setFillColor(q.c); const [a, ...b] = q.p; d.lines(b.map((v, j) => [v[0] - q.p[j][0], v[1] - q.p[j][1]]), a[0], a[1], [1, 1], 'F', true); }
    else if (q.k === 'c') { d.setFillColor(q.c); if (q.s) { d.setDrawColor(q.s); d.setLineWidth(q.w); } d.circle(q.x, q.y, q.r, q.s ? 'FD' : 'F'); }
    else if (q.k === 'i' && r.imgs[q.src]) d.addImage(r.imgs[q.src].url, r.imgs[q.src].png ? 'PNG' : 'JPEG', q.x, q.y, q.w, q.h, q.src, 'FAST');
    else if (q.k === 'a') d.link(q.x, q.y, q.w, q.h, { pageNumber: q.p });
  } });
  r.toc.forEach(([n, p]) => d.outline.add(null, clean(n), { pageNumber: p }));
  return d.output('blob');
}

async function chartPng(k, data, lang) {
  await Promise.all(Object.values(FONT).map((f) => document.fonts.load('10px ' + f)));
  const { ops, w, h } = chartOps(k, data, undefined, lang), z = 3, c = document.createElement('canvas'); c.width = w * z; c.height = (h + 4) * z; const g = c.getContext('2d'); g.scale(z, z); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h + 4); g.translate(0, 2); g.fontKerning = 'none';
  for (const q of ops) { if (q.k === 't') { g.font = `${q.z}px ${FONT[q.f]}`; g.fillStyle = q.c; g.save(); g.translate(q.x, q.y); if (q.rot) g.rotate(-Math.PI / 2); g.fillText(q.s, 0, 0); g.restore(); } else if (q.k === 'r') { g.fillStyle = q.c; g.beginPath(); g.roundRect(q.x, q.y, q.w, q.h, q.r); g.fill(); } else if (q.k === 'b') { g.strokeStyle = q.c; g.lineWidth = .8; g.strokeRect(q.x, q.y, q.w, q.h); } else if (q.k === 'l') { g.strokeStyle = q.c; g.lineWidth = q.w; g.beginPath(); g.moveTo(q.x1, q.y1); g.lineTo(q.x2, q.y2); g.stroke(); } else if (q.k === 'c') { g.beginPath(); g.arc(q.x, q.y, q.r, 0, 7); g.fillStyle = q.c; g.fill(); if (q.s) { g.strokeStyle = q.s; g.lineWidth = q.w; g.stroke(); } } }
  const b = await new Promise((ok) => c.toBlob(ok, 'image/png')); return { data: new Uint8Array(await b.arrayBuffer()), w, h: h + 4 };
}
export async function docx(secs, opt) {
  const en = (x) => tt(x, opt.lang), mk = opt.mark && en(opt.mark), D = await load('docx'), imgs = await images(secs), hx = (c) => c.slice(1), TW = 9740;
  const none = { style: D.BorderStyle.NONE, size: 0, color: 'FFFFFF' }, nob = { top: none, bottom: none, left: none, right: none, insideHorizontal: none, insideVertical: none };
  const rule = { ...nob, bottom: { style: D.BorderStyle.SINGLE, size: 4, color: hx(C.line) }, insideHorizontal: { style: D.BorderStyle.SINGLE, size: 4, color: hx(C.line) } };
  const runs = (x, o = {}) => clean(x).split('**').map((t, i) => t && new D.TextRun({ text: t, bold: !!(i % 2) || o.bold, color: o.color, size: o.size, font: o.font })).filter(Boolean);
  const para = (x, o = {}) => new D.Paragraph({ children: runs(x, o), spacing: { after: 120, ...o.spacing }, alignment: o.a === 'r' ? D.AlignmentType.RIGHT : undefined, keepNext: o.keepNext, style: o.style });
  const cell = (ch, w, o = {}) => new D.TableCell({ children: ch, width: { size: w, type: D.WidthType.DXA }, shading: o.fill ? { type: D.ShadingType.CLEAR, color: 'auto', fill: hx(o.fill) } : undefined, margins: { top: 60, bottom: 60, left: 110, right: 110, ...o.m }, columnSpan: o.span, verticalAlign: o.v });
  const shot = (i, max = 487) => { const k = Math.min(1, max / i.w); return new D.ImageRun({ type: i.type || 'png', data: i.data, transformation: { width: i.w * k * 96 / 72, height: i.h * k * 96 / 72 }, altText: { name: i.alt || 'Graphique', description: i.alt || 'Graphique', title: i.alt || 'Graphique' } }); };
  const raw = (u) => Uint8Array.from(atob(u.split(',')[1]), (c) => c.charCodeAt(0));
  const box = (children, fill) => new D.Table({ width: { size: TW, type: D.WidthType.DXA }, columnWidths: [TW], borders: nob, rows: [new D.TableRow({ cantSplit: true, children: [cell(children, TW, { fill, m: { top: 160, bottom: 160, left: 240, right: 240 } })] })] });
  const gap = () => new D.Paragraph({ children: [new D.TextRun({ text: '', size: 10 })], spacing: { after: 0, line: 200, lineRule: 'exact' } });
  const table = (b) => { const tot = b.cols.reduce((s, c) => s + c.w, 0), ws = b.cols.map((c) => Math.round(c.w / tot * TW)), z = b.small ? 16 : 18;
    return new D.Table({ width: { size: TW, type: D.WidthType.DXA }, columnWidths: ws, layout: D.TableLayoutType.FIXED, borders: rule, rows: [...(b.plain ? [] : [new D.TableRow({ tableHeader: true, cantSplit: true, children: b.cols.map((c, i) => cell([para(c.h, { size: 16, bold: true, color: 'FFFFFF', a: c.a, spacing: { after: 0 }, keepNext: true })], ws[i], { fill: C.navy })) })]), ...b.rows.map((r, n) => new D.TableRow({ cantSplit: true, ...(b.tall ? { height: { value: 480 * b.tall, rule: D.HeightRule.ATLEAST } } : {}), children: r.map((v, i) => { const x = typeof v === 'object' ? v : { x: v }; return cell([para(b.grid && i ? '[  ]' : x.x, { size: z, bold: !!x.b && !b.plain, color: b.plain && !i ? hx(C.ink2) : undefined, a: b.cols[i].a, spacing: { after: 0 }, keepNext: b.rows.length <= 12 && n < b.rows.length - 1 })], ws[i], { fill: n % 2 && !b.plain ? C.cream : null }); }) }))] }); };
  const out = [];
  const add = { h: (b) => [new D.Paragraph({ heading: D.HeadingLevel.HEADING_2, children: runs(b.x) })], p: (b) => [para(b.x)], note: (b) => [para(b.x, { size: 16, color: hx(C.ink2) })], ul: (b) => b.items.map((i) => new D.Paragraph({ numbering: { reference: 'puces', level: 0 }, children: runs(i), spacing: { after: 70 } })),
    kpis: (b) => [new D.Table({ width: { size: TW, type: D.WidthType.DXA }, columnWidths: b.items.map(() => TW / 4), borders: nob, rows: [new D.TableRow({ cantSplit: true, children: b.items.map(([v, n], i) => cell([para(v, { size: 40, bold: true, font: 'Archivo', color: i ? undefined : 'FFFFFF', spacing: { after: 40 } }), para(n, { size: 16, color: i ? hx(C.ink2) : 'FFFFFF', spacing: { after: 0 } })], TW / 4, { fill: i ? C.cream : C.cobalt, m: { top: 140, bottom: 140 } })) })] }), gap()],
    callout: (b) => [box([para(b.tag, { size: 17, font: 'Geist Mono', spacing: { after: 60 } }), para(b.title, { size: 29, bold: true, spacing: { after: b.x ? 80 : 0 } }), ...(b.x ? [para(b.x, { size: 19, spacing: { after: 0 } })] : [])], C.sun), gap()], table: (b) => [table(b), gap()],
    card: (b) => { const n = b.facts.length, w = Math.floor(TW / n), fill = { cobalt: C.cobalt, cream: C.white, sun: C.sun }[b.tag[1]], k = { keepNext: true };
      return [new D.Table({ width: { size: w * n, type: D.WidthType.DXA }, columnWidths: b.facts.map(() => w), layout: D.TableLayoutType.FIXED, borders: { ...nob, bottom: rule.bottom }, rows: [
        new D.TableRow({ cantSplit: true, children: [cell([para(`${b.ref}  ${b.title}`, { size: 22, bold: true, spacing: { after: 0 }, ...k })], w * (n - 1), { fill: C.cream, span: n - 1 }), cell([new D.Paragraph({ alignment: D.AlignmentType.CENTER, ...k, children: runs(en(b.tag[0]), { size: 17, bold: true, color: b.tag[1] === 'cobalt' ? 'FFFFFF' : hx(C.navy) }) })], w, { fill, v: D.VerticalAlign.CENTER })] }),
        ...(b.x ? [new D.TableRow({ cantSplit: true, children: [cell([para(b.x, { spacing: { after: 0 }, ...k })], w * n, { span: n })] })] : []),
        new D.TableRow({ cantSplit: true, children: b.facts.map(([q, v]) => cell([para(q, { size: 15, color: hx(C.ink2), spacing: { after: 20 } }), para(v, { size: 17, spacing: { after: 0 } })], w)) })] }), gap()]; },
    chart: async (b) => { const names = { bars: 'Scores par dimension', lead: 'Délais par étape', matrix: 'Matrice impact et effort', gantt: 'Calendrier des actions', tree: 'Arbre des causes' }; return [new D.Paragraph({ children: [shot({ ...await chartPng(b.k, b.d, opt.lang), alt: en(names[b.k]) })], spacing: { before: 80, after: 160 } })]; },
    img: (b) => imgs[b.src] ? [new D.Paragraph({ keepNext: true, children: [shot({ data: raw(imgs[b.src].url), w: imgs[b.src].w, h: imgs[b.src].h, type: 'jpg', alt: b.cap }, Math.min(420, 330 * imgs[b.src].w / imgs[b.src].h))] }), para(b.cap, { size: 16, color: hx(C.ink2) })] : [],
    sign: (b) => [gap(), new D.Table({ width: { size: TW, type: D.WidthType.DXA }, columnWidths: [TW / 2, TW / 2], borders: nob, rows: [new D.TableRow({ cantSplit: true, children: [[en('Pour MAIORIS'), b.lead], [en('Pour le client'), b.client]].map(([k, v]) => cell([para(k, { bold: true }), para(v, { color: hx(C.ink2) }), gap(), gap(), para(en('Date et signature') + ' : ______________________', { size: 17 })], TW / 2)) })] })] };
  const cov = secs.find((s) => s.key === 'cover')?.cover, body = secs.filter((s) => s.key !== 'cover');
  for (const [i, s] of body.entries()) { out.push(new D.Paragraph({ heading: D.HeadingLevel.HEADING_1, pageBreakBefore: !!cov || i > 0, children: [new D.Bookmark({ id: 's_' + s.key, children: runs(s.title) })] })); for (const b of s.blocks) if (add[b.t]) out.push(...await add[b.t](b)); }
  const A4 = { width: 11906, height: 16838 }, w = (x, o) => para(x, { color: 'FFFFFF', ...o });
  const coverKids = [...(imgs.logo ? [new D.Paragraph({ children: [shot({ data: raw(imgs.logo.url), w: 118, h: 118, alt: 'Logo MAIORIS' })], spacing: { after: 1300 } })] : [w('MAIORIS', { size: 44, bold: true, font: 'Archivo' })]), ...(mk ? [w(mk, { size: 20, bold: true, color: hx(C.sun) })] : []), w(cov?.product || '', { size: 92, bold: true, font: 'Archivo', spacing: { after: 240 } }), w(cov?.client || en('Client non renseigné'), { size: 52, bold: true, spacing: { after: 240 } }), ...(cov?.sub ? [w(cov.sub, { size: 25 })] : []), new D.Paragraph({ children: [], spacing: { after: 1200 } }), ...[['Date du rapport', cov?.date ? cov.date.split('-').reverse().join('/') : en('Non renseignée')], ['Référence', cov?.ref || en('Non renseignée')], ['Version', cov?.version || en('Non renseignée')], ['Consultant responsable', cov?.lead || en('Non renseigné')]].map(([k, v]) => w(`${en(k)} : **${v}**`, { size: 20, spacing: { after: 60 } })), w(en('Confidentiel'), { size: 18, font: 'Geist Mono', spacing: { before: 200 } })];
  const doc = new D.Document({ creator: 'MAIORIS Group', title: `Creative Audit, ${clean(opt.client)}`, description: mk || en('Rapport validé'),
    styles: { default: { document: { run: { font: 'Geist', size: 21, color: hx(C.navy), language: { value: opt.lang === 'en' ? 'en-GB' : 'fr-FR' } }, paragraph: { spacing: { line: 288, lineRule: 'auto' } } }, heading1: { run: { font: 'Archivo', size: 52, bold: true, color: hx(C.cobalt) }, paragraph: { spacing: { before: 0, after: 280, line: 260, lineRule: 'auto' } } }, heading2: { run: { font: 'Geist', size: 27, bold: true, color: hx(C.cobalt) }, paragraph: { spacing: { before: 280, after: 120 }, keepNext: true } } } },
    numbering: { config: [{ reference: 'puces', levels: [{ level: 0, format: D.LevelFormat.BULLET, text: '•', style: { run: { color: hx(C.cobalt) }, paragraph: { indent: { left: 340, hanging: 240 } } } }] }] },
    sections: [...(cov ? [{ properties: { page: { size: A4, margin: { top: 0, bottom: 0, left: 0, right: 0, header: 0, footer: 0 } } }, children: [new D.Table({ width: { size: 11906, type: D.WidthType.DXA }, columnWidths: [11906], layout: D.TableLayoutType.FIXED, borders: nob, rows: [new D.TableRow({ height: { value: 16700, rule: D.HeightRule.EXACT }, children: [cell(coverKids, 11906, { fill: C.cobalt, m: { top: 900, bottom: 500, left: 1080, right: 1080 } })] })] }), new D.Paragraph({ children: [], spacing: { after: 0, line: 20, lineRule: 'exact' } })] }] : []),
      { properties: { page: { size: A4, margin: { top: 1300, bottom: 1100, left: 1080, right: 1080 }, pageNumbers: { start: cov ? 2 : 1 } } },
        headers: { default: new D.Header({ children: [new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: TW }], children: [new D.TextRun({ text: 'MAIORIS', bold: true, font: 'Archivo', size: 19, color: hx(C.cobalt) }), new D.TextRun({ text: '\t' + (mk || en('Confidentiel')), size: 16, bold: !!opt.mark, color: hx(C.ink2) })] })] }) },
        footers: { default: new D.Footer({ children: [new D.Paragraph({ tabStops: [{ type: D.TabStopType.RIGHT, position: TW }], children: [new D.TextRun({ text: `Creative Audit™, ${clean(opt.client)}\t`, size: 16, color: hx(C.ink2) }), new D.TextRun({ children: [D.PageNumber.CURRENT], size: 16 })] })] }) },
        children: [...(cov ? [new D.Paragraph({ children: runs(en('Sommaire'), { font: 'Archivo', size: 52, bold: true, color: hx(C.cobalt) }), spacing: { after: 280 } }), ...body.map((s) => new D.Paragraph({ spacing: { after: 130 }, children: [new D.InternalHyperlink({ anchor: 's_' + s.key, children: [new D.TextRun({ text: s.title, bold: true, size: 24, color: hx(C.navy) })] })] }))] : []), ...out] }] });
  return D.Packer.toBlob(doc);
}
export const previewKey = (secs, opt) => hash([secs.map((s) => s.hash), opt]);
