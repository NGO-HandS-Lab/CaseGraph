# Security

CGF describes very sensitive data, and some of its rules are security rules: the escaping of CGF-Text (09 §2), filtering by security labels (04 §3–4), the authority rules of the change protocol (09 §1), the digest and signatures (08 §7–7a).

## Reporting a problem

If you find a way to break one of these rules — for example a document that forges structure in CGF-Text, a filtered copy that leaks labelled content, a patch that an actor should not be able to apply, or a signature that verifies when it should not — please report it privately first: use GitHub's "Report a vulnerability" (private security advisory) on this repository, or write to HandS Lab through the contact on https://handslab.org. Please include the smallest document or patch that shows it. Do not include real client data.

## What to expect

The reference tools in `tools/` are a reference implementation of a draft, not a hardened product. A confirmed problem is fixed in the text and in the tools, gets a regression test (for CGF-Text, a payload in `tools/fixtures/cgf-text-redteam.json`) and an entry in `CHANGELOG.md`.

## Known limits (by design)

- `actor` in a patch is a declaration, not an authentication (09 §1). The system that receives a patch must authenticate its sender.
- A digest detects change, not who made it; a signature counts as a person's only when the verifier's key set binds the key to that person (08 §7a). Removing signatures from a file cannot be detected from the file.
- Escaping limits imitation of the CGF-Text format. It cannot stop free text from containing persuasive instructions; systems must treat the data region as data (09 §5).
- The check for `no_ai_processing` content repeated in free text (CGF-L024) is a heuristic. A person reviews such a document before it goes to an AI system.
