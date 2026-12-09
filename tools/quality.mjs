#!/usr/bin/env node
// Structural quality of a case description (spec/12 Part A): structural completeness level and structural indicators.
// These count what a description contains; they are not validated against expert ratings of formulation quality.
// Usage: node quality.mjs doc.cgf.json [--json]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { effectiveStatus, placeholderMembers, isPlaceholderText, instruments, validateDocument } from './validate.mjs';
import { readStrictFile } from './json-strict.mjs';

const r4 = (x) => (x === null ? null : Math.round(x * 10000) / 10000);
const share = (items, pred) => (items.length ? items.filter(pred).length / items.length : null);

export const LEVELS = ['basic', 'standard', 'comprehensive'];

const PROBLEM_TYPES = ['symptom', 'emotion', 'behavior', 'functioning', 'belief'];
const role = (el, r) => el.formulation_role === r;

/** Completeness checks (normative list: spec/12 §2). */
export function completenessChecks(doc) {
  const N = doc.graph.nodes, E = doc.graph.edges;
  const byId = new Map(N.map((n) => [n.id, n]));
  const clients = doc.case.clients.map((id) => byId.get(id)).filter(Boolean);
  const outE = (id, type) => E.filter((x) => x.source === id && (!type || x.type === type));
  const inE = (id, type) => E.filter((x) => x.target === id && (!type || x.type === type));
  const of = (t) => N.filter((n) => n.type === t);
  const isClient = (id) => doc.case.clients.includes(id);
  const infl = E.filter((e) => e.type === 'influences');
  const claims = [...N, ...E, ...(doc.facts ?? [])].filter((el) => effectiveStatus(el, doc) !== 'established');
  const c = (id, level, passed, text) => ({ id, level, passed: !!passed, text });
  const precipitating = infl.some((e) => e.mechanism === 'triggers' || role(e, 'precipitating')) || N.some((n) => role(n, 'precipitating'));
  const perpetuating = infl.some((e) => ['maintains', 'reinforces'].includes(e.mechanism) || role(e, 'perpetuating')) || N.some((n) => role(n, 'perpetuating'));
  const predisposing = infl.some((e) => e.mechanism === 'predisposes' || role(e, 'predisposing')) || N.some((n) => role(n, 'predisposing'));
  const activeRisks = of('risk').filter((r) => r.status === 'active');
  const factsAbout = (id) => (doc.facts ?? []).some((f) => f.subject === id && !placeholderMembers(f).length);
  // A node "has content" when none of its texts is a placeholder and it says something beyond its label.
  const substantive = (n) => n && !placeholderMembers(n).length && (['description', 'statement', 'verbatim', 'definition', 'interpretation', 'task', 'risk_formulation'].some((k) => typeof n[k] === 'string') || factsAbout(n.id));
  const placeholders = [...N, ...E, ...(doc.facts ?? [])].filter((el) => placeholderMembers(el).length);
  // free text outside elements counts too: case summary, session summaries and notes
  const looseText = [doc.case.presenting_summary, ...(doc.sessions ?? []).flatMap((s) => [s.summary, ...(s.notes ?? []).map((n) => n.text)])].filter((t) => typeof t === 'string');
  const live = (n) => effectiveStatus(n, doc) !== 'refuted';
  const known = (a) => a.instrument.code || a.instrument.uri || (a.instrument.registry_id && instruments.has(a.instrument.registry_id));
  return [
    // Basic: identification and presenting picture
    c('B1', 'basic', clients.every((p) => p.demographics?.age !== undefined || p.demographics?.birth_year !== undefined || p.temporal?.period), 'Every client has an age, birth year or life period.'),
    c('B2', 'basic', clients.some((p) => outE(p.id, 'owns').some((e) => byId.get(e.target)?.type === 'request' && byId.get(e.target).verbatim)), 'A client owns a request recorded in the client\'s words.'),
    c('B3', 'basic', doc.case.presenting_summary, 'case.presenting_summary is given.'),
    c('B4', 'basic', doc.case.setting, 'case.setting is given.'),
    c('B5', 'basic', E.some((e) => e.type === 'has' && isClient(e.source) && PROBLEM_TYPES.includes(byId.get(e.target)?.type)), 'At least one presenting problem (symptom, emotion, behaviour, belief or functioning) is attached to a client.'),
    c('B6', 'basic', placeholders.length === 0 && !looseText.some(isPlaceholderText), 'No label or free text is placeholder text (CGF-L022).'),
    c('B7', 'basic', of('risk').some((r) => inE(r.id, 'has').some((e) => isClient(e.source))) && activeRisks.every((r) => r.risk_formulation), 'Risk has been considered explicitly (a risk node, level "none" allowed), and every active risk has a risk formulation.'),
    // Standard: an explanatory account (5 Ps; Eells comprehensiveness)
    c('S1', 'standard', of('goal').some((g) => outE(g.id, 'addresses').some((e) => byId.get(e.target)?.type === 'request')), 'At least one goal addresses a request.'),
    c('S3', 'standard', of('resource').length > 0 || N.some((n) => role(n, 'protective')), 'At least one protective factor or resource is described.'),
    c('S4', 'standard', of('event').length > 0, 'Relevant history: at least one event.'),
    c('S5', 'standard', E.some((e) => e.type === 'relationship' && (isClient(e.source) || isClient(e.target))), 'Social context: at least one relationship of a client.'),
    c('S6', 'standard', precipitating && perpetuating, 'Explanatory account: at least one precipitating and one perpetuating factor (influences mechanisms or formulation_role).'),
    c('S7', 'standard', claims.every((el) => el.epistemic?.source), 'Every element that is not established states its source.'),
    c('S8', 'standard', of('functioning').length > 0, 'Functioning is described in at least one domain.'),
    // Comprehensive: measurement, evidence, treatment fit
    c('C1', 'comprehensive', (doc.assessments ?? []).some((a) => known(a) && typeof a.score?.value === 'number'), 'At least one assessment with an identified standardised instrument (code, URI or registry id) and a score value.'),
    c('C2', 'comprehensive', of('goal').some((g) => g.measures?.length), 'At least one goal has measures.'),
    c('C3', 'comprehensive', (doc.sessions ?? []).length > 0, 'At least one session is recorded.'),
    c('C4', 'comprehensive', ([...of('formulation'), ...of('diagnosis')].filter(live).length > 0) && [...of('formulation'), ...of('diagnosis')].filter(live).every((n) => inE(n.id, 'evidence').some((e) => e.stance !== 'contradicts' && substantive(byId.get(e.source)))), 'Every formulation and diagnosis has at least one supporting evidence edge from a node with content, and there is at least one.'),
    c('C5', 'comprehensive', of('event').every((e) => e.temporal && Object.keys(e.temporal).length > 0), 'Every event is placed in time.'),
    c('C6', 'comprehensive', doc.case.treatment_context?.methods?.length, 'treatment_context.methods is given.'),
    c('C7', 'comprehensive', predisposing, 'At least one predisposing factor is identified.'),
    c('C8', 'comprehensive', [...of('intervention'), ...of('homework')].every((n) => outE(n.id).some((e) => ['addresses', 'targets'].includes(e.type))), 'Every intervention and homework addresses a goal or targets an element (treatment fit).'),
  ];
}

export function assessQuality(doc) {
  // Levels describe valid documents only (10 §1): an invalid document gets no level.
  const validity = validateDocument(doc);
  if (!validity.valid) return { level: 'invalid', claimed_level: null, claim_met: false, checks: [], indicators: {}, errors: validity.issues.filter((x) => x.level === 'error').map((x) => x.code) };
  const checks = completenessChecks(doc);
  // Structural completeness levels describe whole case descriptions; a formulation is partial by design (spec/12 §1).
  let level = doc.meta.role === 'formulation' ? 'n/a' : 'none';
  if (level === 'none') for (const l of LEVELS) { if (checks.filter((x) => x.level === l).every((x) => x.passed)) level = l; else break; }
  const N = doc.graph.nodes, E = doc.graph.edges;
  const nonEst = [...N, ...E, ...(doc.facts ?? [])].filter((el) => effectiveStatus(el, doc) !== 'established');
  const hyp = N.filter((n) => ['hypothesized', 'confirmed'].includes(effectiveStatus(n, doc)));
  const problems = N.filter((n) => PROBLEM_TYPES.includes(n.type) && !doc.case.clients.includes(n.id));
  const explained = (n) => E.some((e) => (e.type === 'influences' && e.target === n.id) || (e.type === 'concerns' && e.target === n.id));
  const plan = N.filter((n) => ['goal', 'intervention', 'homework'].includes(n.type));
  const fits = (n) => E.some((e) => e.source === n.id && ['addresses', 'targets'].includes(e.type));
  const passedShare = checks.filter((x) => x.passed).length / checks.length;
  // Structural indicators (spec/12 §3). Names describe what is counted, not clinical quality.
  const indicators = {
    check_pass_rate: r4(passedShare),
    problem_linkage: r4(share(problems, explained)),
    plan_linkage: r4(share(plan, fits)),
    evidence_linkage: r4(share(hyp, (n) => E.some((e) => e.type === 'evidence' && e.target === n.id))),
    epistemic_transparency: r4(share(nonEst, (el) => !!el.epistemic?.source)),
    measurement_coverage: r4(share(N.filter((n) => n.type === 'goal'), (g) => g.measures?.length > 0)),
    temporal_coverage: r4(share(N.filter((n) => n.type === 'event'), (e) => !!e.temporal)),
    connectivity: r4(share(N, (n) => E.some((e) => e.source === n.id || e.target === n.id))),
  };
  const tag = (doc.meta.tags ?? []).find((x) => x.startsWith('cgf-level:'));
  const claimed_level = tag ? tag.slice('cgf-level:'.length) : null;
  const claim_met = claimed_level ? LEVELS.includes(claimed_level) && LEVELS.indexOf(level) >= LEVELS.indexOf(claimed_level) : null;
  return { level, claimed_level, claim_met, checks, indicators };
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const a = process.argv.slice(2);
  for (const f of a.filter((x) => !x.startsWith('--'))) {
    const q = assessQuality(readStrictFile(f));
    if (a.includes('--json')) { console.log(JSON.stringify(q, null, 2)); continue; }
    console.log(`${f}: structural completeness=${q.level}${q.claimed_level ? ` (claims ${q.claimed_level}: ${q.claim_met ? 'met' : 'NOT met'})` : ''}`);
    for (const c of q.checks.filter((x) => !x.passed)) console.log(`  missing ${c.id} (${c.level}): ${c.text}`);
    console.log('  indicators:', Object.entries(q.indicators).map(([k, v]) => `${k}=${v}`).join(' '));
  }
}
