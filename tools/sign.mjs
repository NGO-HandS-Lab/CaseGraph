#!/usr/bin/env node
// Detached JWS signatures over the CGF digest (spec/08 §7a).
// Payload = the ASCII lower-case hex SHA-256 digest of 08 §7; header {alg, kid, cty:"cgf-digest"}; compact form with detached payload.
// Usage:
//   node sign.mjs keygen <kid> [--signer ID]           -> writes <kid>.private.pem (mode 600) and prints the public JWK;
//                                                         --signer records whose key it is (the binding a verifier checks)
//   node sign.mjs sign doc.cgf.json key.pem --kid K --signer ID [--alg EdDSA|ES256] [--out signed.cgf.json]
//   node sign.mjs verify doc.cgf.json keys.json        (keys.json: {"keys":[JWK with kid, ...]})
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { computeDigest } from './digest.mjs';
import { readStrictFile } from './json-strict.mjs';

const b64u = (buf) => Buffer.from(buf).toString('base64url');
const fromB64u = (s) => Buffer.from(s, 'base64url');

function signingInput(header, digest) {
  return `${b64u(JSON.stringify(header))}.${b64u(Buffer.from(digest, 'ascii'))}`;
}

/** Sign a document: seals it (meta.integrity) and appends a signature to meta.signatures. */
export function signDocument(doc, privateKey, { kid, signer, alg = 'EdDSA', signedAt } = {}) {
  if (!kid || !signer) throw new Error('kid and signer are required');
  const out = JSON.parse(JSON.stringify(doc));
  const digest = computeDigest(out);
  out.meta.integrity = { algorithm: 'sha-256', canonicalization: 'rfc8785', digest };
  // The signer is part of the protected header: it cannot be rewritten without breaking the signature.
  const header = { alg, kid, cty: 'cgf-digest', signer };
  const input = signingInput(header, digest);
  const key = typeof privateKey === 'string' ? crypto.createPrivateKey(privateKey) : privateKey;
  const sig = alg === 'EdDSA'
    ? crypto.sign(null, Buffer.from(input), key)
    : crypto.sign('sha256', Buffer.from(input), { key, dsaEncoding: 'ieee-p1363' });
  const entry = { alg, kid, signer, jws: `${b64u(JSON.stringify(header))}..${b64u(sig)}` };
  if (signedAt) entry.signed_at = signedAt;
  // Signatures made over another state are dropped: they could not verify and would only mislead.
  const keep = doc.meta.integrity?.digest === digest ? (out.meta.signatures ?? []) : [];
  out.meta.signatures = [...keep, entry];
  return out;
}

/**
 * Verify every signature of a document. keys: array of public JWKs (with kid) or Map kid -> KeyObject.
 * Returns [{kid, signer, status: verified|invalid|unknown_key|digest_mismatch, author}] (spec/08 §7a).
 */
export function verifySignatures(doc, keys = []) {
  // A key entry may say whose key it is: "signer" (one identifier) or "signers" (several). Only then can a verifier
  // tell that a signature was made by the person it names; without it the result is "verified" but not "bound".
  const byKid = new Map(), owners = new Map();
  if (keys instanceof Map) for (const [k, v] of keys) byKid.set(k, v);
  else for (const j of keys) {
    try { byKid.set(j.kid, crypto.createPublicKey({ key: j, format: 'jwk' })); } catch { continue; }   // a malformed key is an unknown key
    owners.set(j.kid, new Set([j.signer, ...(j.signers ?? [])].filter(Boolean)));
  }
  const digest = computeDigest(doc);
  const authorIds = new Set((doc.meta.authors ?? []).filter((a) => (a.role ?? 'author') === 'author' && a.identifier).map((a) => a.identifier));
  // A signature that is not verified is nobody's: "author" is reported only together with status "verified".
  const settle = (r) => (r.status === 'verified' ? r : { ...r, author: false });
  return (doc.meta.signatures ?? []).map((s) => settle((() => {
    const bound = owners.get(s.kid)?.has(s.signer) ?? false;
    const res = { kid: s.kid, signer: s.signer, bound, author: bound && authorIds.has(s.signer) };
    if (doc.meta.integrity?.digest !== digest) return { ...res, status: 'digest_mismatch' };
    const key = byKid.get(s.kid);
    if (!key) return { ...res, status: 'unknown_key' };
    const [h, , sig] = s.jws.split('.');
    let header;
    try { header = JSON.parse(fromB64u(h).toString('utf8')); } catch { return { ...res, status: 'invalid' }; }
    if (header.alg !== s.alg || header.kid !== s.kid || header.cty !== 'cgf-digest' || header.signer !== s.signer || 'crit' in header) return { ...res, status: 'invalid' };
    const input = Buffer.from(`${h}.${b64u(Buffer.from(digest, 'ascii'))}`);
    let ok = false;
    try {
      ok = s.alg === 'EdDSA'
        ? crypto.verify(null, input, key, fromB64u(sig))
        : crypto.verify('sha256', input, { key, dsaEncoding: 'ieee-p1363' }, fromB64u(sig));
    } catch { ok = false; }
    return { ...res, status: ok ? 'verified' : 'invalid' };
  })()));
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const [cmd, ...a] = process.argv.slice(2);
  const val = (k) => { const i = a.indexOf('--' + k); return i >= 0 ? a[i + 1] : undefined; };
  const rj = readStrictFile;
  if (cmd === 'keygen' && a[0]) {
    const alg = val('alg') ?? 'EdDSA';
    const { privateKey, publicKey } = alg === 'EdDSA' ? crypto.generateKeyPairSync('ed25519') : crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
    fs.writeFileSync(`${a[0]}.private.pem`, privateKey.export({ type: 'pkcs8', format: 'pem' }), { mode: 0o600 });
    console.log(JSON.stringify({ ...publicKey.export({ format: 'jwk' }), kid: a[0], alg, ...(val('signer') ? { signer: val('signer') } : {}) }, null, 2));
  } else if (cmd === 'sign' && a[0] && a[1]) {
    const out = signDocument(rj(a[0]), fs.readFileSync(a[1], 'utf8'), { kid: val('kid'), signer: val('signer'), alg: val('alg') ?? 'EdDSA', signedAt: new Date().toISOString() });
    const s = JSON.stringify(out, null, 2);
    if (val('out')) fs.writeFileSync(val('out'), s); else console.log(s);
  } else if (cmd === 'verify' && a[0] && a[1]) {
    const res = verifySignatures(rj(a[0]), rj(a[1]).keys);
    for (const r of res) console.log(`${r.status.padEnd(15)} kid=${r.kid} signer=${r.signer}${r.author ? ' (listed author, key bound to signer)' : r.bound ? ' (key bound to signer; NOT a listed author)' : ' (key NOT bound to this signer: the signature does not show who signed)'}`);
    if (!res.length) console.log('no signatures');
    process.exit(res.length && res.every((r) => r.status === 'verified') ? 0 : 1);
  } else {
    console.error('usage: sign.mjs keygen <kid> [--alg EdDSA|ES256] | sign doc key.pem --kid K --signer ID [--alg A] [--out F] | verify doc keys.json');
    process.exit(2);
  }
}
