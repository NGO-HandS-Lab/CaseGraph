#!/usr/bin/env node
// CaseGraph Format 1.0 — reference validator.
// Level 1: JSON Schema (schema/casegraph.schema.json + profile schemas)
// Level 2: semantic constraints (errors, codes CGF-E***)
// Level 3: clinical lint (warnings/info, codes CGF-L***)
// Usage: node validate.mjs [--json] [--strict] [--patch] [--keys keys.json] file...
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { computeDigest } from './digest.mjs';
import { verifySignatures } from './sign.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
export const schemaDir = path.resolve(here, '../schema');
import { parseStrict, readStrictFile } from './json-strict.mjs';
const readJson = (p) => JSON.parse(fs.readFileSync(p, 'utf8'));
export { parseStrict };

export const constraints = readJson(path.join(schemaDir, 'constraints.json'));
export const registry = readJson(path.join(schemaDir, 'registry.json'));
export const instruments = new Map(readJson(path.join(schemaDir, 'instruments.json')).instruments.map((x) => [x.id, x]));
const vocab = (o) => (Array.isArray(o) ? o : Object.keys(o).filter((k) => !k.startsWith('_')));
export const REGISTERED_PROFILES = ['cbt', 'cpt', 'jungian', 'systemic', 'opd2', 'child', 'pbt'];

function makeAjv() {
  const ajv = new Ajv2020({ allErrors: true, strict: false, discriminator: true });
  addFormats(ajv);
  return ajv;
}
const ajv = makeAjv();
const mainSchema = readJson(path.join(schemaDir, 'casegraph.schema.json'));
const patchSchema = readJson(path.join(schemaDir, 'patch.schema.json'));
const validateMain = ajv.compile(mainSchema);
const validatePatchSchema = ajv.compile(patchSchema);
const profileSchemas = {};
for (const p of REGISTERED_PROFILES) {
  profileSchemas[p] = readJson(path.join(schemaDir, 'profiles', `${p}.schema.json`));
}
const profileValidators = {}; // `${profile}/${key}` -> fn | null
function profileValidator(profile, key) {
  const k = `${profile}/${key}`;
  if (!(k in profileValidators)) {
    const defs = profileSchemas[profile]?.$defs ?? {};
    if (!defs[key]) profileValidators[k] = null;
    else {
      const a = makeAjv();
      profileValidators[k] = a.compile({ $ref: '#/$defs/' + key, $defs: defs });
    }
  }
  return profileValidators[k];
}

const issue = (level, code, p, message) => ({ level, code, path: p, message });

export const CONFIDENTIALITY_ORDER = ['unrestricted', 'normal', 'restricted', 'very_restricted'];
const maxConf = (a, b) => (CONFIDENTIALITY_ORDER.indexOf(a) >= CONFIDENTIALITY_ORDER.indexOf(b) ? a : b);
/** Effective confidentiality label (spec/04 §3): own label, else document label, else default by data origin; risk nodes at least restricted. */
export function effectiveConfidentiality(el, doc) {
  if (el.security?.confidentiality) return el.security.confidentiality;
  const base = doc?.meta?.security?.confidentiality ?? (['real', 'deidentified'].includes(doc?.meta?.data_origin) ? 'restricted' : 'normal');
  return el.type === 'risk' ? maxConf(base, 'restricted') : base;
}
/** Effective sensitivity categories: own, else implied by risk kind (spec/04 §3). */
export function effectiveCategories(el) {
  if (el.security?.categories) return el.security.categories;
  if (el.type === 'risk' && ['suicide', 'self_harm'].includes(el.kind)) return ['suicide_self_harm'];
  return [];
}
/** Handling obligations: element's own plus the document's (spec/04 §3). */
export function effectiveHandling(el, doc) {
  return [...new Set([...(doc?.meta?.security?.handling ?? []), ...(el.security?.handling ?? [])])];
}
export { canonicalize, computeDigest, seal } from './digest.mjs';

/** Data origins whose content is (or derives from) real people: no implicit "established" (spec/01 §5, CGF-E126). */
export const EXPLICIT_STATUS_ORIGINS = ['real', 'deidentified', 'composite'];
/** True when elements of this document MUST carry an explicit epistemic.status (spec/01 §5). */
// A snapshot always states its statuses (its writer MUST materialise them, 01 §5); a template of a non-fictional origin
// is treated like a case, so that relabelling a real case as a template does not bring the implicit default back.
export const requiresExplicitStatus = (doc) => doc?.meta?.role === 'snapshot' || (['case', 'template'].includes(doc?.meta?.role) && EXPLICIT_STATUS_ORIGINS.includes(doc?.meta?.data_origin));
/**
 * Effective epistemic status of an element (spec/01 §5): explicit, else by document role and data origin.
 * Formulations and snapshots default to hypothesized; fictional cases and templates to established;
 * real, deidentified and composite cases have no implicit default — a missing status is treated as
 * "reported" (never as fact) and is a Level 2 error (CGF-E126).
 */
export function effectiveStatus(el, doc) {
  if (el.epistemic?.status) return el.epistemic.status;
  if (['formulation', 'snapshot'].includes(doc?.meta?.role)) return 'hypothesized';
  if (EXPLICIT_STATUS_ORIGINS.includes(doc?.meta?.data_origin)) return 'reported';
  return 'established';
}

// Placeholder free text (spec/12 §2, CGF-L022): fewer than two letters, or a conventional filler word.
const PLACEHOLDER_WORDS = new Set(['x', 'xx', 'xxx', 'tbd', 'todo', 'tba', 'n/a', 'na', 'none', 'test', 'lorem', 'ipsum', 'placeholder', 'asdf', 'foo', 'bar', 'abc', 'тест', 'ххх']);
export function isPlaceholderText(s) {
  if (typeof s !== 'string') return false;
  const t = s.normalize('NFKC').trim().toLowerCase();
  if ((t.match(/\p{L}/gu) ?? []).length < 2) return true;
  if (PLACEHOLDER_WORDS.has(t.replace(/[.\s!?…-]+$/u, ''))) return true;
  return /^(.)\1+$/u.test(t.replace(/\s+/g, ''));
}
const TEXT_MEMBERS = ['label', 'description', 'statement', 'verbatim', 'definition', 'interpretation', 'task', 'risk_formulation', 'text'];
/** Free-text members of an element that are placeholders. */
export function placeholderMembers(el) {
  return TEXT_MEMBERS.filter((k) => typeof el[k] === 'string' && isPlaceholderText(el[k]));
}

function ajvIssues(errors, prefix = '') {
  return (errors ?? [])
    .filter((e) => e.keyword !== 'discriminator' || true)
    .map((e) => issue('error', 'CGF-E001', prefix + (e.instancePath || '/'), `${e.message}${e.params && Object.keys(e.params).length ? ' ' + JSON.stringify(e.params) : ''}`));
}

const allTypes = constraints.node_types;
const expand = (v) => (v === 'ALL' ? allTypes : v);

export function edgeAllowed(edgeType, sType, tType) {
  const c = constraints.edge_types[edgeType];
  if (!c) return false;
  if (c.pairs) return c.pairs.some(([s, t]) => s === sType && t === tType);
  if (edgeType === 'part_of') return sType === tType || tType === 'diagnosis' || tType === 'formulation';
  return expand(c.source).includes(sType) && expand(c.target).includes(tType);
}

function findCycle(edges, type) {
  const adj = new Map();
  for (const e of edges) if (e.type === type) (adj.get(e.source) ?? adj.set(e.source, []).get(e.source)).push(e.target);
  // Iterative depth-first search: a long chain (thousands of precedes edges) must not overflow the call stack.
  const state = new Map();   // 1 = on the current path, 2 = finished
  for (const start of adj.keys()) {
    if (state.has(start)) continue;
    const stack = [[start, 0]];
    state.set(start, 1);
    while (stack.length) {
      const frame = stack.at(-1);
      const next = (adj.get(frame[0]) ?? []).at(frame[1]);
      frame[1] += 1;
      if (next === undefined) { state.set(frame[0], 2); stack.pop(); continue; }
      if (state.get(next) === 1) return true;
      if (!state.has(next)) { state.set(next, 1); stack.push([next, 0]); }
    }
  }
  return false;
}

const hasOpenVocab = (value, allowed) => typeof value !== 'string' || allowed.includes(value) || value.includes(':') || value.startsWith('x-');

/** MINOR version this validator implements (spec/08 §3). */
export const SUPPORTED_MINOR = 0;

export function validateDocument(doc, opts = {}) {
  const out = [];
  // A document of a higher MINOR may use members this validator does not know: it is not judged by an older schema.
  const ver = typeof doc?.cgf_version === 'string' ? /^1\.(0|[1-9][0-9]*)$/.exec(doc.cgf_version) : null;
  if (ver && Number(ver[1]) > SUPPORTED_MINOR) return finish([issue('error', 'CGF-E002', '/cgf_version', `document is written for CGF ${doc.cgf_version}; this validator implements 1.${SUPPORTED_MINOR}`)]);
  if (!validateMain(doc)) {
    out.push(...ajvIssues(validateMain.errors));
    return finish(out); // structural errors make semantic checks unreliable
  }

  const nodes = doc.graph.nodes;
  const edges = doc.graph.edges;
  const facts = doc.facts ?? [];
  const sessions = doc.sessions ?? [];
  const assessments = doc.assessments ?? [];

  // --- ids -------------------------------------------------------------
  const ids = new Map();
  const reg = (id, where) => {
    if (ids.has(id)) out.push(issue('error', 'CGF-E100', where, `duplicate id "${id}" (also at ${ids.get(id)})`));
    else ids.set(id, where);
  };
  nodes.forEach((n, i) => reg(n.id, `/graph/nodes/${i}`));
  edges.forEach((e, i) => reg(e.id, `/graph/edges/${i}`));
  facts.forEach((f, i) => reg(f.id, `/facts/${i}`));
  assessments.forEach((a, i) => reg(a.id, `/assessments/${i}`));
  const sessionIds = new Set();
  sessions.forEach((s, i) => {
    if (sessionIds.has(s.id)) out.push(issue('error', 'CGF-E100', `/sessions/${i}`, `duplicate session id "${s.id}"`));
    sessionIds.add(s.id);
  });
  const nodeById = new Map(nodes.map((n) => [n.id, n]));
  const edgeById = new Map(edges.map((e) => [e.id, e]));

  // --- edges ----------------------------------------------------------
  edges.forEach((e, i) => {
    const p = `/graph/edges/${i}`;
    const s = nodeById.get(e.source);
    const t = nodeById.get(e.target);
    if (!s) out.push(issue('error', 'CGF-E101', p + '/source', `source "${e.source}" is not a node`));
    if (!t) out.push(issue('error', 'CGF-E101', p + '/target', `target "${e.target}" is not a node`));
    if (e.source === e.target) out.push(issue('error', 'CGF-E113', p, 'self-loop edges are not allowed'));
    if (s && t && !edgeAllowed(e.type, s.type, t.type)) {
      out.push(issue('error', 'CGF-E102', p, `edge type "${e.type}" cannot connect ${s.type} → ${t.type}`));
    }
  });
  for (const type of ['part_of', 'precedes']) {
    if (findCycle(edges, type)) out.push(issue('error', 'CGF-E106', '/graph/edges', `"${type}" edges form a cycle`));
  }

  // --- facts ---------------------------------------------------------
  facts.forEach((f, i) => {
    if (!nodeById.has(f.subject) && !edgeById.has(f.subject)) {
      out.push(issue('error', 'CGF-E103', `/facts/${i}/subject`, `fact subject "${f.subject}" is not a node or edge`));
    }
  });

  // --- case.clients ----------------------------------------------------
  const clientSet = new Set(doc.case.clients);
  doc.case.clients.forEach((id, i) => {
    const n = nodeById.get(id);
    if (!n || n.type !== 'person') out.push(issue('error', 'CGF-E104', `/case/clients/${i}`, `"${id}" must be the id of a person node`));
  });
  nodes.forEach((n, i) => {
    if (n.type === 'person' && n.is_client === true && !clientSet.has(n.id)) {
      out.push(issue('error', 'CGF-E105', `/graph/nodes/${i}`, `person "${n.id}" has is_client=true but is not listed in case.clients`));
    }
    if (n.type === 'person' && n.is_client !== true && clientSet.has(n.id)) {
      out.push(issue('error', 'CGF-E105', `/graph/nodes/${i}`, `person "${n.id}" is listed in case.clients but does not have is_client=true`));
    }
  });

  // --- element-level reference checks -------------------------------------
  const isPerson = (id) => nodeById.get(id)?.type === 'person';
  const explicit = requiresExplicitStatus(doc);
  const checkEl = (el, p, needsStatus = true) => {
    if (explicit && needsStatus && !el.epistemic?.status) {
      out.push(issue('error', 'CGF-E126', p + '/epistemic', `"${el.id}" has no epistemic.status; in a ${doc.meta.data_origin} case every node, edge and fact MUST state how it is known`));
    }
    if (doc.meta.role === 'formulation' && el.epistemic?.status === 'established') {
      out.push(issue('error', 'CGF-E120', p + '/epistemic/status', '"established" is reserved for case, snapshot and template documents; use reported, hypothesized or confirmed'));
    }
    for (const k of ['known_by', 'hidden_from']) for (const r of el.disclosure?.[k] ?? []) {
      if (!isPerson(r)) out.push(issue('error', 'CGF-E122', `${p}/disclosure/${k}`, `"${r}" is not a person node`));
    }
    const dIn = el.disclosure?.disclosed_in;
    if (dIn && !sessionIds.has(dIn)) out.push(issue('error', 'CGF-E110', p + '/disclosure/disclosed_in', `unknown session "${dIn}"`));
    const est = el.epistemic?.established_in;
    if (est && !sessionIds.has(est)) out.push(issue('error', 'CGF-E110', p + '/epistemic/established_in', `unknown session "${est}"`));
  };
  nodes.forEach((n, i) => {
    checkEl(n, `/graph/nodes/${i}`);
    if (n.type === 'intervention' && n.performed_in && !sessionIds.has(n.performed_in)) out.push(issue('error', 'CGF-E110', `/graph/nodes/${i}/performed_in`, `unknown session "${n.performed_in}"`));
    if (n.type === 'homework' && n.assigned_in && !sessionIds.has(n.assigned_in)) out.push(issue('error', 'CGF-E110', `/graph/nodes/${i}/assigned_in`, `unknown session "${n.assigned_in}"`));
    if (n.type === 'process') {
      for (const r of n.observed_in ?? []) if (!sessionIds.has(r)) out.push(issue('error', 'CGF-E110', `/graph/nodes/${i}/observed_in`, `unknown session "${r}"`));
      if (n.toward && !isPerson(n.toward)) out.push(issue('error', 'CGF-E122', `/graph/nodes/${i}/toward`, `"${n.toward}" is not a person node`));
    }
  });
  edges.forEach((e, i) => checkEl(e, `/graph/edges/${i}`));
  facts.forEach((f, i) => checkEl(f, `/facts/${i}`));
  const assessmentIds = new Set(assessments.map((x) => x.id));
  sessions.forEach((s, i) => {
    const p = `/sessions/${i}`;
    // In a document derived from a base (meta.base), disclosed and themes refer to the base case (spec/05 §1).
    const baseIds = doc.meta.base ? (opts.base ? new Set([...opts.base.graph.nodes, ...opts.base.graph.edges, ...(opts.base.facts ?? [])].map((x) => x.id)) : null) : ids;
    for (const k of ['disclosed', 'themes']) if (baseIds) for (const r of s[k] ?? []) if (!baseIds.has(r)) out.push(issue('error', 'CGF-E110', `${p}/${k}`, `"${r}" is not a known element`));
    for (const r of s.homework ?? []) if (nodeById.get(r)?.type !== 'homework') out.push(issue('error', 'CGF-E110', `${p}/homework`, `"${r}" is not a homework node`));
    for (const r of s.assessments ?? []) if (!assessmentIds.has(r)) out.push(issue('error', 'CGF-E110', `${p}/assessments`, `"${r}" is not an assessment`));
    for (const r of s.participants ?? []) if (!isPerson(r)) out.push(issue('error', 'CGF-E123', `${p}/participants`, `"${r}" is not a person node`));
  });
  assessments.forEach((x, i) => {
    const p = `/assessments/${i}`;
    if (!isPerson(x.subject)) out.push(issue('error', 'CGF-E123', `${p}/subject`, `"${x.subject}" is not a person node`));
    if (x.informant && !isPerson(x.informant)) out.push(issue('error', 'CGF-E123', `${p}/informant`, `"${x.informant}" is not a person node`));
    for (const r of x.targets ?? []) if (!ids.has(r)) out.push(issue('error', 'CGF-E123', `${p}/targets`, `"${r}" is not a known element`));
    if (x.session && !sessionIds.has(x.session)) out.push(issue('error', 'CGF-E110', `${p}/session`, `unknown session "${x.session}"`));
    const outOfRange = (sc) => sc && sc.value !== undefined && sc.min !== undefined && sc.max !== undefined && (sc.value < sc.min || sc.value > sc.max);
    if (outOfRange(x.score)) out.push(issue('error', 'CGF-E124', `${p}/score`, 'score value is outside [min, max]'));
    (x.subscales ?? []).forEach((sc, j) => { if (outOfRange(sc.score ?? sc)) out.push(issue('error', 'CGF-E124', `${p}/subscales/${j}`, 'subscale score value is outside [min, max]')); });
    checkEl(x, p, false);
  });

  // --- meta / profiles ---------------------------------------------------
  if ((doc.meta.role === 'formulation' || doc.meta.role === 'snapshot') && !doc.meta.base) {
    out.push(issue('error', 'CGF-E111', '/meta/base', `meta.base is required when role is "${doc.meta.role}"`));
  }
  const declared = new Set((doc.profiles ?? []).map((p) => p.id));
  for (const p of declared) {
    if (!REGISTERED_PROFILES.includes(p) && !p.includes('.') && !p.startsWith('x-')) out.push(issue('error', 'CGF-E108', '/profiles', `unregistered profile "${p}" must use a reverse-DNS or x- id`));
  }
  const checkExt = (el, p, key) => {
    for (const [ns, val] of Object.entries(el.extensions ?? {})) {
      if (REGISTERED_PROFILES.includes(ns)) {
        if (!declared.has(ns)) { out.push(issue('error', 'CGF-E108', `${p}/extensions/${ns}`, `profile "${ns}" is used but not declared in "profiles"`)); continue; }
        const v = profileValidator(ns, key);
        if (!v) out.push(issue('error', 'CGF-E109', `${p}/extensions/${ns}`, `profile "${ns}" defines no extension for ${key}`));
        else if (!v(val)) out.push(...ajvIssues(v.errors, `${p}/extensions/${ns}`).map((x) => ({ ...x, code: 'CGF-E109' })));
      } else if (!ns.includes('.') && !ns.startsWith('x-')) {
        out.push(issue('error', 'CGF-E108', `${p}/extensions/${ns}`, `unregistered namespace "${ns}" must use a reverse-DNS or x- prefix`));
      } else if (ns.includes('.') && !declared.has(ns)) {
        out.push(issue('error', 'CGF-E108', `${p}/extensions/${ns}`, `namespace "${ns}" is used but not declared in "profiles" (07 §2)`));
      }
    }
  };
  checkExt(doc, '', 'document');
  // person references inside registered profile data (spec/06)
  for (const r of doc.extensions?.child?.informants ?? []) if (!isPerson(r)) out.push(issue('error', 'CGF-E122', '/extensions/child/informants', `"${r}" is not a person node`));
  sessions.forEach((s, i) => { for (const r of s.extensions?.child?.present_guardians ?? []) if (!isPerson(r)) out.push(issue('error', 'CGF-E122', `/sessions/${i}/extensions/child/present_guardians`, `"${r}" is not a person node`)); });
  edges.forEach((e, i) => { const r = e.extensions?.systemic?.triangulated_with; if (r && !isPerson(r)) out.push(issue('error', 'CGF-E122', `/graph/edges/${i}/extensions/systemic/triangulated_with`, `"${r}" is not a person node`)); });
  nodes.forEach((n, i) => { const r = n.extensions?.jungian?.complex_ref; if (r && !nodeById.has(r)) out.push(issue('error', 'CGF-E110', `/graph/nodes/${i}/extensions/jungian/complex_ref`, `"${r}" is not a node`)); });
  // --- privacy rules of 11 -----------------------------------------------
  if (doc.meta.data_origin === 'real') sessions.forEach((s, i) => {
    if (s.transcript?.excerpts?.length && !s.transcript.consent_reference) out.push(issue('error', 'CGF-E128', `/sessions/${i}/transcript`, 'transcript excerpts of a real case need consent_reference (11 §6)'));
  });
  nodes.forEach((n, i) => checkExt(n, `/graph/nodes/${i}`, `node_${n.type}`));
  edges.forEach((e, i) => checkExt(e, `/graph/edges/${i}`, `edge_${e.type}`));
  facts.forEach((f, i) => checkExt(f, `/facts/${i}`, 'fact'));
  sessions.forEach((s, i) => checkExt(s, `/sessions/${i}`, 'session'));
  assessments.forEach((x, i) => checkExt(x, `/assessments/${i}`, 'assessment'));
  // --- integrity (reported separately; not a validity condition, spec/08 §7, 10 §1) ---
  let integrity = 'absent';
  if (doc.meta.integrity) {
    integrity = doc.meta.integrity.digest === computeDigest(doc) ? 'verified' : 'mismatch';
    if (integrity === 'mismatch') out.push(issue('integrity', 'CGF-E125', '/meta/integrity', 'document content does not match meta.integrity.digest (changed after sealing, or edited without re-sealing). A digest detects change; it does not prove who made it.'));
  }

  // --- Level 3 lint --------------------------------------------------------
  lint(doc, nodes, edges, nodeById, out);
  return { ...finish(out), integrity };
}

function lint(doc, nodes, edges, nodeById, out) {
  const outE = (id, type) => edges.filter((e) => e.source === id && (!type || e.type === type));
  const inE = (id, type) => edges.filter((e) => e.target === id && (!type || e.type === type));
  nodes.forEach((n, i) => {
    const p = `/graph/nodes/${i}`;
    if (n.type === 'goal' && !outE(n.id, 'addresses').some((e) => nodeById.get(e.target)?.type === 'request')) {
      out.push(issue('warning', 'CGF-L001', p, `goal "${n.id}" does not address any request`));
    }
    if (n.type === 'request' || n.type === 'goal') {
      const owners = inE(n.id, 'owns').length;
      if (owners !== 1) out.push(issue('warning', 'CGF-L002', p, `${n.type} "${n.id}" should have exactly one owns edge (has ${owners})`));
    }
    if (n.type === 'risk' && ['moderate', 'high', 'imminent'].includes(n.level) && n.status === 'active') {
      const protective = inE(n.id, 'influences').some((e) => e.mechanism === 'protects_against');
      if (!protective) out.push(issue('warning', 'CGF-L003', p, `active ${n.level} risk "${n.id}" has no protective factor (influences/protects_against)`));
    }
    if (n.epistemic?.status === 'confirmed' && !inE(n.id, 'evidence').some((e) => e.stance === 'supports') && !n.epistemic?.established_in) {
      out.push(issue('warning', 'CGF-L004', p, `confirmed element "${n.id}" has neither supporting evidence nor established_in`));
    }
    if (!edges.some((e) => e.source === n.id || e.target === n.id) && nodes.length > 1) {
      out.push(issue('warning', 'CGF-L005', p, `node "${n.id}" is not connected to any edge`));
    }
    if (n.type === 'person' && n.is_client && !outE(n.id, 'owns').some((e) => nodeById.get(e.target)?.type === 'request')) {
      out.push(issue('warning', 'CGF-L015', p, `client "${n.id}" owns no request`));
    }
    const cp = n.clinical_presentation;
    for (const d of cp?.defense_mechanisms ?? []) if (!hasOpenVocab(d, vocab(registry.defense_mechanisms))) out.push(issue('info', 'CGF-L010', p + '/clinical_presentation/defense_mechanisms', `defence mechanism "${d}" is outside the registry`));
    const att = cp?.attachment;
    if (att?.framework && att.category && !hasOpenVocab(att.category, registry.attachment[att.framework] ?? [])) out.push(issue('info', 'CGF-L010', p + '/clinical_presentation/attachment', `attachment category "${att.category}" is not defined for framework ${att.framework}`));
    if (n.type === 'risk' && n.status === 'active' && !n.risk_formulation) out.push(issue('warning', 'CGF-L020', p, `active risk "${n.id}" has no risk_formulation`));
    if (n.type === 'emotion' && !hasOpenVocab(n.emotion, registry.emotions)) out.push(issue('info', 'CGF-L010', p + '/emotion', `emotion "${n.emotion}" is outside the registry`));
  });
  // placeholder text (spec/12 §2): structural checks must not be passed by filler
  const textual = [...nodes.map((x, i) => [x, `/graph/nodes/${i}`]), ...edges.map((x, i) => [x, `/graph/edges/${i}`]), ...(doc.facts ?? []).map((x, i) => [x, `/facts/${i}`])];
  for (const [el, p] of textual) for (const k of placeholderMembers(el)) out.push(issue('warning', 'CGF-L022', `${p}/${k}`, `"${el.id}".${k} looks like placeholder text`));
  // implausible influence mechanisms (spec/03): resources protect, they do not cause problems
  edges.forEach((e, i) => {
    if (e.type === 'influences' && nodeById.get(e.source)?.type === 'resource' && ['predisposes', 'triggers', 'causes', 'maintains', 'reinforces', 'exacerbates'].includes(e.mechanism)) {
      out.push(issue('warning', 'CGF-L023', `/graph/edges/${i}`, `resource "${e.source}" ${e.mechanism} "${e.target}": a resource that worsens a problem is better modelled as a barrier or behaviour`));
    }
  });
  // formulations are compared only through explicit alignment (spec/12 §5)
  if (doc.meta.role === 'formulation') nodes.forEach((n, i) => {
    if (!n.aligns_with && !(n.type === 'person' && doc.case.clients.includes(n.id))) out.push(issue('info', 'CGF-L021', `/graph/nodes/${i}`, `formulation node "${n.id}" has no aligns_with; it will be counted as having no counterpart in the base`));
  });
  // privacy and provenance lints (11 §1, 09 §4, 04 §1, 01 §6)
  if (doc.meta.data_origin === 'deidentified' && !doc.meta.privacy?.deidentification_method) out.push(issue('warning', 'CGF-L026', '/meta/privacy', 'a deidentified document should state meta.privacy.deidentification_method'));
  const allEls = [...nodes.map((x, i) => [x, `/graph/nodes/${i}`]), ...edges.map((x, i) => [x, `/graph/edges/${i}`]), ...(doc.facts ?? []).map((x, i) => [x, `/facts/${i}`])];
  const sessionById = new Map((doc.sessions ?? []).map((s) => [s.id, s]));
  for (const [el, p] of allEls) {
    if (el.epistemic?.status === 'established' && (el.epistemic.asserted_by === 'ai' || el.epistemic.source === 'ai_generated')) out.push(issue('warning', 'CGF-L027', p + '/epistemic', `"${el.id}" is established but asserted by or generated by AI; AI content is not established unless an author adopts it (09 §4)`));
    const dIn = el.disclosure?.disclosed_in;
    if (dIn && sessionById.has(dIn) && !(sessionById.get(dIn).disclosed ?? []).includes(el.id)) out.push(issue('warning', 'CGF-L028', p + '/disclosure/disclosed_in', `"${el.id}" says it was disclosed in session "${dIn}", which does not list it in disclosed`));
    if (!nodeById.has(el.id) && el.epistemic?.status === 'confirmed' && !el.epistemic.established_in) out.push(issue('warning', 'CGF-L004', p, `confirmed element "${el.id}" has no established_in`));
  }
  // signatures (spec/08 §7a): a signature is authority only when its signer is a listed author
  const authorIdsL = new Set((doc.meta.authors ?? []).filter((x) => (x.role ?? 'author') === 'author' && x.identifier).map((x) => x.identifier));
  (doc.meta.signatures ?? []).forEach((sg, i) => {
    if (!authorIdsL.has(sg.signer)) out.push(issue('warning', 'CGF-L025', `/meta/signatures/${i}`, `signer "${sg.signer}" is not an identifier of an author in meta.authors`));
  });
  if (doc.meta.signatures && !doc.meta.integrity) out.push(issue('warning', 'CGF-L025', '/meta/signatures', 'signatures without meta.integrity cannot be verified'));
  // no_ai_processing leakage through unlabelled free text (spec/04 §3 rule 7)
  for (const [w, p, msg] of noAiLeaks(doc)) out.push(issue('warning', 'CGF-L024', p, msg));
  // security-label lints (spec/04 §3)
  const realish = ['real', 'deidentified'].includes(doc.meta.data_origin);
  const all = [...nodes.map((x, i) => [x, `/graph/nodes/${i}`]), ...edges.map((x, i) => [x, `/graph/edges/${i}`]), ...(doc.facts ?? []).map((x, i) => [x, `/facts/${i}`]), ...(doc.assessments ?? []).map((x, i) => [x, `/assessments/${i}`])];
  for (const [el, p] of all) {
    const conf = effectiveConfidentiality(el, doc);
    if (conf === 'unrestricted' && effectiveCategories(el).length) out.push(issue('warning', 'CGF-L016', p, `element "${el.id}" carries sensitive categories but is labelled unrestricted`));
    else if (conf === 'unrestricted' && realish) out.push(issue('warning', 'CGF-L017', p, `element "${el.id}" of a ${doc.meta.data_origin} case is labelled unrestricted`));
  }
  // instrument registry lints (spec/05 §3)
  (doc.assessments ?? []).forEach((x, i) => {
    const p = `/assessments/${i}`;
    const rid = x.instrument.registry_id;
    if (!rid) return;
    const reg = instruments.get(rid);
    if (!reg) { out.push(issue('info', 'CGF-L018', p + '/instrument/registry_id', `"${rid}" is not in the instrument registry`)); return; }
    const v = x.score?.value;
    if (v !== undefined && reg.score && (v < reg.score.min || v > reg.score.max)) out.push(issue('warning', 'CGF-L019', p + '/score', `score ${v} is outside the registered range ${reg.score.min}-${reg.score.max} of ${reg.name}`));
  });
  const seen = new Map();
  edges.forEach((e, i) => {
    const p = `/graph/edges/${i}`;
    const k = `${e.type}|${e.source}|${e.target}|${e.kind ?? ''}|${e.mechanism ?? ''}`;
    if (seen.has(k)) out.push(issue('warning', 'CGF-L006', p, `duplicate edge of ${seen.get(k)}`));
    else seen.set(k, p);
    if (e.type === 'relationship') {
      if (e.quality && !hasOpenVocab(e.quality, vocab(registry.genogram_qualities))) out.push(issue('info', 'CGF-L010', p + '/quality', `relationship quality "${e.quality}" is outside the registry`));
      if (!hasOpenVocab(e.kind, Object.keys(registry.relationship_kinds))) out.push(issue('info', 'CGF-L010', p + '/kind', `relationship kind "${e.kind}" is outside the registry`));
      const meta = registry.relationship_kinds[e.kind];
      const rev = `${e.type}|${e.target}|${e.source}|${e.kind ?? ''}|`;
      if (meta?.symmetric && seen.has(rev)) out.push(issue('warning', 'CGF-L012', p, `symmetric relationship "${e.kind}" is declared in both directions`));
      if (meta?.inverse) {
        const dup = edges.find((o) => o !== e && o.type === 'relationship' && o.source === e.target && o.target === e.source && o.kind === meta.inverse);
        if (dup) out.push(issue('warning', 'CGF-L012', p, `"${e.kind}" duplicates its inverse edge "${dup.id}"`));
      }
    }
  });
}

/**
 * Places where content of a no_ai_processing element may leak into material that would be sent to an AI system:
 * unlabelled sessions that list it in themes/disclosed, and unlabelled free text that mentions its label.
 * Heuristic (spec/04 §3 rule 7); free text can never be cleaned by labels alone.
 */
export function noAiLeaks(doc) {
  const res = [];
  const marked = [...doc.graph.nodes, ...doc.graph.edges, ...(doc.facts ?? [])].filter((el) => effectiveHandling(el, doc).includes('no_ai_processing'));
  if (!marked.length || (doc.meta.security?.handling ?? []).includes('no_ai_processing')) return res;
  const ids = new Set(marked.map((m) => m.id));
  const words = (x) => String(x ?? '').toLowerCase().split(/[^\p{L}\p{N}]+/u).filter(Boolean);
  const names = new Set(doc.graph.nodes.filter((n) => n.type === 'person').flatMap((n) => [n.label, n.identity?.name, n.identity?.surname].flatMap(words)));
  const phrases = marked.map((m) => m.label).filter((x) => typeof x === 'string' && x.trim().length >= 5).map((x) => x.trim().toLowerCase());
  const tokenCandidates = [...new Set(marked.flatMap((m) => [m.label, m.text, m.description, m.statement].flatMap(words)))].filter((w) => w.length >= 6 && !names.has(w));
  const blocked = (sec) => (sec?.handling ?? []).includes('no_ai_processing');
  let terms = [];
  const mention = (text) => { const t = String(text ?? '').toLowerCase(); const ws = words(t); return terms.find((w) => (w.includes(' ') || w.length > 20 ? t.includes(w) : ws.includes(w))); };
  const texts = [];
  if (!blocked(doc.case.summary_security)) texts.push([doc.case.presenting_summary, '/case/presenting_summary'], [doc.case.referral?.reason, '/case/referral/reason'], [doc.case.treatment_context?.setting_note, '/case/treatment_context/setting_note']);
  texts.push([doc.meta.summary, '/meta/summary'], [doc.meta.title, '/meta/title'], [(doc.meta.tags ?? []).join(' '), '/meta/tags'], [(doc.meta.content_warnings ?? []).join(' '), '/meta/content_warnings']);
  doc.graph.nodes.forEach((n, i) => { if (!ids.has(n.id) && !blocked(n.security)) for (const k of ['construct', 'technique', 'relation_to_client', 'rationale', 'strategy']) texts.push([n[k], `/graph/nodes/${i}/${k}`]); if (!ids.has(n.id) && !blocked(n.security)) texts.push([n.demographics?.occupation, `/graph/nodes/${i}/demographics/occupation`]); });
  (doc.assessments ?? []).forEach((a, i) => { if (!ids.has(a.id) && !blocked(a.security)) texts.push([a.band, `/assessments/${i}/band`], [a.interpretation, `/assessments/${i}/interpretation`]); });
  doc.graph.nodes.forEach((n, i) => { if (!ids.has(n.id) && !blocked(n.security)) for (const k of TEXT_MEMBERS) texts.push([n[k], `/graph/nodes/${i}/${k}`]); });
  doc.graph.edges.forEach((e, i) => { if (!ids.has(e.id) && !blocked(e.security)) texts.push([e.description, `/graph/edges/${i}/description`], [e.label, `/graph/edges/${i}/label`]); });
  (doc.facts ?? []).forEach((f, i) => { if (!ids.has(f.id) && !blocked(f.security)) texts.push([f.text, `/facts/${i}/text`]); });
  (doc.sessions ?? []).forEach((s, i) => {
    if (blocked(s.security)) return;
    const refs = [...(s.themes ?? []), ...(s.disclosed ?? [])].filter((r) => ids.has(r));
    if (!blocked(s.summary_security ?? s.security)) {
      if (refs.length) res.push(['ref', `/sessions/${i}`, `session "${s.id}" refers to no_ai_processing element(s) ${refs.join(', ')} but its summary is not labelled no_ai_processing`]);
      texts.push([s.summary, `/sessions/${i}/summary`]);
    }
    (s.notes ?? []).forEach((nt, j) => { if (!blocked(nt.security ?? s.security)) texts.push([nt.text, `/sessions/${i}/notes/${j}/text`]); });
  });
  // Distinctive words: long, not a person's name, and rare in the rest of the document (at most 2 texts).
  const live = texts.filter(([t]) => typeof t === 'string' && t.trim());
  const df = new Map(tokenCandidates.map((w) => [w, live.filter(([t]) => words(t).includes(w)).length]));
  terms = [...phrases, ...tokenCandidates.filter((w) => df.get(w) <= 2)];
  for (const [t, p] of live) { const w = mention(t); if (w) res.push(['text', p, `unlabelled text mentions "${w}" from a no_ai_processing element`]); }
  return res;
}

function finish(list) {
  const errors = list.filter((x) => x.level === 'error').length;
  const warnings = list.filter((x) => x.level === 'warning').length;
  return { valid: errors === 0, errors, warnings, issues: list };
}

const validateAlignmentSchema = ajv.compile(readJson(path.join(schemaDir, 'alignment.schema.json')));
/** Adjudicated alignment file (spec/12 §5a). */
export function validateAlignment(al) {
  if (!validateAlignmentSchema(al)) return finish(ajvIssues(validateAlignmentSchema.errors));
  return finish([]);
}

export function validatePatch(patch) {
  if (!validatePatchSchema(patch)) return finish(ajvIssues(validatePatchSchema.errors).map((x) => ({ ...x, code: 'CGF-E201' })));
  return finish([]);
}

// ---------------------------------------------------------------- CLI
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const args = process.argv.slice(2);
  const json = args.includes('--json');
  const strict = args.includes('--strict');
  const asPatch = args.includes('--patch');
  const ki = args.indexOf('--keys');
  const keysFile = ki >= 0 ? args[ki + 1] : null;
  const files = args.filter((a, i) => !a.startsWith('--') && !(ki >= 0 && i === ki + 1));
  if (!files.length) { console.error('usage: validate.mjs [--json] [--strict] [--patch] [--keys keys.json] file...'); process.exit(2); }
  let bad = false;
  const all = {};
  for (const f of files) {
    let res;
    try {
      const d = parseStrict(fs.readFileSync(f, 'utf8')); res = asPatch ? validatePatch(d) : validateDocument(d);
      if (!asPatch && d.meta?.signatures && !keysFile) res.issues.push(issue('info', 'CGF-L029', '/meta/signatures', 'signatures are present but were not verified (no --keys given)'));
      if (!asPatch && keysFile && d.meta?.signatures) {
        res.signatures = verifySignatures(d, readStrictFile(keysFile).keys);
        for (const sg of res.signatures) if (sg.status !== 'verified') res.issues.push(issue('integrity', 'CGF-E127', '/meta/signatures', `signature kid=${sg.kid}: ${sg.status}`));
      }
    }
    catch (err) { res = { valid: false, errors: 1, warnings: 0, issues: [issue('error', err.code ?? 'CGF-E000', '/', err.code ? err.message : `internal error: ${err.message}`)] }; }
    all[f] = res;
    if (!res.valid || (strict && res.warnings)) bad = true;
    if (!json) {
      console.log(`${res.valid ? 'OK  ' : 'FAIL'} ${f}  (${res.errors} error(s), ${res.warnings} warning(s)${res.integrity && res.integrity !== 'absent' ? `; integrity ${res.integrity}` : ''}${res.signatures ? `; signatures ${res.signatures.filter((x) => x.status === 'verified').length}/${res.signatures.length} verified` : ''})`);
      for (const x of res.issues) console.log(`  ${x.level.toUpperCase().padEnd(7)} ${x.code} ${x.path}  ${x.message}`);
    }
  }
  if (json) console.log(JSON.stringify(all, null, 2));
  process.exit(bad ? 1 : 0);
}
