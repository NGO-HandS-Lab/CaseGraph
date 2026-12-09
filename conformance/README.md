# CGF conformance fixtures

Data files that an implementation in any language can run to check itself against the specification (spec/10 §4). They complement `examples/` (valid documents) and `examples/invalid/` (documents that must be rejected, with the expected code in `EXPECTED.json`).

Everything here is fictional. The document `documents/real.cgf.json` has `data_origin: "real"` only because the rules for real cases are what is being tested; it describes no real person.

| File | What it tests | How to read a case |
|---|---|---|
| `patches.json` | The change protocol and its authority rules (09 §1): one case per rule and error code E201–E210, and five patches that must be applied | Apply `patch` (or parse and apply the JSON text in `patch_text`) to `document`. `expect.ok` says whether it is applied; `expect.error_codes` is the set of distinct error codes otherwise, and the document must be returned unchanged. For applied patches, `expect.revision` and `expect.digest` describe the result |
| `canonicalization.json` | RFC 8785 as used by the digest (08 §7): key order, numbers, strings | `canonical` is the exact text whose UTF-8 bytes are hashed; `sha256` is its hash; a case with `"error": true` (a lone surrogate) MUST be refused |
| `digests.json` | The document digest (08 §7) | SHA-256 over the canonical form of `document` without `meta.integrity` and `meta.signatures` |
| `cgf-text.json`, `cgf-text/*.txt` | CGF-Text 1.1 (09 §2) | Render `document` with `options`; the expected file is the reference rendering followed by one newline. Delimiters, section order, tags, escaping and size rules are normative; the wording of lines is only recommended, so another renderer need not match byte for byte. For `hostile-text` the output must not contain a forged element line, tag or marker, whatever its wording |
| `signatures.json`, `signatures/` | Signature verification and authority (08 §7a) | Verify the single signature of `document` with the key set in `keys` (or with no keys). `expect.status` is `verified`, `invalid`, `unknown_key` or `digest_mismatch`; `expect.counts_as_author` is true only for a verified signature whose key is bound to a signer that is a listed author |

`signatures/test-private-key-ed25519.json` is a **test key published on purpose**, so that the deterministic Ed25519 signature of `signed-by-author` can be reproduced. Never use it, or the keys in `keys.json`, for anything else.

Run the fixtures against the reference tools with `cd tools && node conformance.mjs` (they are also part of `npm test`). After a deliberate change to the wording of CGF-Text lines, `node conformance.mjs --update-text` rewrites the expected renderings; review the difference before committing it.

Not covered yet: label filtering as data cases, comparison and agreement results, structural completeness. They are tested in `tools/test.mjs` only.
