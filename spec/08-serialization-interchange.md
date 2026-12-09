# 08. Serialisation and interchange

## 1. Encoding

A CGF document is JSON (RFC 8259) in UTF-8 without a byte-order mark. Pretty-printing is OPTIONAL. Writers MUST NOT emit duplicate member names; readers MUST reject documents that contain them (CGF-E003), because JSON parsers disagree on which value wins and the digest of §7 covers only the value a parser keeps. Member order is not significant, but writers SHOULD emit `cgf_version`, `id`, `revision`, `meta`, `profiles`, `case`, `graph`, `facts`, `sessions`, `assessments`, `extensions` in this order, and nodes before edges, for diff-friendliness.

## 2. Identification

| Item | Value |
|---|---|
| File extension | `.cgf.json` |
| Media type (proposed, unregistered) | `application/vnd.handslab.casegraph+json` |
| Patch file extension | `.cgp.json` |
| Patch media type (proposed) | `application/vnd.handslab.casegraph-patch+json` |
| Schema `$id` (proposed) | `https://handslab.org/casegraph/1.0-draft.7/casegraph.schema.json` |
| Namespace prefix (for JSON-LD or logs) | `cg:` |

The URLs and media types are **proposed placeholders** until published and registered with IANA. Drafts are identified as drafts: the schema `$id`s and the JSON-LD context of this draft are under `https://handslab.org/casegraph/1.0-draft.7/`; the path `/1.0/` is reserved for the final text, so that the content behind a published identifier never changes.

## 3. Versioning in the file

`cgf_version` is `MAJOR.MINOR`, without leading zeros. A reader or validator MUST accept documents of its own MAJOR with a MINOR less than or equal to the one it implements. A document of a higher MINOR may use members and values the reader does not know (14 §3), and Level 1 rejects unknown members (01 §1); such a document therefore MUST NOT be judged by the older schema: the reader either validates it against the schema of that MINOR, or reports that it does not support the version (CGF-E002) and makes no statement about validity. Writers SHOULD declare the lowest MINOR that can express the document.

## 4. Size and limits

- Writers SHOULD keep a document under 5 MB; transcript excerpts (`sessions[].transcript.excerpts`) are the usual cause of growth.
- Free-text members have maximum lengths in the schema (for example `description`, `statement`). Readers MUST NOT truncate silently when loading; they MAY truncate for display or prompts (09).
- Id pattern: `^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,63}$`.
- Nesting MUST NOT be deeper than 256 levels (CGF-E003); numbers MUST be finite and SHOULD stay within the range of IEEE 754 double precision integers and decimals (RFC 7493), since other values do not survive canonicalisation (§7).

## 5. Language

`meta.language` is the BCP 47 tag of free text. A document SHOULD use one language for free text; identifiers, enumerations and member names are always English.

## 6. Dates and numbers

Dates in the clinical timeline use partial ISO 8601 (`YYYY`, `YYYY-MM`, `YYYY-MM-DD`). Instants (`created`, `ts`) use RFC 3339. Scores: `Unit` is a number in [0,1], `Score100` a number in [0,100]. Numbers are decimal; NaN and Infinity are not allowed by JSON.

## 7. Document status and integrity

`meta.status` (`draft`, `final`, `amended`, `entered_in_error`) states the state of a revision. A file cannot prevent its own modification, so CGF does not define read-only or edit permissions. Instead, a writer MAY **seal** a document with `meta.integrity`:

1. Remove `meta.integrity` and `meta.signatures` from the document, if present (signatures, §7a, can then be added without changing the digest).
2. Serialise the remainder with the JSON Canonicalization Scheme (RFC 8785).
3. Compute SHA-256 over the UTF-8 bytes and write it, lower-case hexadecimal, as `meta.integrity = {algorithm: "sha-256", canonicalization: "rfc8785", digest}`.

A validator MUST report CGF-E125 when the digest does not match. **Integrity is reported separately from validity** (10 §1): a document whose digest does not match is still a valid CGF document; what has failed is the check that it is the state its sender sealed. A patch processor MUST recompute the digest after a successful patch (09 §1).

**What a digest does and does not give.** An unsigned SHA-256 digest detects *accidental* change and edits made without re-sealing. It does **not** protect against deliberate change: anyone who can edit the file can recompute the digest. Protection against deliberate change needs either a signature or a chain of patches:

- **Patch chain (1.0).** A patch MAY name the digest of the state it was written against (`target.base_digest`); a processor MUST reject it if the document's digest differs (CGF-E202). A stored sequence of patches, each naming the digest its predecessor produced, is a tamper-evident log without any key infrastructure: changing an earlier state breaks every later link.
- **Signatures** (§7a).

Reference implementation: `tools/digest.mjs` (`seal`, `computeDigest`), `tools/patch.mjs` (`base_digest`).

## 7a. Signatures

A writer MAY sign a sealed document. `meta.signatures[]` holds one entry per signature: `alg` (`EdDSA` with Ed25519, or `ES256`), `kid` (key identifier), `signer` (the signer's identifier), optional `signed_at`, and `jws`.

1. The digest is the one of §7, which excludes `meta.signatures`.
2. `jws` is a JWS compact serialization with a **detached payload** (RFC 7515, Appendix F): `BASE64URL(header) .. BASE64URL(signature)`. The protected header is `{"alg", "kid", "cty": "cgf-digest", "signer"}`: the signer is inside the signed header, so it cannot be rewritten afterwards; `meta.signatures[].signer` MUST equal it. The payload is the ASCII string of the lower-case hexadecimal digest; the signing input is `BASE64URL(header) "." BASE64URL(payload)`. ES256 signatures use the raw 64-byte R‖S form (RFC 7518 §3.4).
3. A verifier recomputes the digest, checks it against `meta.integrity.digest`, rebuilds the signing input and verifies with the public key named by `kid`. A header with another `cty`, a `signer` that differs from the entry, or a `crit` member makes the signature `invalid`. Results: `verified`, `invalid`, `unknown_key`, `digest_mismatch` (CGF-E127 for anything but `verified`; an integrity result, not a validity error).
4. **Authority.** A signature identifies its key, not a person. It counts as the author's only if (a) `signer` equals an `identifier` in `meta.authors` with role `author` (otherwise lint CGF-L025) **and** (b) the verifier's key set binds the key to that signer: a key entry names its owner in `signer` (or `signers[]`), and a verifier MUST report a signature as the signer's (`bound`) only when the key named by `kid` lists that signer. Without (b) any holder of a key the verifier knows could sign as anyone. How the key set itself is published and trusted (a key directory, a certificate, an organisation's registry) is outside CGF. A validator that is given no keys MUST say that signatures are present but unverified (CGF-L029). Removing `meta.signatures` from a file cannot be detected from the file alone.
5. A patch processor MUST remove `meta.signatures` when it applies a patch, because they were made over the previous state; the author MAY sign the new state. A filtered copy (04 §4) and a newly sealed state do not carry signatures made over another state.

Signing protects against deliberate change by anyone who does not hold the key, which the digest alone cannot (§7). Reference implementation: `tools/sign.mjs` (`keygen`, `sign`, `verify`); `tools/validate.mjs --keys`.

## 8. Packaging

A bundle of a case with its derived formulations and sessions is a directory or ZIP of `.cgf.json` files. Each file stands alone; links between documents use `meta.base` and `aligns_with`. No manifest is defined in 1.0.

## 9. Linked data (informative)

`schema/casegraph.context.jsonld` is a JSON-LD 1.1 context (proposed URL `https://handslab.org/casegraph/1.0-draft.7/casegraph.context.jsonld`) that lets a CGF document be read as RDF without changing it. Node and edge types become classes in the `cg:` vocabulary; references between elements (`source`, `target`, `subject`, `clients`, session references, `known_by` …) become IRIs; `meta.base` maps to `prov:wasDerivedFrom` and `epistemic.actor_id` to `prov:wasAttributedTo`; structured members without an RDF model of their own (`extensions`, `codes`, `score`, `aligns_with` …) are kept as JSON literals. Enumeration values are vocabulary terms, not resources of the document: inside `epistemic`, `source`, `status` and `asserted_by` map to `cg:` terms (the member name `source` is an element reference only on edges), and `meta.sources[].type` is a `cg:` term, not an RDF class. Element ids are relative and need a base IRI: a URN cannot serve as one, so `tools/to-jsonld.mjs` derives `https://handslab.org/casegraph/doc/<uuid>/` from `urn:uuid:<uuid>` (or takes `--base`). Because sessions have their own id space (01 §4), a session id equal to an element id would denote the same RDF resource; writers who publish RDF SHOULD keep them distinct. All examples convert in JSON-LD safe mode (checked with jsonld.js 8.3.3, which drops no terms). The vocabulary IRIs are placeholders until published (§2).

## 10. Interchange with other systems

| Target | Direction | Status |
|---|---|---|
| FHIR (FamilyMemberHistory, Goal, Condition, Provenance) | export | informative, 13 §1 |
| Property-graph databases (GQL/Cypher) | import and export | trivial: nodes → vertices, edges → relationships |
| Linear scenarios (MedBiquitous-style) | export | roadmap |
| Image or diagram | export | non-normative; `layout` hints |
