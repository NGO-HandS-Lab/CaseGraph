#!/usr/bin/env node
// CaseGraph Patch 1.0 — reference applier.
// Usage: node patch.mjs document.cgf.json patch.json [--out result.json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { validateDocument, validatePatch, effectiveStatus, computeDigest } from './validate.mjs';
import { readStrictFile } from './json-strict.mjs';

// Legal epistemic transitions for non-author actors (spec/01-data-model.md §6).
export const TRANSITIONS = {
  hypothesized: ['confirmed', 'refuted'],
  reported: ['hypothesized', 'confirmed', 'refuted'],
  established: [],
  confirmed: ['reported', 'hypothesized', 'refuted'],
  refuted: ['hypothesized'],
};

const clone = (x) => JSON.parse(JSON.stringify(x));
// RFC 7396 JSON Merge Patch. Keys that would reach the prototype are refused: a merged "__proto__" would change what
// validation sees without changing what is written to the file.
const FORBIDDEN_KEYS = new Set(['__proto__', 'constructor', 'prototype']);
export function mergePatch(target, patch) {
  if (patch === null || typeof patch !== 'object' || Array.isArray(patch)) return clone(patch);
  const out = target && typeof target === 'object' && !Array.isArray(target) ? clone(target) : {};
  for (const [k, v] of Object.entries(patch)) {
    if (FORBIDDEN_KEYS.has(k)) throw new Error(`merge key "${k}" is not allowed`);
    if (v === null) delete out[k];
    else out[k] = mergePatch(out[k], v);
  }
  return out;
}

const err = (code, message, op) => ({ level: 'error', code, path: `/ops/${op}`, message });

export function applyPatch(doc, patch) {
  const structural = validatePatch(patch);
  if (!structural.valid) return { ok: false, doc, issues: structural.issues };
  const issues = [];
  if (patch.target.id !== doc.id) issues.push(err('CGF-E202', `patch targets "${patch.target.id}" but document is "${doc.id}"`, 0));
  if (patch.target.base_revision !== undefined && patch.target.base_revision !== (doc.revision ?? 1)) {
    issues.push(err('CGF-E202', `base_revision ${patch.target.base_revision} does not match document revision ${doc.revision ?? 1}`, 0));
  }
  // Hash chain (spec/09 §1 rule 2): the patch names the exact state it was written against.
  if (patch.target.base_digest !== undefined && patch.target.base_digest !== computeDigest(doc)) {
    issues.push(err('CGF-E202', 'base_digest does not match the digest of the document the patch is applied to', 0));
  }
  // actor.kind is a declaration (spec/09 §1 rule 4). When the document names identified authors,
  // an "author" patch MUST name one of them; authenticating that claim is the transport system's job.
  const authorIds = (doc.meta.authors ?? []).filter((a) => (a.role ?? 'author') === 'author' && a.identifier).map((a) => a.identifier);
  if (patch.actor.kind === 'author' && authorIds.length && !authorIds.includes(patch.actor.id)) {
    issues.push(err('CGF-E210', `actor declares kind "author" but id "${patch.actor.id ?? ''}" is not an identifier in meta.authors`, 0));
  }
  if (issues.length) return { ok: false, doc, issues };

  const out = clone(doc);
  out.graph ??= { nodes: [], edges: [] };
  out.facts ??= [];
  const isAuthor = patch.actor.kind === 'author';
  // Established content of a case/template is editable only by its author (spec/09 §4, CGF-E209).
  const protectsTruth = ['case', 'template', 'snapshot'].includes(doc.meta.role) && patch.actor.kind !== 'author';
  // In a case, template or snapshot a non-author may change or remove only what it asserted itself (09 §1 rule 4):
  // the record of a real case consists mostly of reported and hypothesised elements, which rule E209 alone left open.
  const ownedByActor = (el) => el?.epistemic?.asserted_by === patch.actor.kind && (!el.epistemic.actor_id || !patch.actor.id || el.epistemic.actor_id === patch.actor.id);
  const AUTOMATED = ['ai', 'system'];
  const guard = (el, i) => {
    if (protectsTruth && el && effectiveStatus(el, doc) !== 'established' && !ownedByActor(el)) {
      issues.push(err('CGF-E209', `actor "${patch.actor.kind}" may change or remove only elements it asserted itself; "${el.id}" was asserted by "${el.epistemic?.asserted_by ?? 'author'}"`, i));
      return false;
    }
    if (protectsTruth && el && effectiveStatus(el, doc) === 'established') {
      issues.push(err('CGF-E209', `actor "${patch.actor.kind}" may not modify or remove established element "${el.id}" of a ${doc.meta.role} document`, i));
      return false;
    }
    return true;
  };
  const findNode = (id) => out.graph.nodes.findIndex((n) => n.id === id);
  const findEdge = (id) => out.graph.edges.findIndex((e) => e.id === id);
  const findFact = (id) => out.facts.findIndex((f) => f.id === id);
  const checkNewElement = (el, i) => {
    // The effective status counts (01 §5): in a fictional case or a template an element without status, or with an
    // empty epistemic object, is established.
    const status = effectiveStatus(el, doc);
    if (!isAuthor && !el.epistemic) issues.push(err('CGF-E204', `non-author actor "${patch.actor.kind}" must set epistemic on new elements`, i));
    if (!isAuthor && status === 'established') issues.push(err('CGF-E203', `actor "${patch.actor.kind}" may not create "established" elements`, i));
    if (!isAuthor && el.epistemic && el.epistemic.asserted_by !== patch.actor.kind) issues.push(err('CGF-E204', `elements added by actor "${patch.actor.kind}" must carry epistemic.asserted_by = "${patch.actor.kind}"`, i));
    if (AUTOMATED.includes(patch.actor.kind) && ['confirmed', 'refuted'].includes(status)) issues.push(err('CGF-E207', `actor "${patch.actor.kind}" may not create ${status} elements; confirming and refuting is done by a person`, i));
  };

  patch.ops.forEach((op, i) => {
    switch (op.op) {
      case 'add_node':
        if (findNode(op.node.id) >= 0) issues.push(err('CGF-E100', `node "${op.node.id}" already exists`, i));
        else { checkNewElement(op.node, i); out.graph.nodes.push(clone(op.node)); }
        break;
      case 'add_edge':
        if (findEdge(op.edge.id) >= 0) issues.push(err('CGF-E100', `edge "${op.edge.id}" already exists`, i));
        else { checkNewElement(op.edge, i); out.graph.edges.push(clone(op.edge)); }
        break;
      case 'add_fact':
        if (findFact(op.fact.id) >= 0) issues.push(err('CGF-E100', `fact "${op.fact.id}" already exists`, i));
        else { checkNewElement(op.fact, i); out.facts.push(clone(op.fact)); }
        break;
      case 'update_node': case 'update_edge': case 'update_fact': {
        const list = op.op === 'update_node' ? out.graph.nodes : op.op === 'update_edge' ? out.graph.edges : out.facts;
        const idx = list.findIndex((x) => x.id === op.id);
        if (idx < 0) { issues.push(err('CGF-E205', `${op.op}: "${op.id}" not found`, i)); break; }
        if (!guard(list[idx], i)) break;
        if ('id' in op.merge || 'type' in op.merge) { issues.push(err('CGF-E206', 'id and type cannot be changed by a merge', i)); break; }
        let next;
        try { next = mergePatch(list[idx], op.merge); } catch (e) { issues.push(err('CGF-E201', e.message, i)); break; }
        // Effective status before and after: removing epistemic.status is a status change too (01 §5).
        const newStatus = effectiveStatus(next, doc);
        const oldStatus = effectiveStatus(list[idx], doc);
        if (!isAuthor && newStatus !== oldStatus && !TRANSITIONS[oldStatus]?.includes(newStatus)) {
          issues.push(err('CGF-E207', `illegal epistemic transition ${oldStatus} → ${newStatus} for actor "${patch.actor.kind}"`, i));
          break;
        }
        if (AUTOMATED.includes(patch.actor.kind) && newStatus !== oldStatus && ['confirmed', 'refuted'].includes(newStatus)) { issues.push(err('CGF-E207', `actor "${patch.actor.kind}" may not set status ${newStatus}`, i)); break; }
        if (protectsTruth && next.epistemic?.asserted_by !== patch.actor.kind) { issues.push(err('CGF-E204', `actor "${patch.actor.kind}" may not change who asserted "${op.id}"`, i)); break; }
        list[idx] = next;
        break;
      }
      case 'remove_node': {
        const idx = findNode(op.id);
        if (idx < 0) { issues.push(err('CGF-E205', `node "${op.id}" not found`, i)); break; }
        if (!guard(out.graph.nodes[idx], i)) break;
        const incident = out.graph.edges.filter((e) => e.source === op.id || e.target === op.id);
        if (incident.length && !op.cascade) { issues.push(err('CGF-E208', `node "${op.id}" has ${incident.length} incident edge(s); use cascade`, i)); break; }
        // A cascade removes edges, facts and a client entry: each is subject to the same authority rule as a direct removal.
        const dependants = [...incident, ...out.facts.filter((f) => f.subject === op.id)];
        if (!dependants.every((d) => guard(d, i))) break;
        if (protectsTruth && (out.case.clients ?? []).includes(op.id)) { issues.push(err('CGF-E209', `actor "${patch.actor.kind}" may not remove client "${op.id}": case.clients is changed only by the author`, i)); break; }
        out.graph.nodes.splice(idx, 1);
        out.graph.edges = out.graph.edges.filter((e) => e.source !== op.id && e.target !== op.id);
        out.facts = out.facts.filter((f) => f.subject !== op.id);
        out.case.clients = (out.case.clients ?? []).filter((c) => c !== op.id);
        break;
      }
      case 'remove_edge': case 'remove_fact': {
        const list = op.op === 'remove_edge' ? out.graph.edges : out.facts;
        const idx = list.findIndex((x) => x.id === op.id);
        if (idx < 0) issues.push(err('CGF-E205', `${op.op}: "${op.id}" not found`, i)); else if (guard(list[idx], i)) list.splice(idx, 1);
        break;
      }
      case 'set_epistemic': {
        const el = out.graph.nodes.find((n) => n.id === op.id) ?? out.graph.edges.find((e) => e.id === op.id) ?? out.facts.find((f) => f.id === op.id);
        if (!el) { issues.push(err('CGF-E205', `element "${op.id}" not found`, i)); break; }
        if (!guard(el, i)) break;
        const from = effectiveStatus(el, doc);
        if (!isAuthor && !TRANSITIONS[from]?.includes(op.status)) { issues.push(err('CGF-E207', `illegal epistemic transition ${from} → ${op.status} for actor "${patch.actor.kind}"`, i)); break; }
        if (AUTOMATED.includes(patch.actor.kind) && ['confirmed', 'refuted'].includes(op.status)) { issues.push(err('CGF-E207', `actor "${patch.actor.kind}" may not set status ${op.status}; confirming and refuting is done by a person`, i)); break; }
        el.epistemic = { ...(el.epistemic ?? {}), status: op.status, asserted_by: patch.actor.kind };
        if (patch.actor.id) el.epistemic.actor_id = patch.actor.id; else delete el.epistemic.actor_id;
        if (op.confidence !== undefined) el.epistemic.confidence = op.confidence;
        if (op.rationale) el.epistemic.rationale = op.rationale;
        if (patch.session_ref && ['confirmed', 'refuted'].includes(op.status)) el.epistemic.established_in = patch.session_ref;
        break;
      }
      case 'add_session': case 'add_assessment': {
        const key = op.op === 'add_session' ? 'sessions' : 'assessments';
        out[key] ??= [];
        const item = op.op === 'add_session' ? op.session : op.assessment;
        if (out[key].some((x) => x.id === item.id)) { issues.push(err('CGF-E100', `${key}: "${item.id}" already exists`, i)); break; }
        // Session records belong to the author of a case; a non-author may add an assessment only as its own, non-established statement.
        if (protectsTruth && key === 'sessions') { issues.push(err('CGF-E209', `actor "${patch.actor.kind}" may not add session records to a ${doc.meta.role} document`, i)); break; }
        if (protectsTruth && key === 'assessments') {
          if (!item.epistemic?.status) { issues.push(err('CGF-E204', `an assessment added by actor "${patch.actor.kind}" must state epistemic.status`, i)); break; }
          const before = issues.length; checkNewElement(item, i); if (issues.length > before) break;
        }
        out[key].push(clone(item));
        break;
      }
      case 'update_session': case 'update_assessment': {
        const list = op.op === 'update_session' ? (out.sessions ??= []) : (out.assessments ??= []);
        const idx = list.findIndex((x) => x.id === op.id);
        if (idx < 0) { issues.push(err('CGF-E205', `${op.op}: "${op.id}" not found`, i)); break; }
        if ('id' in op.merge) { issues.push(err('CGF-E206', 'id cannot be changed by a merge', i)); break; }
        if (protectsTruth && (op.op === 'update_session' || !ownedByActor(list[idx]))) { issues.push(err('CGF-E209', `actor "${patch.actor.kind}" may not change ${op.op === 'update_session' ? 'session' : 'assessment'} "${op.id}" of a ${doc.meta.role} document`, i)); break; }
        let next;
        try { next = mergePatch(list[idx], op.merge); } catch (e) { issues.push(err('CGF-E201', e.message, i)); break; }
        // An assessment is an element like any other (09 §1 rule 4): the same status and authorship rules as update_node.
        if (op.op === 'update_assessment' && !isAuthor) {
          const newStatus = effectiveStatus(next, doc), oldStatus = effectiveStatus(list[idx], doc);
          if (newStatus !== oldStatus && !TRANSITIONS[oldStatus]?.includes(newStatus)) { issues.push(err('CGF-E207', `illegal epistemic transition ${oldStatus} → ${newStatus} for actor "${patch.actor.kind}"`, i)); break; }
          if (AUTOMATED.includes(patch.actor.kind) && newStatus !== oldStatus && ['confirmed', 'refuted'].includes(newStatus)) { issues.push(err('CGF-E207', `actor "${patch.actor.kind}" may not set status ${newStatus}`, i)); break; }
          if (protectsTruth && next.epistemic?.asserted_by !== patch.actor.kind) { issues.push(err('CGF-E204', `actor "${patch.actor.kind}" may not change who asserted "${op.id}"`, i)); break; }
        }
        list[idx] = next;
        break;
      }
      case 'remove_assessment': {
        const list = out.assessments ?? [];
        const idx = list.findIndex((x) => x.id === op.id);
        if (idx < 0) { issues.push(err('CGF-E205', `assessment "${op.id}" not found`, i)); break; }
        if (protectsTruth && !ownedByActor(list[idx])) { issues.push(err('CGF-E209', `actor "${patch.actor.kind}" may not remove assessment "${op.id}" of a ${doc.meta.role} document`, i)); break; }
        list.splice(idx, 1);
        for (const s of out.sessions ?? []) if (s.assessments) s.assessments = s.assessments.filter((x) => x !== op.id);
        break;
      }
      case 'update_document': {
        if (protectsTruth) { issues.push(err('CGF-E209', `actor "${patch.actor.kind}" may not change meta or case of a ${doc.meta.role} document`, i)); break; }
        try {
          if (op.merge.meta) out.meta = mergePatch(out.meta, op.merge.meta);
          if (op.merge.case) out.case = mergePatch(out.case, op.merge.case);
        } catch (e) { issues.push(err('CGF-E201', e.message, i)); }
        break;
      }
    }
  });
  if (issues.length) return { ok: false, doc, issues };
  out.revision = (doc.revision ?? 1) + 1;
  // A sealed or final document that is changed becomes 'amended' and is re-sealed (spec/08 §7, 09 §1).
  if (out.meta.status === 'final') out.meta.status = 'amended';
  // Signatures were made over the previous state and no longer verify; the new state may be re-signed (spec/08 §7a).
  if (out.meta.signatures) delete out.meta.signatures;
  // meta.modified is part of the sealed content: set it before the digest is recomputed.
  if (patch.created) out.meta.modified = patch.created;
  if (out.meta.integrity) out.meta.integrity = { ...out.meta.integrity, digest: computeDigest(out) };
  // Validate what will actually be written, not the in-memory object.
  const check = validateDocument(JSON.parse(JSON.stringify(out)));
  // digest of the new state: the base_digest of the next patch in the chain
  // Atomic (09 §1 rule 1): when the result does not validate, the caller gets the unchanged document back.
  if (!check.valid) return { ok: false, doc, issues: check.issues };
  return { ok: true, doc: out, issues: check.issues, digest: computeDigest(out) };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const oi = args.indexOf('--out');
  const outPath = oi >= 0 ? args[oi + 1] : null;
  const files = args.filter((a, i) => !a.startsWith('--') && (oi < 0 || (i !== oi + 1)));
  const [docF, patchF] = files;
  if (!docF || !patchF) { console.error('usage: patch.mjs document.json patch.json [--out result.json]'); process.exit(2); }
  const res = applyPatch(readStrictFile(docF), readStrictFile(patchF));
  for (const x of res.issues) console.log(`${x.level.toUpperCase().padEnd(7)} ${x.code} ${x.path}  ${x.message}`);
  if (res.ok && outPath) fs.writeFileSync(outPath, JSON.stringify(res.doc, null, 2));
  console.log(res.ok ? `patch applied; new revision ${res.doc.revision}` : 'patch rejected');
  process.exit(res.ok ? 0 : 1);
}
