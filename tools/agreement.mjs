#!/usr/bin/env node
// CGF research agreement profile (spec/12 §11): Krippendorff's alpha (nominal) over the presence or absence
// of a fixed list of candidate base elements, coded independently by several raters and aligned by an adjudicator.
// Usage: node agreement.mjs --base base.cgf.json --alignment alignment.json rater1.cgf.json rater2.cgf.json [...] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { effectiveStatus, validateAlignment } from './validate.mjs';
import { readStrictFile } from './json-strict.mjs';

const r4 = (x) => (x === null || Number.isNaN(x) ? null : Math.round(x * 10000) / 10000);

/** Default layer of a base element (spec/12 §11): inferential content vs description. */
export const INFERENTIAL_NODE_TYPES = new Set(['belief', 'formulation', 'diagnosis', 'process']);
export const INFERENTIAL_EDGE_TYPES = new Set(['influences', 'evidence', 'concerns']);
export function layerOf(el) {
  if (el.source !== undefined) return INFERENTIAL_EDGE_TYPES.has(el.type) ? 'inferential' : 'descriptive';
  return INFERENTIAL_NODE_TYPES.has(el.type) ? 'inferential' : 'descriptive';
}

/**
 * Krippendorff's alpha for nominal data.
 * data: array of units; each unit is an array of values (one per coder; null or undefined = missing).
 * Returns null when alpha is undefined (fewer than two pairable values, or no variation at all).
 */
export function krippendorffAlphaNominal(data) {
  const o = new Map(); // "c|k" -> coincidence count
  const add = (c, k, w) => o.set(`${c}|${k}`, (o.get(`${c}|${k}`) ?? 0) + w);
  for (const unit of data) {
    const vals = unit.filter((v) => v !== null && v !== undefined);
    const m = vals.length;
    if (m < 2) continue;
    for (let i = 0; i < m; i++) for (let j = 0; j < m; j++) if (i !== j) add(vals[i], vals[j], 1 / (m - 1));
  }
  const nc = new Map();
  for (const [key, w] of o) { const c = key.split('|')[0]; nc.set(c, (nc.get(c) ?? 0) + w); }
  const n = [...nc.values()].reduce((a, b) => a + b, 0);
  if (n < 2) return null;
  let dO = 0;
  for (const [key, w] of o) { const [c, k] = key.split('|'); if (c !== k) dO += w; }
  let dE = 0;
  const cats = [...nc.keys()];
  for (const c of cats) for (const k of cats) if (c !== k) dE += nc.get(c) * nc.get(k);
  if (dE === 0) return null; // no variation: alpha undefined
  return 1 - ((n - 1) * dO) / dE;
}

/**
 * Presence coding: for each candidate base element and each rater, 1 if the rater's description contains a live
 * (not refuted) element that the adjudicated alignment maps to the candidate, else 0.
 */
export function presenceMatrix(base, raters, alignment, opts = {}) {
  const v = validateAlignment(alignment);
  if (!v.valid) throw new Error(`alignment file is invalid: ${JSON.stringify(v.issues.slice(0, 3))}`);
  if (alignment.base?.id !== base.id) throw new Error(`alignment base "${alignment.base?.id}" is not the base document "${base.id}"`);
  const baseEls = new Map([...base.graph.nodes, ...base.graph.edges].map((e) => [e.id, e]));
  const excluded = opts.excludedTypes ?? new Set(['intervention', 'homework']);
  const candidates = alignment.candidates?.length
    ? alignment.candidates
    : base.graph.nodes.filter((n) => !excluded.has(n.type) && effectiveStatus(n, base) !== 'refuted').map((n) => n.id);
  for (const c of candidates) if (!baseEls.has(c)) throw new Error(`candidate "${c}" is not an element of the base`);
  if (alignment.base?.revision !== undefined && alignment.base.revision !== (base.revision ?? 1)) throw new Error(`alignment was made for revision ${alignment.base.revision} of the base; the base document is revision ${base.revision ?? 1}`);
  const seenRaters = new Set();
  const adj = alignment.adjudicator ?? {};
  const rows = candidates.map(() => []);
  const coders = [];
  for (const r of raters) {
    if (seenRaters.has(r.id)) throw new Error(`rater document "${r.id}" is given twice`);
    seenRaters.add(r.id);
    // 12 §11 rule 2: the adjudicator is not one of the raters
    for (const a of r.meta?.authors ?? []) if ((adj.identifier && a.identifier === adj.identifier) || (!adj.identifier && adj.name && a.name === adj.name)) throw new Error(`adjudicator "${adj.identifier ?? adj.name}" is an author of rater document "${r.id}"`);
    const entry = alignment.documents.find((d) => d.id === r.id);
    if (!entry) throw new Error(`rater document "${r.id}" is not covered by the alignment file; research agreement requires adjudicated alignment (spec/12 §5a)`);
    // An entry made for another revision of the rater document maps elements that may have changed (12 §11).
    if (entry.revision !== undefined && entry.revision !== (r.revision ?? 1)) throw new Error(`alignment entry for rater document "${r.id}" was made for revision ${entry.revision}; the document is revision ${r.revision ?? 1}`);
    coders.push(r.id);
    const rEls = new Map([...r.graph.nodes, ...r.graph.edges, ...(r.facts ?? [])].map((el) => [el.id, el]));
    for (const [el, b] of Object.entries(entry.map ?? {})) {
      if (!rEls.has(el)) throw new Error(`alignment maps "${el}", which is not an element of rater document "${r.id}"`);
      if (b === null) continue;
      if (!baseEls.has(b)) throw new Error(`alignment maps "${el}" to "${b}", which is not an element of the base`);
      if ((rEls.get(el).type ?? 'fact') !== (baseEls.get(b).type ?? 'fact')) throw new Error(`alignment maps "${el}" (${rEls.get(el).type}) to "${b}" (${baseEls.get(b).type}); corresponding elements have the same type (12 §5)`);
    }
    const live = new Set([...r.graph.nodes, ...r.graph.edges, ...(r.facts ?? [])].filter((el) => effectiveStatus(el, r) !== 'refuted').map((el) => el.id));
    const present = new Set(Object.entries(entry.map ?? {}).filter(([el, b]) => b !== null && live.has(el)).map(([, b]) => b));
    candidates.forEach((c, i) => rows[i].push(present.has(c) ? 1 : 0));
  }
  return { candidates, coders, rows, layers: candidates.map((c) => layerOf(baseEls.get(c))) };
}

export function researchAgreement(base, raters, alignment, opts = {}) {
  if (raters.length < 2) throw new Error('at least two rater documents are needed');
  const m = presenceMatrix(base, raters, alignment, opts);
  const pick = (layer) => m.rows.filter((_, i) => !layer || m.layers[i] === layer);
  const summary = (rows) => {
    const units = rows.length;
    const prevalence = units ? rows.flat().reduce((a, b) => a + b, 0) / (units * m.coders.length) : null;
    const agreeAll = units ? rows.filter((r) => r.every((x) => x === r[0])).length / units : null;
    return { units, alpha: r4(krippendorffAlphaNominal(rows)), observed_unanimity: r4(agreeAll), prevalence: r4(prevalence) };
  };
  return {
    statistic: 'krippendorff_alpha_nominal',
    alignment: { id: alignment.id ?? null, adjudicator: alignment.adjudicator?.name ?? null },
    revisions: { base: base.revision ?? 1, raters: Object.fromEntries(raters.map((r) => [r.id, r.revision ?? 1])) },
    coders: m.coders,
    overall: summary(pick()),
    descriptive: summary(pick('descriptive')),
    inferential: summary(pick('inferential')),
    matrix: m.candidates.map((c, i) => ({ candidate: c, layer: m.layers[i], codes: m.rows[i] })),
    note: 'Alpha is undefined (null) when a layer has no variation. Values depend on the candidate list; report it with the result.',
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  const val = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; };
  const skip = new Set(['--base', '--alignment'].flatMap((k) => { const i = a.indexOf(k); return i >= 0 ? [i, i + 1] : []; }));
  const files = a.filter((x, i) => !x.startsWith('--') && !skip.has(i));
  if (!val('base') || !val('alignment') || files.length < 2) { console.error('usage: agreement.mjs --base base.cgf.json --alignment alignment.json rater1.cgf.json rater2.cgf.json [...] [--json]'); process.exit(2); }
  const rj = readStrictFile;
  try {
    const res = researchAgreement(rj(val('base')), files.map(rj), rj(val('alignment')));
    if (a.includes('--json')) console.log(JSON.stringify(res, null, 2));
    else for (const k of ['overall', 'descriptive', 'inferential']) console.log(`${k.padEnd(12)} units=${res[k].units} alpha=${res[k].alpha} unanimity=${res[k].observed_unanimity} prevalence=${res[k].prevalence}`);
  } catch (e) { console.error(e.message); process.exit(1); }
}
