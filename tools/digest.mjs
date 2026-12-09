// Canonical JSON (RFC 8785) and the CGF document digest (spec/08 §7).
import crypto from 'node:crypto';

/** RFC 8785 (JCS) canonical JSON. */
export function canonicalize(v) {
  if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('non-finite numbers cannot be canonicalised (RFC 8785)');
  if (typeof v === 'string') { assertWellFormed(v); return JSON.stringify(v); }
  if (v === null || typeof v !== 'object') return JSON.stringify(v);
  if (Array.isArray(v)) return '[' + v.map(canonicalize).join(',') + ']';
  return '{' + Object.keys(v).sort().filter((k) => v[k] !== undefined).map((k) => { assertWellFormed(k); return JSON.stringify(k) + ':' + canonicalize(v[k]); }).join(',') + '}';
}
/** RFC 8785 §3.2.2.2: a string with a lone surrogate cannot be canonicalised and MUST cause an error. */
function assertWellFormed(s) {
  if (/[\uD800-\uDBFF](?![\uDC00-\uDFFF])|(?<![\uD800-\uDBFF])[\uDC00-\uDFFF]/.test(s)) throw new Error('lone surrogate in a string cannot be canonicalised (RFC 8785 §3.2.2.2)');
}
/** SHA-256 digest over the canonical document without meta.integrity and meta.signatures (spec/08 §7). */
export function computeDigest(doc) {
  const copy = JSON.parse(JSON.stringify(doc, (k, v) => { if (typeof v === 'number' && !Number.isFinite(v)) throw new Error('non-finite numbers cannot be canonicalised (RFC 8785)'); return v; }));
  if (copy.meta) { delete copy.meta.integrity; delete copy.meta.signatures; }
  return crypto.createHash('sha256').update(canonicalize(copy), 'utf8').digest('hex');
}
export function seal(doc) {
  const out = JSON.parse(JSON.stringify(doc));
  out.meta.integrity = { algorithm: 'sha-256', canonicalization: 'rfc8785', digest: computeDigest(out) };
  return out;
}
