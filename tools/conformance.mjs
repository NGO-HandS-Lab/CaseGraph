#!/usr/bin/env node
// Runs the data fixtures in ../conformance against the reference tools (spec/10 §4).
// The fixtures are plain data so that an implementation in any language can run the same cases;
// this runner shows how each kind of case is read.
// Usage: node conformance.mjs [--update-text]     (--update-text rewrites the expected CGF-Text files)
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { canonicalize, computeDigest, validateDocument } from './validate.mjs';
import { applyPatch } from './patch.mjs';
import { renderText } from './render.mjs';
import { verifySignatures } from './sign.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const dir = path.resolve(here, '../conformance');
const rj = (p) => JSON.parse(fs.readFileSync(path.join(dir, p), 'utf8'));
const errorCodes = (r) => [...new Set(r.issues.filter((x) => x.level === 'error').map((x) => x.code))].sort();
const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);

/** Returns [{ suite, id, ok, detail }] for every case. */
export function runConformance({ updateText = false } = {}) {
  const out = [];
  const add = (suite, id, ok, detail = '') => out.push({ suite, id, ok: !!ok, detail: ok ? '' : detail });

  for (const c of rj('patches.json').cases) {
    const doc = rj(c.document);
    const patch = c.patch_text ? JSON.parse(c.patch_text) : c.patch;
    const r = applyPatch(doc, patch);
    let ok = r.ok === c.expect.ok && same(errorCodes(r), c.expect.error_codes);
    if (ok && c.expect.ok) ok = r.doc.revision === c.expect.revision && r.digest === c.expect.digest && (!c.expect.integrity || validateDocument(r.doc).integrity === c.expect.integrity);
    if (ok && !c.expect.ok) ok = r.doc === doc;                       // atomic: the document is returned unchanged
    add('patch', c.id, ok, `expected ${JSON.stringify(c.expect)}, got ok=${r.ok} ${JSON.stringify(errorCodes(r))} digest=${r.digest}`);
  }
  for (const c of rj('canonicalization.json').cases) {
    if (c.error) { let threw = false; try { canonicalize(c.value); } catch { threw = true; } add('canonicalization', c.id, threw, 'canonicalised a value RFC 8785 requires to be refused'); continue; }
    const text = canonicalize(c.value);
    add('canonicalization', c.id, text === c.canonical && crypto.createHash('sha256').update(text, 'utf8').digest('hex') === c.sha256, text);
  }
  for (const c of rj('digests.json').cases) add('digest', c.document, computeDigest(rj(c.document)) === c.digest, computeDigest(rj(c.document)));
  for (const c of rj('cgf-text.json').cases) {
    const text = renderText(rj(c.document), c.options) + '\n';
    const file = path.join(dir, c.expected);
    if (updateText) fs.writeFileSync(file, text);
    const expected = fs.readFileSync(file, 'utf8');
    const firstDiff = text.split('\n').findIndex((l, i) => l !== expected.split('\n')[i]);
    add('cgf-text', c.id, text === expected, `first difference at line ${firstDiff + 1}`);
  }
  for (const c of rj('signatures.json').cases) {
    const doc = rj(c.document);
    const r = verifySignatures(doc, c.keys ? rj(c.keys).keys : [])[0];
    add('signature', `${c.document} with ${c.keys ?? 'no keys'}`, r.status === c.expect.status && r.author === c.expect.counts_as_author, JSON.stringify(r));
  }
  return out;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const res = runConformance({ updateText: process.argv.includes('--update-text') });
  for (const r of res) if (!r.ok) console.log(`FAIL ${r.suite}: ${r.id}  ${r.detail}`);
  const bySuite = {};
  for (const r of res) { bySuite[r.suite] ??= [0, 0]; bySuite[r.suite][r.ok ? 0 : 1] += 1; }
  for (const [s, [p, f]] of Object.entries(bySuite)) console.log(`${s.padEnd(18)} ${p} passed, ${f} failed`);
  process.exit(res.every((r) => r.ok) ? 0 : 1);
}
