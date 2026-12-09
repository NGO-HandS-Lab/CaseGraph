#!/usr/bin/env node
// CaseGraph comparison (spec/12): two descriptions of the same case, A and B.
// Agreement (Dice, Jaccard) is symmetric; precision/recall treat A as the reference when one is designated.
// Usage: node compare.mjs a.cgf.json b.cgf.json [--alignment alignment.json] [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { registry, effectiveStatus } from './validate.mjs';
import { readStrictFile } from './json-strict.mjs';

const DEFAULT_EXCLUDED_TYPES = new Set(['intervention', 'homework']);
const SYMMETRIC_TYPES = new Set(['associated_with']);
const r4 = (x) => Math.round(x * 10000) / 10000;
const f1 = (p, r) => (p + r === 0 ? 0 : (2 * p * r) / (p + r));

// Elements are compared in the coordinates of the shared base case (spec/12 §5).
// An element's key is, in order of precedence:
//   1. its entry in an adjudicated alignment file (spec/12 §5a), when one covers the document;
//   2. its own aligns_with.element;
//   3. its own id — only in the base document itself, or between documents of one lineage
//      (same id, or one is a snapshot whose meta.base is the other) and never in a formulation.
// Without a key an element has no counterpart. Coincidental ids in independent documents never match.
export function sameLineage(a, b) {
  if (a.id === b.id) return true;
  const derived = (x, y) => x.meta?.role === 'snapshot' && x.meta?.base?.id === y.id;
  return derived(a, b) || derived(b, a) || (a.meta?.role === 'snapshot' && b.meta?.role === 'snapshot' && !!a.meta?.base?.id && a.meta.base.id === b.meta?.base?.id);
}
function keyFn(doc, other, alignment) {
  const entry = alignment?.documents?.find((d) => d.id === doc.id);
  if (entry) return { source: 'adjudicated', key: (el) => entry.map?.[el.id] ?? null };
  if (alignment && alignment.base?.id === doc.id) return { source: 'base', key: (el) => el.id };
  const isBaseOf = other.meta?.base?.id === doc.id;
  const idOk = doc.meta?.role !== 'formulation' && (isBaseOf || sameLineage(doc, other));
  return { source: idOk ? (isBaseOf ? 'base' : 'lineage') : 'self_declared', key: (el) => el.aligns_with?.element ?? (idOk ? el.id : null) };
}
function alignMap(ref, work, kr, kw) {
  const refByKey = new Map();
  for (const n of ref.graph.nodes) { const k = kr.key(n); if (k !== null && !refByKey.has(k)) refByKey.set(k, n); }
  const m = new Map(); // work node id -> reference node id
  for (const w of work.graph.nodes) {
    const k = kw.key(w);
    if (k === null) continue;
    const r = refByKey.get(k);
    if (r && r.type === w.type) m.set(w.id, r.id);
  }
  return m;
}

function edgeKey(e, mapId, nodeType) {
  let s = mapId(e.source), t = mapId(e.target);
  let sub = e.type === 'relationship' ? e.kind : e.type === 'influences' ? e.mechanism : e.type === 'evidence' ? e.stance : '';
  // Symmetry comes from the edge type or the relationship kind; directionality is about the flow of quality, not roles.
  const symmetric = SYMMETRIC_TYPES.has(e.type) || (e.type === 'relationship' && registry.relationship_kinds[e.kind]?.symmetric === true);
  if (symmetric && s > t) [s, t] = [t, s];
  return { loose: `${e.type}|${s}|${t}`, exact: `${e.type}|${s}|${t}|${sub ?? ''}` };
}

export function compare(ref, work, opts = {}) {
  if (opts.alignment && opts.alignment.base?.id && opts.alignment.base.id !== ref.id) throw new Error(`alignment base "${opts.alignment.base.id}" is not the reference document "${ref.id}"`);
  // An alignment made for another revision of either document is stale (12 §11): refuse it rather than score it.
  for (const d of [ref, work]) {
    const rev = d.revision ?? 1;
    if (opts.alignment?.base?.id === d.id && opts.alignment.base.revision !== undefined && opts.alignment.base.revision !== rev) throw new Error(`alignment was made for revision ${opts.alignment.base.revision} of "${d.id}"; the document is revision ${rev}`);
    const entry = opts.alignment?.documents?.find((x) => x.id === d.id);
    if (entry?.revision !== undefined && entry.revision !== rev) throw new Error(`alignment entry for "${d.id}" was made for revision ${entry.revision}; the document is revision ${rev}`);
  }
  const excluded = opts.excludedTypes ?? DEFAULT_EXCLUDED_TYPES;
  const comparable = (n) => !excluded.has(n.type);
  const kr = keyFn(ref, work, opts.alignment), kw = keyFn(work, ref, opts.alignment);
  const align = alignMap(ref, work, kr, kw);
  const live = (el, d) => effectiveStatus(el, d) !== 'refuted';
  const refNodes = ref.graph.nodes.filter((n) => comparable(n) && live(n, ref));
  const refIds = new Set(refNodes.map((n) => n.id));
  const claimed = work.graph.nodes.filter((n) => comparable(n) && live(n, work));

  // A claim counts once it is aligned to a reference element, whatever its certainty (spec/12 §3);
  // certainty is scored separately as calibration.
  const nodeStatus = {};
  const seenRef = new Set();
  let matched = 0, extra = 0;
  const cal = { confident: { claims: 0, correct: 0 }, hypothesized: { claims: 0, correct: 0 } };
  for (const w of claimed) {
    const r = align.get(w.id);
    const ok = r && refIds.has(r) && !seenRef.has(r);
    const bucket = effectiveStatus(w, work) === 'hypothesized' ? cal.hypothesized : cal.confident;
    bucket.claims++;
    if (!ok) { nodeStatus[w.id] = 'extra'; extra++; continue; }
    seenRef.add(r); bucket.correct++;
    nodeStatus[w.id] = 'match'; matched++;
  }
    const missing = refNodes.filter((n) => !seenRef.has(n.id)).map((n) => n.id);
  const wCount = claimed.length, rCount = refNodes.length;
  const nodeP = wCount ? matched / wCount : 0;
  const nodeR = rCount ? matched / rCount : 0;
  const nodeIoU = (matched + missing.length + extra) ? matched / (matched + missing.length + extra) : 1;

  // edges, expressed in reference coordinates
  // Edges are mapped only through matched nodes: a node that is 'extra' (unaligned, or aligned to an element another node
  // already matched) must not lend its base counterpart to its edges.
  const mapId = (id) => (nodeStatus[id] === 'match' ? align.get(id) : `~${id}`);
  const wEdges = work.graph.edges.filter((e) => live(e, work) && claimed.some((n) => n.id === e.source) && claimed.some((n) => n.id === e.target));
  const rEdges = ref.graph.edges.filter((e) => live(e, ref) && refIds.has(e.source) && refIds.has(e.target));
  const rExact = new Map();
  // Several reference edges may share a key (parallel edges of one type between the same nodes): keep them all,
  // so that a document compared with itself scores exact = edges (12 §7).
  rEdges.forEach((e) => { const k = edgeKey(e, (x) => x); (rExact.get(k.exact) ?? rExact.set(k.exact, []).get(k.exact)).push(e.id); });
  const usedR = new Set();
  let eExact = 0, eLoose = 0, eExtra = 0;
  const edgeStatus = {};
  // Two passes, exact matches first, so that the result does not depend on the order of edges in the file:
  // a partial match must never take a reference edge that another edge matches exactly.
  for (const e of wEdges) {
    const k = edgeKey(e, mapId);
    const hit = rExact.get(k.exact)?.find((id) => !usedR.has(id));
    if (hit) { usedR.add(hit); eExact++; edgeStatus[e.id] = 'match'; }
  }
  const looseFree = new Map();
  rEdges.forEach((e) => { if (!usedR.has(e.id)) { const k = edgeKey(e, (x) => x).loose; (looseFree.get(k) ?? looseFree.set(k, []).get(k)).push(e.id); } });
  for (const e of wEdges) {
    if (edgeStatus[e.id]) continue;
    const free = looseFree.get(edgeKey(e, mapId).loose);
    if (free?.length) { usedR.add(free.shift()); eLoose++; edgeStatus[e.id] = 'partial'; }
    else { eExtra++; edgeStatus[e.id] = 'extra'; }
  }
  const eMissing = rEdges.filter((e) => !usedR.has(e.id)).map((e) => e.id);
  const edgeP = wEdges.length ? (eExact + 0.5 * eLoose) / wEdges.length : 0;
  const edgeR = rEdges.length ? (eExact + 0.5 * eLoose) / rEdges.length : 0;
  const edgeIoU = (eExact + eLoose + eMissing.length + eExtra) ? (eExact + 0.5 * eLoose) / (eExact + eLoose + eMissing.length + eExtra) : 1;   // a partial match weighs 0.5, as in Dice (12 §7)
  const nodeF1 = f1(nodeP, nodeR), edgeF1 = f1(edgeP, edgeR);
  const hasEdges = rEdges.length + wEdges.length > 0;

  const flags = [];
  for (const w of work.graph.nodes.filter((n) => comparable(n) && !live(n, work))) {
    const r = align.get(w.id);
    if (r && refIds.has(r)) flags.push({ code: 'wrongly_refuted', element: w.id });
  }
  for (const w of claimed) {
    const confirmed = w.epistemic?.status === 'confirmed';
    const supported = work.graph.edges.some((e) => e.type === 'evidence' && e.target === w.id && e.stance === 'supports');
    if (confirmed && !supported && !w.epistemic?.established_in) flags.push({ code: 'premature_confirmation', element: w.id });
    if (nodeStatus[w.id] === 'extra' && ['confirmed', 'reported'].includes(effectiveStatus(w, work))) flags.push({ code: 'unsupported_claim', element: w.id });
  }
  return {
    alignment_source: { a: kr.source, b: kw.source },
    calibration: {
      confident_precision: cal.confident.claims ? r4(cal.confident.correct / cal.confident.claims) : null,
      hypothesis_precision: cal.hypothesized.claims ? r4(cal.hypothesized.correct / cal.hypothesized.claims) : null,
      confident_claims: cal.confident.claims, hypothesized_claims: cal.hypothesized.claims,
    },
    nodes: { reference: rCount, claimed: wCount, matched, extra, missing: missing.length, precision: r4(nodeP), recall: r4(nodeR), f1: r4(nodeF1), iou: r4(nodeIoU) },
    edges: { reference: rEdges.length, claimed: wEdges.length, exact: eExact, partial: eLoose, extra: eExtra, missing: eMissing.length, precision: r4(edgeP), recall: r4(edgeR), f1: r4(edgeF1), iou: r4(edgeIoU) },
    overall: { f1: r4(hasEdges ? (nodeF1 + edgeF1) / 2 : nodeF1), iou: r4(hasEdges ? (nodeIoU + edgeIoU) / 2 : nodeIoU) },
    // Two descriptions with nothing comparable have no agreement value (12 §7): null, not 0 or 1.
    agreement: (rCount + wCount === 0) ? { dice: null, jaccard: null, nodes_dice: null, nodes_jaccard: null } : { dice: r4(hasEdges ? (nodeF1 + edgeF1) / 2 : nodeF1), jaccard: r4(hasEdges ? (nodeIoU + edgeIoU) / 2 : nodeIoU), nodes_dice: r4(nodeF1), nodes_jaccard: r4(nodeIoU) },
    missing_nodes: missing, missing_edges: eMissing, node_status: nodeStatus, edge_status: edgeStatus, flags,
  };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const ai = args.indexOf('--alignment');
  const alignment = ai >= 0 ? readStrictFile(args[ai + 1]) : undefined;
  const [a, b] = args.filter((x, i) => !x.startsWith('--') && !(ai >= 0 && i === ai + 1));
  if (!a || !b) { console.error('usage: compare.mjs a.cgf.json b.cgf.json [--alignment map.json] [--json]'); process.exit(2); }
  const res = compare(readStrictFile(a), readStrictFile(b), { alignment });
  if (process.argv.includes('--json')) console.log(JSON.stringify(res, null, 2));
  else {
    console.log(`nodes: ${res.nodes.matched} match, ${res.nodes.extra} extra, ${res.nodes.missing} missing  (P=${res.nodes.precision} R=${res.nodes.recall} F1=${res.nodes.f1} IoU=${res.nodes.iou})`);
    console.log(`edges: ${res.edges.exact} exact, ${res.edges.partial} partial, ${res.edges.extra} extra, ${res.edges.missing} missing  (P=${res.edges.precision} R=${res.edges.recall} F1=${res.edges.f1} IoU=${res.edges.iou})`);
    console.log(`overall F1=${res.overall.f1}  IoU=${res.overall.iou}  (Dice=${res.agreement.dice}, Jaccard=${res.agreement.jaccard})`);
    console.log(`alignment: A ${res.alignment_source.a}, B ${res.alignment_source.b}${res.alignment_source.b === 'self_declared' || res.alignment_source.a === 'self_declared' ? ' (self-declared aligns_with: not suitable for reliability research, spec/12 §5a)' : ''}`);
    if (res.flags.length) console.log('flags:', res.flags.map((f) => `${f.code}:${f.element}`).join(', '));
  }
}
