// COMPOSITION : transforme un dossier en 12 sections faites de blocs. Utilisé par l'aperçu, le PDF et le DOCX.
// Aucune donnée n'est inventée : un champ vide donne « non renseigné ».
import { say, inline } from './lists.js';
import { SECTIONS, SCALE, LEVELS, F_CLASS, PRODUCT, CHECKS, DIMS, OPEN, OPEN_EN } from './config.js';
import { scoring, leadTime, proven, evOf, rankConstraints, constraintEval, priority, controls, recoClass, rankRecos, dimOf, maturity, fr, sc, num, dateFr, money, hash, rework, peopleCount, addDays, qOf, detail, survey } from './engine.js';
import { L, tt, walk, inLang } from './i18n.js';

const nr = 'Non renseigné', or = (v) => (v ?? '') === '' ? nr : String(v);
const pl = (n, one, many) => `${n} ${n > 1 || (L.v === 'en' && n === 0) ? many : one}`;
const low = (s) => /^\p{Lu}(\p{Ll}|[ ’'])/u.test(s) ? s.charAt(0).toLowerCase() + s.slice(1) : s;
const list = (a) => a.length < 2 ? (a[0] || '') : a.slice(0, -1).join(', ') + (L.v === 'en' ? ' and ' : ' et ') + a.at(-1);
const pct = (v) => v === null ? 'n.r.' : Math.round(v * 100) + (L.v === 'en' ? '%' : '\u00a0%');
const TAG = { proof: ['Preuve', 'cobalt'], hyp: ['Hypothèse', 'cream'], reco: ['Recommandation', 'sun'] };

/** Texte simple vers blocs : paragraphes, listes « - », intertitres « ## ». Le gras s'écrit **ainsi**. */
export function parse(text) {
  const out = []; let ul = null;
  for (const raw of (text || '').split('\n')) {
    const l = raw.trim();
    if (/^[-•] /.test(l)) { (ul ||= (out.push({ t: 'ul', items: [] }), out.at(-1))).items.push(l.slice(2)); continue; }
    ul = null; if (!l) continue;
    out.push(l.startsWith('## ') ? { t: 'h', x: l.slice(3) } : { t: 'p', x: l });
  }
  return out;
}

const T = {
  cover: (P) => P.meta.mission.objective ? P.meta.mission.objective : '',
  summary(P, s, pr) {
    const o = [], c = P.meta.client.name || 'l’organisation';
    if (s.index !== null) o.push(`Pour ${c}, l’indice de maturité créative atteint **${s.index} sur 100**, sur ${pl(s.evaluated, 'dimension évaluée', 'dimensions évaluées')}.${s.ranked.length > 1 ? ` Le point le plus fragile est « ${s.ranked[0].n} » (${sc(s.ranked[0].final)} sur 5). Le plus solide est « ${s.ranked.at(-1).n} » (${sc(s.ranked.at(-1).final)} sur 5).` : ''}`);
    else o.push('Le niveau de maturité n’est pas encore calculé : les questionnaires sont incomplets.');
    if (pr) o.push(`La contrainte prioritaire retenue est la suivante : **${low(pr.k.title)}**. ${pr.k.desc || ''}`.trim());
    const r = rankRecos(P).slice(0, 3); if (r.length) o.push(`${r.length > 1 ? 'Les premières actions recommandées sont' : 'La première action recommandée est'} :`, ...r.map((x) => `- **${x.id}** ${x.title}`));
    return o.join('\n\n').replace(/\n\n- /g, '\n- ');
  },
  context(P) {
    const m = P.meta.mission, o = [];
    o.push(m.objective ? `**Objectif de la mission.** ${inline(m.objective, false, true)}` : 'L’objectif de la mission n’est pas encore renseigné.');
    if (m.need) o.push(`**Situation de départ.** ${inline(m.need, false, true)}`);
    if (m.scope) o.push(`**Périmètre.** ${inline(m.scope)}`); if (m.out) o.push(`**Hors périmètre.** ${inline(m.out)}`);
    return o.join('\n\n');
  },
  method: () => 'L’audit évalue huit dimensions de l’organisation créative, à partir d’affirmations notées de 1 à 5 par trois niveaux : la direction, le management créatif et les exécutants. Le score d’une dimension est la moyenne de ces niveaux, à poids égal, afin qu’aucun point de vue ne domine.\n\nLe diagnostic suit la théorie des contraintes : il cherche la limite principale du système, puis vérifie qu’elle est bien une cause et non un symptôme.\n\nCe rapport distingue trois statuts. Une **preuve** s’appuie sur une source enregistrée. Une **hypothèse** est un constat sans source suffisante, à vérifier. Une **recommandation** est une proposition de MAIORIS, reliée à au moins un constat.',
  org(P, s) {
    const l = leadTime(P), o = [], t = P.meta.team || {};
    if (l.total) o.push(`Un projet dure en moyenne ${fr(l.total)} jours, dont ${fr(l.wait)} jours d’attente, soit ${pct(l.wait / l.total)} du délai total.${l.top ? ` L’attente la plus longue se situe à l’étape « ${l.top.n} » : ${fr(l.top.wait)} jours.` : ''}`);
    else o.push('Les délais de production n’ont pas été communiqués.');
    const g = s.dims.filter((d) => d.gap !== null && d.gap >= 1).sort((a, b) => b.gap - a.gap);
    if (g.length) { const d = g[0], v = LEVELS.filter((x) => d.lv[x.id] !== null).sort((a, b) => d.lv[b.id] - d.lv[a.id]); o.push(`Les niveaux ne voient pas la même réalité. L’écart le plus large porte sur « ${d.n} » : ${sc(d.lv[v[0].id])} pour ${v[0].n === 'Exécutants' ? 'les exécutants' : v[0].n === 'Direction' ? 'la direction' : 'le management créatif'}, ${sc(d.lv[v.at(-1).id])} pour ${v.at(-1).n === 'Exécutants' ? 'les exécutants' : v.at(-1).n === 'Direction' ? 'la direction' : 'le management créatif'}.`); }
    const w = rework(P); if (w) o.push(`Les allers-retours évitables représentent une charge estimée à **${fr(w.year, 0)}\u00a0FCFA par an**, soit ${fr(w.h, 0)} heures par mois.`);
    if (t.notes) o.push(inline(t.notes, false, true)); return o.join('\n\n');
  },
  score(P, s) {
    if (s.index === null) return 'Les questionnaires ne permettent pas encore de calculer un score.';
    const weak = s.ranked.filter((d) => d.final < 2.5).map((d) => `« ${d.n} »`), good = s.ranked.filter((d) => d.final >= 3.5).map((d) => `« ${d.n} »`);
    return [`L’indice global est de **${s.index} sur 100**, ce qui correspond à une moyenne de ${sc(s.mean)} sur 5 (niveau « ${maturity(s.mean)} »).`,
      weak.length ? `${weak.length > 1 ? 'Dimensions sous' : 'Dimension sous'} 2,5 sur 5, à traiter en premier : ${list(weak)}.` : 'Aucune dimension évaluée ne se situe sous 2,5 sur 5.',
      good.length ? `Points d’appui, à partir de 3,5 sur 5 : ${list(good)}.` : ''].filter(Boolean).join('\n\n');
  },
  findings(P) {
    const f = P.findings.filter((x) => x.cls !== 'noise' && x.type !== 'opp'), p = f.filter((x) => proven(P, x)).length;
    if (!f.length) return 'Aucun constat n’est encore enregistré.';
    return `${pl(f.length, 'constat est retenu', 'constats sont retenus')} : ${p} ${p > 1 ? 'reposent sur des preuves enregistrées' : 'repose sur des preuves enregistrées'} et ${f.length - p} ${f.length - p > 1 ? 'restent des hypothèses' : 'reste une hypothèse'} à confirmer.`;
  },
  diag(P, s, pr) {
    if (!pr) return 'La contrainte prioritaire n’est pas encore choisie.';
    return [pr.k.desc, pr.k.test ? `**Test de suppression.** ${pr.k.test}` : '', P.meta.reading ? `**Lecture stratégique.** ${P.meta.reading}` : ''].filter(Boolean).join('\n\n') || 'La contrainte prioritaire est à décrire.';
  },
  opps(P) {
    const o = P.findings.filter((x) => x.type === 'opp' && x.cls !== 'noise'), f = P.findings.filter((x) => x.type === 'strength' && x.cls !== 'noise');
    if (!o.length) return 'Aucune opportunité n’a été enregistrée pour cette mission.';
    return `${pl(o.length, 'opportunité ressort', 'opportunités ressortent')} de l’audit${f.length ? `. Elles peuvent s’appuyer sur ${pl(f.length, 'force déjà constatée', 'forces déjà constatées')} dans l’organisation` : ''}.`;
  },
  recos(P, s, pr) {
    if (!P.recos.length) return 'Aucune recommandation n’est encore formulée.';
    const a = P.recos.filter((r) => recoClass(r) === 'À lancer d’abord').length;
    return `${pl(P.recos.length, 'recommandation est proposée', 'recommandations sont proposées')}, classée${P.recos.length > 1 ? 's' : ''} selon l’impact attendu et l’effort demandé.${a ? ` ${a > 1 ? a + ' sont' : 'Une est'} à lancer d’abord.` : ''}${pr ? ' La priorité va aux actions qui agissent sur la contrainte principale.' : ''} Ces recommandations ne garantissent pas un résultat chiffré : leur effet doit être suivi avec les indicateurs proposés.`;
  },
  road(P) {
    const r = P.recos.filter((x) => num(x.start) !== null && num(x.end) !== null); if (!r.length) return 'Le calendrier des actions n’est pas encore défini.';
    return `La feuille de route s’étend sur ${Math.max(...r.map((x) => +x.end))} jours. Les responsables indiqués sont à confirmer par ${P.meta.client.name || 'l’organisation'} avant le lancement.`;
  },
  end(P, s, pr) {
    const f = rankRecos(P)[0], c = P.meta.client.name || 'l’organisation';
    return [pr ? `Pour ${c}, l’enjeu principal est de lever une contrainte précise : **${low(pr.k.title)}**. Disperser l’effort sur toutes les faiblesses à la fois donnerait peu d’effet.` : 'La conclusion sera complétée une fois la contrainte prioritaire validée.',
      f ? '## Décisions attendues de la direction\n- Confirmer la contrainte prioritaire comme base de travail commune.\n' + `- Autoriser le lancement de l’action ${f.id} : ${low(f.title)}.\n- Nommer un responsable interne pour chaque action retenue.\n- Fixer la date de la première revue d’avancement.` : ''].filter(Boolean).join('\n\n');
  },
};


const TE = {
  cover: (P) => say(P.meta.mission.objective, true) || '',
  summary(P, s, pr) {
    const o = [], c = P.meta.client.name || 'the organization', r = rankRecos(P).slice(0, 3);
    o.push(s.index === null ? 'The maturity level is not yet calculated: the questionnaires are incomplete.' : `For ${c}, the creative maturity index stands at **${s.index} out of 100**, across ${pl(s.evaluated, 'dimension', 'dimensions')} assessed.${s.ranked.length > 1 ? ` The weakest point is “${tt(s.ranked[0].n)}” (${sc(s.ranked[0].final)} out of 5). The strongest is “${tt(s.ranked.at(-1).n)}” (${sc(s.ranked.at(-1).final)} out of 5).` : ''}`);
    if (pr) o.push(`The priority constraint is as follows: **${low(say(pr.k.title, true))}**. ${pr.k.desc || ''}`.trim());
    if (r.length) o.push(`The first recommended action${r.length > 1 ? 's are' : ' is'}:`, ...r.map((x) => `- **${x.id}** ${say(x.title, true)}`));
    return o.join('\n\n').replace(/\n\n- /g, '\n- ');
  },
  context(P) { const m = P.meta.mission; return [m.objective ? `**Objective of the engagement.** ${inline(m.objective, true, true)}` : 'The objective of the engagement has not been provided yet.', m.need && `**Starting point.** ${inline(m.need, true, true)}`, m.scope && `**Scope.** ${inline(m.scope, true)}`, m.out && `**Out of scope.** ${inline(m.out, true)}`].filter(Boolean).join('\n\n'); },
  method: () => 'The audit assesses eight dimensions of the creative organization, using statements scored from 1 to 5 by three levels: leadership, creative management and the execution team. The score of a dimension is the average of these levels, equally weighted, so that no single viewpoint dominates.\n\nThe diagnosis follows the theory of constraints: it looks for the main limit of the system, then checks that it is a cause and not a symptom.\n\nThis report separates three statuses. **Evidence** relies on a source on file. A **hypothesis** is a finding without a sufficient source, to be verified. A **recommendation** is a proposal by MAIORIS, linked to at least one finding.',
  org(P, s) {
    const l = leadTime(P), o = [], w = rework(P), who = { d: 'leadership', m: 'creative management', e: 'the execution team' };
    o.push(l.total ? `A project takes ${fr(l.total)} days on average, including ${fr(l.wait)} days of waiting, or ${pct(l.wait / l.total)} of the total lead time.${l.top ? ` The longest wait is at the “${tt(l.top.n)}” stage: ${fr(l.top.wait)} days.` : ''}` : 'Production lead times were not provided.');
    const g = s.dims.filter((d) => d.gap !== null && d.gap >= 1).sort((a, b) => b.gap - a.gap)[0];
    if (g) { const v = LEVELS.filter((x) => g.lv[x.id] !== null).sort((a, b) => g.lv[b.id] - g.lv[a.id]); o.push(`The levels do not see the same reality. The widest gap concerns “${tt(g.n)}”: ${sc(g.lv[v[0].id])} for ${who[v[0].id]}, ${sc(g.lv[v.at(-1).id])} for ${who[v.at(-1).id]}.`); }
    if (w) o.push(`Avoidable rework represents an estimated load of **${fr(w.year, 0)}\u00a0FCFA per year**, or ${fr(w.h, 0)} hours per month.`);
    if (P.meta.team?.notes) o.push(inline(P.meta.team.notes, true, true)); return o.join('\n\n');
  },
  score(P, s) {
    if (s.index === null) return 'The questionnaires do not yet allow a score to be calculated.';
    const q = (f) => s.ranked.filter(f).map((d) => `“${tt(d.n)}”`), weak = q((d) => d.final < 2.5), good = q((d) => d.final >= 3.5);
    return [`The overall index is **${s.index} out of 100**, an average of ${sc(s.mean)} out of 5 (“${tt(maturity(s.mean))}” level).`, weak.length ? `Below 2.5 out of 5, to be addressed first: ${list(weak)}.` : 'No assessed dimension falls below 2.5 out of 5.', good.length ? `Points to build on, from 3.5 out of 5: ${list(good)}.` : ''].filter(Boolean).join('\n\n');
  },
  findings(P) { const f = P.findings.filter((x) => x.cls !== 'noise' && x.type !== 'opp'), p = f.filter((x) => proven(P, x)).length, h = f.length - p; return f.length ? `${pl(f.length, 'finding is', 'findings are')} retained: ${p} ${p === 1 ? 'relies' : 'rely'} on evidence on file and ${h} ${h === 1 ? 'remains a hypothesis' : 'remain hypotheses'} to be confirmed.` : 'No finding has been recorded yet.'; },
  diag: (P, s, pr) => !pr ? 'The priority constraint has not been chosen yet.' : [pr.k.desc, pr.k.test && `**Removal test.** ${pr.k.test}`, P.meta.reading && `**Strategic reading.** ${P.meta.reading}`].filter(Boolean).join('\n\n') || 'The priority constraint remains to be described.',
  opps(P) { const o = P.findings.filter((x) => x.type === 'opp' && x.cls !== 'noise').length, f = P.findings.filter((x) => x.type === 'strength' && x.cls !== 'noise').length; return o ? `The audit reveals ${pl(o, 'opportunity', 'opportunities')}${f ? `, supported by ${pl(f, 'strength', 'strengths')} already observed in the organization` : ''}.` : 'No opportunity was recorded for this engagement.'; },
  recos(P, s, pr) { const n = P.recos.length, a = P.recos.filter((r) => recoClass(r) === 'À lancer d’abord').length; return n ? `${pl(n, 'recommendation is', 'recommendations are')} proposed, ranked by expected impact and required effort.${a ? ` ${a === 1 ? 'One should' : a + ' should'} be launched first.` : ''}${pr ? ' Priority goes to actions that act on the main constraint.' : ''} These recommendations do not guarantee a quantified result: their effect must be tracked with the proposed indicators.` : 'No recommendation has been made yet.'; },
  road(P) { const r = P.recos.filter((x) => num(x.start) !== null && num(x.end) !== null); return r.length ? `The roadmap covers ${Math.max(...r.map((x) => +x.end))} days. The owners listed are to be confirmed by ${P.meta.client.name || 'the organization'} before launch.` : 'The action schedule has not been set yet.'; },
  end(P, s, pr) { const f = rankRecos(P)[0], c = P.meta.client.name || 'the organization'; return [pr ? `For ${c}, the main challenge is to lift one specific constraint: **${low(say(pr.k.title, true))}**. Spreading effort across every weakness at once would have little effect.` : 'The conclusion will be completed once the priority constraint is validated.', f ? `## Decisions required from leadership\n- Confirm the priority constraint as the shared basis for work.\n- Authorize the launch of action ${f.id}: ${low(say(f.title, true))}.\n- Name an internal owner for each action retained.\n- Set the date of the first progress review.` : ''].filter(Boolean).join('\n\n'); },
};
function limitsEn(P, s) {
  const o = [], no = s.dims.filter((d) => d.final === null).map((d) => tt(d.n)), part = s.dims.filter((d) => d.final !== null && d.levels < 3).map((d) => tt(d.n)), h = P.findings.filter((f) => f.cls !== 'noise' && !proven(P, f)).length, l = leadTime(P);
  if (no.length) o.push(`Dimensions not assessed, for lack of sufficient responses: ${list(no)}.`); if (part.length) o.push(`Dimensions assessed without all three levels: ${list(part)}.`); if (s.cover < 1) o.push(`Questionnaire response rate: ${pct(s.cover)}.`);
  if (h) o.push(`${pl(h, 'finding remains a hypothesis', 'findings remain hypotheses')} to be confirmed.`); if (l.known < l.rows.length) o.push(l.known ? `Lead times known for ${l.known} of ${l.rows.length} stages.` : 'Production lead times were not provided.'); if (P.evidence.some((e) => e.rel === 'Faible')) o.push('Some sources have low reliability, flagged in the evidence register.');
  return o;
}
export function limits(P, s = scoring(P)) {
  if (L.v === 'en') return limitsEn(P, s);
  const o = [];
  const no = s.dims.filter((d) => d.final === null).map((d) => d.n); if (no.length) o.push(`Dimensions non évaluées, faute de réponses suffisantes : ${list(no)}.`);
  const part = s.dims.filter((d) => d.final !== null && d.levels < 3).map((d) => d.n); if (part.length) o.push(`Dimensions évaluées sans les trois niveaux : ${list(part)}.`);
  if (s.cover < 1) o.push(`Taux de réponse aux questionnaires : ${pct(s.cover)}.`);
  const h = P.findings.filter((f) => f.cls !== 'noise' && !proven(P, f)).length; if (h) o.push(`${pl(h, 'constat reste une hypothèse', 'constats restent des hypothèses')} à confirmer.`);
  const l = leadTime(P); if (l.known < l.rows.length) o.push(l.known ? `Délais connus pour ${l.known} étapes sur ${l.rows.length}.` : 'Les délais de production n’ont pas été communiqués.');
  if (P.evidence.some((e) => e.rel === 'Faible')) o.push('Certaines sources ont une fiabilité faible, signalée dans le registre des preuves.');
  return o;
}

const B = {
  cover: () => [],
  summary(P, s, pr) {
    const pv = P.findings.filter((f) => f.cls !== 'noise' && proven(P, f)).length;
    return { before: [{ t: 'kpis', items: [[s.index === null ? 'n.r.' : s.index + '/100', 'Indice de maturité créative'], [`${s.evaluated}/8`, 'Dimensions évaluées'], [String(P.evidence.length), 'Preuves enregistrées'], [String(pv), 'Constats étayés']] }],
      after: pr ? [{ t: 'callout', tag: 'Contrainte prioritaire', title: pr.k.title, x: 'Tant qu’elle demeure, les autres améliorations auront un effet limité.' }] : [] };
  },
  context(P) {
    const c = P.meta.client, m = P.meta.mission, t = P.meta.team || {};
    const row = (k, v) => [{ x: k, b: 1 }, or(v)];
    return { after: [{ t: 'h', x: 'Fiche de la mission' }, { t: 'table', plain: 1, cols: [{ w: 34 }, { w: 66 }], rows: [
      row('Organisation', c.name), row('Secteur', c.sector), row('Localisation', [c.city, say(c.country, L.v === 'en')].filter(Boolean).join(', ')), row('Effectif', c.size), row('Commanditaire', [c.contact, say(c.role, L.v === 'en')].filter(Boolean).join(', ')),
      row('Référence', m.ref), row('Période', m.start || m.end ? `${dateFr(m.start)} ${L.v === 'en' ? 'to' : 'au'} ${dateFr(m.end)}` : ''), row('Consultant responsable', m.lead),
      row('Équipe créative interne', t.inhouse), row('Partenaires extérieurs', inline(t.partners, L.v === 'en').replace(/\.$/, '')), row('Volume de projets', t.volume), ...(m.showPrice ? [row('Honoraires', num(m.price) === null ? '' : money(m.price))] : [])] }] };
  },
  method(P, s) {
    const i = Object.fromEntries(LEVELS.map((x) => [x.id, peopleCount(P, x.id)])), l = limits(P, s);
    return { after: [...tech(P), { t: 'h', x: 'Participants' }, { t: 'table', cols: [{ h: 'Niveau', w: 60 }, { h: 'Personnes interrogées', w: 40, a: 'r' }], rows: LEVELS.map((x) => [x.n, or(i[x.id])]) },
      { t: 'h', x: 'Échelle de maturité' }, { t: 'table', cols: [{ h: 'Note', w: 10 }, { h: 'Niveau', w: 22 }, { h: 'Signification', w: 68 }], rows: SCALE.map((x) => [String(x.v), { x: x.n, b: 1 }, x.d]) },
      { t: 'h', x: 'Limites à connaître' }, l.length ? { t: 'ul', items: l } : { t: 'p', x: 'Aucune limite particulière : les trois niveaux ont répondu et tous les constats reposent sur une source.' }] };
  },
  org(P, s) {
    const l = leadTime(P), a = [];
    if (l.known) a.push({ t: 'h', x: 'Où passe le temps d’un projet' }, { t: 'chart', k: 'lead', d: l.rows }, ...(P.meta.stagesSrc ? [{ t: 'note', x: 'Source : ' + P.meta.stagesSrc }] : [{ t: 'note', x: 'Source des délais non renseignée. À considérer comme une estimation déclarative.' }]));
    const w = rework(P); if (w) a.push({ t: 'h', x: 'Coût des allers-retours évitables' }, { t: 'table', plain: 1, cols: [{ w: 64 }, { w: 36, a: 'r' }], rows: [['Projets par mois', fr(w.proj)], ['Allers-retours évitables par projet', fr(w.rounds)], ['Heures par aller-retour, toutes personnes comprises', fr(w.hours)], ['Coût horaire moyen', fr(w.rate, 0) + '\u00a0FCFA'], ['Temps absorbé chaque mois', fr(w.h, 0) + '\u00a0h'], ['Coût mensuel estimé', fr(w.month, 0) + '\u00a0FCFA'], ['Coût annuel estimé', fr(w.year, 0) + '\u00a0FCFA']] }, { t: 'note', x: 'Estimation : ' + (P.meta.cost.src || 'source non renseignée') });
    if (s.dims.some((d) => d.gap !== null)) a.push({ t: 'h', x: 'Perception par niveau' }, { t: 'table', cols: [{ h: 'Dimension', w: 34 }, ...LEVELS.map((x) => ({ h: x.n, w: 17, a: 'r' })), { h: 'Écart', w: 15, a: 'r' }], rows: s.dims.map((d) => [{ x: d.n, b: 1 }, ...LEVELS.map((x) => sc(d.lv[x.id])), { x: sc(d.gap), b: d.gap >= 1 }]) });
    return { after: a };
  },
  score(P, s) {
    if (s.index === null) return { after: [] };
    const adj = s.dims.filter((d) => d.adjusted), bs = P.meta.base, dl = (a, b) => a === null || b === null || a === undefined || b === undefined ? 'n.r.' : (sc(b) !== sc(a) && b > a ? '+' : '') + sc(+(b.toFixed(1) - a.toFixed(1)).toFixed(1));
    return { after: [{ t: 'chart', k: 'bars', d: s.dims.map((d) => ({ n: d.n, v: d.final, lv: d.lv })) },
      { t: 'table', cols: [{ h: 'Dimension', w: 34 }, { h: 'Niveau atteint', w: 20 }, { h: 'Réponses', w: 16, a: 'r' }, { h: 'Poids', w: 12, a: 'r' }, { h: 'Score', w: 18, a: 'r' }], rows: s.dims.map((d) => [{ x: d.n, b: 1 }, maturity(d.final), pct(d.cover), fr(d.weight), { x: d.final === null ? 'n.r.' : sc(d.final) + ' / 5', b: 1 }]) },
      ...(adj.length ? [{ t: 'h', x: 'Scores ajustés par le consultant' }, { t: 'table', cols: [{ h: 'Dimension', w: 26 }, { h: 'Calculé', w: 12, a: 'r' }, { h: 'Retenu', w: 12, a: 'r' }, { h: 'Justification', w: 50 }], rows: adj.map((d) => [d.n, sc(d.auto), sc(d.final), d.why]) }] : []),
      ...(bs ? [{ t: 'h', x: 'Évolution depuis l’audit précédent' }, { t: 'table', cols: [{ h: 'Dimension', w: 46 }, { h: 'Précédent', w: 18, a: 'r' }, { h: 'Actuel', w: 18, a: 'r' }, { h: 'Évolution', w: 18, a: 'r' }], rows: [[{ x: 'Indice global', b: 1 }, bs.index === null ? 'n.r.' : String(bs.index), String(s.index), { x: bs.index === null ? 'n.r.' : (s.index - bs.index > 0 ? '+' : '') + (s.index - bs.index), b: 1 }], ...s.dims.map((d) => [d.n, sc(bs.scores[d.id]), sc(d.final), { x: dl(bs.scores[d.id], d.final), b: 1 }])] }, { t: 'note', x: 'Source : ' + [bs.name, bs.date ? dateFr(bs.date) : ''].filter(Boolean).join(', ') }] : []),
      ...(P.meta.annex ? [{ t: 'h', x: 'Résultats par affirmation' }, { t: 'table', small: 1, cols: [{ h: 'Affirmation', w: 52 }, ...LEVELS.map((l) => ({ h: l.n, w: 12, a: 'r' })), { h: 'Moy.', w: 12, a: 'r' }], rows: detail(P).flatMap((d) => d.rows.map((r, i) => [L.v === 'en' ? qOf(P, d.id, 'en')[i] : r.q, ...LEVELS.map((l) => sc(r.lv[l.id])), { x: r.na ? 'N/A' : sc(r.mean), b: 1 }])) }] : []),
      { t: 'note', x: 'Indice : moyenne pondérée des dimensions évaluées, ramenée sur 100 (1 sur 5 = 0, 5 sur 5 = 100).' }] };
  },
  findings(P) {
    const f = P.findings.filter((x) => x.cls !== 'noise' && x.type !== 'opp');
    const cards = [...f].sort((a, b) => (a.type === 'strength') - (b.type === 'strength') || (num(b.impact) || 0) - (num(a.impact) || 0)).map((x) => card(P, x));
    return { after: [...cards, ...(P.evidence.length ? [{ t: 'h', x: 'Registre des preuves' }, { t: 'table', small: 1, cols: [{ h: 'Réf.', w: 9 }, { h: 'Source', w: 34 }, { h: 'Type', w: 16 }, { h: 'Niveau', w: 16 }, { h: 'Date', w: 12 }, { h: 'Fiabilité', w: 13 }],
      rows: P.evidence.map((e) => [{ x: e.id, b: 1 }, e.priv ? 'Source confidentielle' : e.title, e.kind || 'n.r.', LEVELS.find((l) => l.id === e.lv)?.n || 'Transversal', e.date ? e.date.split('-').reverse().join('/') : 'n.r.', e.rel || 'n.r.']) }] : []),
      ...P.evidence.filter((e) => e.img && e.show && !e.priv).map((e) => ({ t: 'img', src: e.img, cap: `${e.id} : ${e.title}` }))] };
  },
  diag(P, s, pr) {
    const k = rankConstraints(P), c = controls(P), a = [];
    if (pr) a.push({ t: 'table', cols: [{ h: 'Critère de validation', w: 52 }, { h: 'Résultat', w: 16 }, { h: 'Élément', w: 32 }], rows: pr.e.crit.map((x) => [x.n, { x: x.ok ? 'Rempli' : 'Non rempli', b: 1 }, x.d]) });
    if (pr?.e.sy.length) a.push({ t: 'h', x: 'Ce que cette contrainte explique' }, { t: 'chart', k: 'tree', d: { title: pr.k.title, s: pr.e.sy.map((f) => ({ id: f.id, n: f.title, c: f.cls, ok: proven(P, f) })) } });
    if (k.length) a.push({ t: 'h', x: 'Contraintes examinées' }, { t: 'table', cols: [{ h: 'Contrainte', w: 40 }, { h: 'Impact', w: 11, a: 'r' }, { h: 'Récurrence', w: 15, a: 'r' }, { h: 'Coût d’inaction', w: 12, a: 'r' }, { h: 'Niveaux', w: 11, a: 'r' }, { h: 'Priorité', w: 11, a: 'r' }], rows: k.map(({ k: x, e }) => [{ x: x.title, b: x.id === P.meta.priority }, or2(x.impact), or2(x.recur), or2(x.cost), `${e.lv}/3`, { x: e.score === null ? 'n.r.' : String(e.score), b: 1 }]) });
    if (c.cross !== null) a.push({ t: 'note', x: `Contrôle : ${pct(c.cross)} des contraintes examinées sont confirmées par les trois niveaux (seuil d’alerte : 60\u00a0%).` });
    return { before: pr ? [{ t: 'callout', tag: 'Contrainte prioritaire', title: pr.k.title }] : [], after: a };
  },
  opps: (P) => ({ after: [...P.findings.filter((x) => x.type === 'opp' && x.cls !== 'noise').map((x) => card(P, x)), ...(P.findings.some((x) => x.type === 'strength') ? [{ t: 'h', x: 'Forces sur lesquelles s’appuyer' }, { t: 'ul', items: P.findings.filter((x) => x.type === 'strength' && x.cls !== 'noise').map((x) => `**${x.id}** ${x.title}`) }] : [])] }),
  recos(P) {
    const r = rankRecos(P), pts = r.filter((x) => recoClass(x)); if (!r.length) return { after: [] };
    return { after: [...(pts.length ? [{ t: 'chart', k: 'matrix', d: pts.map((x) => ({ id: x.id, x: +x.effort, y: +x.impact })) }] : []),
      ...r.map((x) => ({ t: 'card', ref: x.id, title: x.title, tag: TAG.reco, x: x.desc, facts: [['Répond à', (x.fd || []).filter((i) => P.findings.some((f) => f.id === i)).join(', ') || 'Aucun constat relié'], ['Priorité', recoClass(x) || 'n.r.'], ['Impact / effort', `${or2(x.impact)} / ${or2(x.effort)} sur 5`], ['Indicateur', or(x.kpi)]] }))] };
  },
  road(P) {
    const r = P.recos.filter((x) => num(x.start) !== null && num(x.end) !== null).sort((a, b) => a.start - b.start || a.end - b.end); if (!r.length) return { after: [] };
    return { after: [{ t: 'chart', k: 'gantt', d: r.map((x) => ({ id: x.id, n: x.title, a: +x.start, b: +x.end })) }, { t: 'table', cols: [{ h: 'Réf.', w: 9 }, { h: 'Action', w: 35 }, { h: P.meta.mission.launch ? 'Calendrier' : 'Jours', w: 13 }, { h: 'Responsable', w: 19 }, { h: 'Indicateur de suivi', w: 24 }], rows: r.map((x) => [{ x: x.id, b: 1 }, x.title, P.meta.mission.launch ? `${sd(addDays(P.meta.mission.launch, x.start - 1))} – ${sd(addDays(P.meta.mission.launch, x.end - 1))}` : `${x.start} à ${x.end}`, or(x.owner), or(x.kpi)]) }] };
  },
  end: (P) => ({ after: [{ t: 'note', x: 'MAIORIS ne garantit ni chiffre d’affaires ni retour sur investissement. Les effets dépendent des décisions prises et de leur application.' }, { t: 'sign', lead: or(P.meta.mission.lead), client: or(P.meta.client.contact) }] }),
};
const sd = (i) => i.split('-').reverse().join('/').replace(/\/20(\d\d)$/, '/$1');
const or2 = (v) => num(v) === null ? 'n.r.' : String(v);
function card(P, x) {
  const ev = evOf(P, x), ok = ev.length > 0;
  return { t: 'card', ref: x.id, title: x.title, tag: ok ? TAG.proof : TAG.hyp, x: x.desc, facts: [['Dimension', dimOf(x.dim)?.n || 'Transversale'], ...(x.type === 'weak' ? [['Nature', F_CLASS.find((c) => c[0] === x.cls)?.[1] || 'Non classé']] : [['Nature', x.type === 'opp' ? 'Opportunité' : 'Force']]), [ok ? 'Preuves' : 'Statut', ok ? ev.map((e) => e.id + (e.priv || !e.quote ? '' : ` (${e.quote})`)).join(', ') : 'Sans source enregistrée, à vérifier']] };
}

const txt = () => L.v === 'en' ? TE : T;
export const autoText = (P, key) => inLang(P.meta.lang, () => txt()[key](P, scoring(P), priority(P)));
/** Rapport complet. Chaque section porte son empreinte ; elle change dès qu'une donnée ou un mot change. */
export const compose = (P) => inLang(P.meta.lang, () => build(P));
function build(P) {
  const s = scoring(P), pr = priority(P);
  return SECTIONS.map(([key, name]) => {
    const title = tt(name);
    const st = P.sections[key] || {}, auto = txt()[key](P, s, pr), edited = typeof st.text === 'string', text = edited ? st.text : auto;
    const b = B[key](P, s, pr), blocks = key === 'cover' ? [] : [...walk(b.before || []), ...parse(text), ...walk(b.after || [])];
    const cover = key === 'cover' ? { client: P.meta.client.name, sub: text, ref: P.meta.mission.ref, date: P.meta.mission.date, lead: P.meta.mission.lead, version: P.meta.mission.version, product: PRODUCT.name } : null;
    const h = hash([title, blocks, cover]);
    return { key, title, text, auto, edited, blocks, cover, hash: h, ok: st.ok?.hash === h ? st.ok : null, stale: !!st.ok && st.ok.hash !== h };
  });
}
/** Contrôles avant export final. hard : bloquant. */
export function audit(P, secs = compose(P)) {
  const s = scoring(P), pr = priority(P), c = controls(P), o = [], add = (hard, ok, n, go, act) => o.push({ hard, ok, n, go, act });
  add(1, !!P.meta.client.name && !!P.meta.mission.objective && !!P.meta.mission.date, 'Client, objectif et date du rapport renseignés', 'mission', 'Compléter la mission');
  add(1, s.evaluated >= 1, 'Au moins une dimension évaluée', 'quest', 'Remplir les questionnaires');
  add(1, P.findings.some((f) => proven(P, f)), 'Au moins un constat appuyé sur une preuve', 'findings', 'Relier un constat à une preuve');
  add(1, !!pr && pr.e.ok, 'Contrainte prioritaire choisie, avec ses trois critères remplis', 'diag', 'Choisir la contrainte prioritaire');
  add(1, P.recos.length > 0 && P.recos.every((r) => (r.fd || []).some((i) => P.findings.some((f) => f.id === i))), 'Chaque recommandation est reliée à un constat', 'recos', 'Formuler les recommandations');
  add(1, secs.every((x) => x.ok), `Sections validées : ${secs.filter((x) => x.ok).length} sur ${secs.length}`, 'report', `Valider les sections, ${secs.filter((x) => x.ok).length} sur ${secs.length}`);
  add(0, s.evaluated === 8, `Dimensions évaluées : ${s.evaluated} sur 8`, 'quest', 'Terminer les questionnaires');
  add(0, s.dims.every((d) => d.levels === 3), 'Trois niveaux interrogés sur toutes les dimensions', 'quest', 'Interroger les trois niveaux');
  add(0, (c.ratio ?? 0) >= 3, 'Au moins trois contraintes comparées avant le choix', 'diag', 'Comparer trois contraintes');
  add(0, (c.cross ?? 0) >= 0.6, 'Au moins 60\u00a0% des contraintes confirmées par les trois niveaux', 'diag', 'Confirmer les contraintes');
  add(0, P.recos.length > 0 && P.recos.every((r) => r.owner && r.kpi && num(r.end) !== null), 'Responsable, indicateur et calendrier pour chaque recommandation', 'recos', 'Compléter responsables et calendrier');
  return o;
}
export const fullHash = (secs) => hash(secs.map((s) => s.hash));

/** Qualité du dossier sur 20 : conditions obligatoires (10), sections validées (3), points d'attention (5), relecture (2). */
export function quality(P, secs = compose(P)) {
  const a = audit(P, secs), hard = a.filter((x) => x.hard), soft = a.filter((x) => !x.hard);
  const n = hard.slice(0, 5).filter((x) => x.ok).length * 2 + secs.filter((x) => x.ok).length / secs.length * 3 + soft.filter((x) => x.ok).length + CHECKS.filter(([k]) => P.meta.checks?.[k]).length / CHECKS.length * 2;
  return Math.floor(n * 2 + 1e-9) / 2;
}
/** Note d'une page pour la direction (livrable normalisé du module ASSESS). */
export const note = (P) => inLang(P.meta.lang, () => {
  const pr = priority(P); if (!pr) return null; const en = L.v === 'en', r = rankRecos(P).slice(0, 3), w = rework(P), s = scoring(P);
  const blocks = [...walk([{ t: 'callout', tag: 'Contrainte prioritaire', title: pr.k.title }]), ...(pr.k.desc ? [{ t: 'p', x: pr.k.desc }] : []),
    { t: 'p', x: [s.index === null ? '' : en ? `Creative maturity index: **${s.index} out of 100**.` : `Indice de maturité créative : **${s.index} sur 100**.`, w ? (en ? `Estimated cost of avoidable rework: **${fr(w.year, 0)}\u00a0FCFA per year**.` : `Coût estimé des allers-retours évitables : **${fr(w.year, 0)}\u00a0FCFA par an**.`) : ''].filter(Boolean).join(' ') },
    ...walk([{ t: 'h', x: 'Ce que cette contrainte explique' }, { t: 'ul', items: pr.e.sy.map((f) => `**${f.id}** ${f.title}${proven(P, f) ? '' : en ? ' (hypothesis)' : ' (hypothèse)'}`) }]),
    ...(r.length ? walk([{ t: 'h', x: 'Premières actions' }, { t: 'ul', items: r.map((x) => `**${x.id}** ${say(x.title, en)}`) }]) : []), ...walk([{ t: 'h', x: 'Décision attendue' }]), { t: 'p', x: en ? 'Confirm this constraint as the shared basis for work, and name an internal sponsor for the first actions.' : 'Confirmer cette contrainte comme base de travail commune et nommer un porteur interne pour les premières actions.' }, { t: 'sign', lead: tt(or(P.meta.mission.lead)), client: tt(or(P.meta.client.contact)) }].filter((b) => b.t !== 'p' || b.x);
  return [{ key: 'note', title: tt('Note de contrainte prioritaire'), blocks, cover: null, hash: hash(blocks) }];
});
/** Questionnaire vierge à envoyer, sans aucune donnée du dossier hors nom du client. */
/** Fiche technique de l'enquête : ce qu'un lecteur doit connaître pour juger de sa portée. */
function tech(P) {
  const v = survey(P), e = L.v === 'en', T = (a, b) => e ? b : a; if (!v.n) return []; const cl = Object.values(P.sections || {}).filter((s) => s.src === 'claude').length;
  const ai = [v.ai && T(`lecture de ${v.ai} questionnaire${v.ai > 1 ? 's' : ''} papier`, `reading ${v.ai} paper questionnaire${v.ai > 1 ? 's' : ''}`), P.meta.ai?.analyse && T('proposition de constats', 'suggesting findings'), cl && T(`rédaction de ${cl} section${cl > 1 ? 's' : ''}`, `drafting ${cl} section${cl > 1 ? 's' : ''}`)].filter(Boolean);
  const R = [[T('Mode de collecte', 'Collection mode'), v.online === v.n ? T('Questionnaire en ligne, rempli seul', 'Online questionnaire, self-completed') : v.online ? T('Questionnaire en ligne et autres formats', 'Online questionnaire and other formats') : T('Questionnaire rempli seul ou entretien', 'Self-completed questionnaire or interview')],
    [T('Période de collecte', 'Fieldwork dates'), v.from ? v.from === v.to ? dateFr(v.from) : `${dateFr(v.from)} ${T('au', 'to')} ${dateFr(v.to)}` : T('Non renseignée', 'Not provided')],
    [T('Sélection des participants', 'Selection of participants'), T('Personnes désignées avec le client, sans tirage au sort. Aucune marge d’erreur ne s’applique.', 'People designated with the client, without random sampling. No margin of error applies.')],
    [T('Invitations et réponses', 'Invitations and responses'), v.invited === null ? T(`${v.n} réponse${v.n > 1 ? 's' : ''}, nombre d’invitations non renseigné`, `${v.n} response${v.n > 1 ? 's' : ''}, number of invitations not provided`) : `${v.invited} ${T(v.invited > 1 ? 'invitées' : 'invitée', 'invited')}, ${v.n} ${T('réponse', 'response')}${v.n > 1 ? 's' : ''}${v.rate !== null ? ` (${pct(v.rate)})` : ''}`],
    [T('Questionnaire', 'Questionnaire'), T(`Version ${P.meta.mv === 2 ? '2' : '1'}, 40 affirmations, échelle de 1 à 5, options « sans objet » et « ne sait pas »`, `Version ${P.meta.mv === 2 ? '2' : '1'}, 40 statements, 1 to 5 scale, “not applicable” and “don’t know” options`)],
    [T('Réponses « ne sait pas »', '“Don’t know” answers'), pct(v.dk)], [T('Pondération', 'Weighting'), T('Chaque niveau compte autant, quel que soit son effectif', 'Each level counts equally, whatever its headcount')],
    [T('Consentement', 'Consent'), T(`Enregistré pour ${v.consent} réponse${v.consent > 1 ? 's' : ''} sur ${v.n}`, `Recorded for ${v.consent} of ${v.n} responses`)],
    [T('Conservation', 'Retention'), T(`Réponses individuelles effacées ${v.keep} mois après la mission`, `Individual responses deleted ${v.keep} months after the engagement`)],
    [T('Intelligence artificielle', 'Artificial intelligence'), ai.length ? T(`Claude a aidé pour : ${ai.join(', ')}. Un consultant a vérifié et validé chaque élément.`, `Claude assisted with: ${ai.join(', ')}. A consultant checked and approved every item.`) : T('Aucun usage enregistré', 'No use on record')]];
  return [{ t: 'h', x: T('Fiche technique de l’enquête', 'Survey technical sheet') }, { t: 'table', plain: 1, cols: [{ w: 34 }, { w: 66 }], rows: R.map(([a, b]) => [{ x: a, b: 1 }, b]) }];
}
/** Information remise à la personne avant qu'elle réponde : fichiers Word, Excel et PDF. */
export const notice = (P) => { const m = num(P.meta.online?.keep) || 12; return P.meta.lang === 'en' ? `Before you answer. MAIORIS, a consulting firm in Abidjan, runs this survey to understand how creative work operates in your organization. Taking part is voluntary: you may skip a question or stop. We collect your role or initials, your answers and the date. Only the MAIORIS team sees them; your employer receives results by level. If you are the only person at your level, you may be recognizable. Your answers are processed in our intelligence studio. Individual answers are deleted ${m} months after the engagement. To view, correct or delete your answers: noekaramoko@maioris.net. By returning this form, you agree to these conditions.` : `Avant de répondre. MAIORIS, cabinet de conseil à Abidjan, mène cette enquête pour comprendre le fonctionnement de la création dans votre organisation. La participation est libre : vous pouvez passer une question ou arrêter. Nous recueillons votre fonction ou vos initiales, vos réponses et la date. Seule l’équipe MAIORIS les voit ; votre employeur reçoit des résultats par niveau. Si vous êtes seul à votre niveau, vous pouvez être reconnu. Vos réponses sont traitées dans notre studio d’intelligence. Les réponses individuelles sont effacées ${m} mois après la mission. Pour consulter, corriger ou effacer vos réponses : noekaramoko@maioris.net. En renvoyant ce document, vous acceptez ces conditions.`; };
export const form = (P) => inLang(P.meta.lang, () => { const en = L.v === 'en';
  return [{ key: 'form', title: 'Questionnaire', cover: null, hash: '', blocks: [{ t: 'p', x: notice(P) }, { t: 'p', x: en ? 'Score each statement as you experience it. **1**: absent. **2**: occasional. **3**: defined. **4**: applied. **5**: mastered. Tick N/A if it does not apply to you, DK if you do not know.' : 'Notez chaque affirmation telle que vous la vivez. **1** : absent. **2** : ponctuel. **3** : défini. **4** : appliqué. **5** : maîtrisé. Cochez N/A si elle ne vous concerne pas, NSP si vous ne savez pas.' }, { t: 'table', plain: 1, tall: 1, cols: [{ w: 34 }, { w: 66 }], rows: [[en ? 'Role or initials' : 'Fonction ou initiales', ''], ['Date', '']] }, { t: 'table', grid: 1, cols: [{ h: en ? 'Your level' : 'Votre niveau', w: 37 }, { h: en ? 'Leadership' : 'Direction', w: 21 }, { h: en ? 'Management' : 'Management créatif', w: 21 }, { h: en ? 'Execution' : 'Exécutants', w: 21 }], rows: [[en ? 'Tick one box only' : 'Cochez une seule case', '', '', '']] },
    ...DIMS.flatMap((d) => [{ t: 'h', x: tt(d.n) }, { t: 'table', grid: 1, cols: [{ h: tt('Affirmation'), w: 58 }, ...['1', '2', '3', '4', '5', 'N/A', en ? 'DK' : 'NSP'].map((h) => ({ h, w: 6 }))], rows: qOf(P, d.id, L.v).map((q) => [q, '', '', '', '', '', '', '']) }, { t: 'table', plain: 1, tall: 1, cols: [{ w: 34 }, { w: 66 }], rows: [[(en ? 'Comments: ' : 'Commentaires : ') + tt(d.n), '']] }]), { t: 'h', x: en ? 'Three open questions' : 'Trois questions ouvertes' }, { t: 'table', plain: 1, tall: 3, cols: [{ w: 34 }, { w: 66 }], rows: (en ? OPEN_EN : OPEN).map((q) => [q, '']) }] }]; });
