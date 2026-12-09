# CaseGraph Format (CGF) 1.0 — Draft 7

An open standard for **describing psychological and psychotherapeutic cases** and **exchanging those descriptions** between practitioners, supervisors, clinics, universities, research laboratories and software, including AI systems. Developed by HandS Lab.

A CGF document describes a case as a typed graph — persons, events, symptoms, beliefs, emotions, behaviours, resources, risks, requests, goals, interventions and formulations — and, for every statement, records **how it is known** (established, reported, hypothesised, confirmed, refuted; by whom; from what source), **who knows it** (the client's awareness, what has been disclosed, who in the family knows) and **how it must be handled** (confidentiality, sensitive categories and handling obligations set by the sender). Who may access a document is left to the systems that hold it, to law and to ethics. Sessions and standardised assessments make the course of work measurable; structural completeness levels and indicators make case descriptions checkable, and agreement metrics make them comparable.

## Layout

| Path | Content |
|---|---|
| `spec/` | The specification, 00–14 (English; RFC 2119 keywords) |
| `schema/casegraph.schema.json` | Main JSON Schema (2020-12) |
| `schema/constraints.json` | Edge domain/range rules (normative) |
| `schema/registry.json` | Open vocabularies |
| `schema/patch.schema.json` | CaseGraph Patch (CGP) |
| `schema/alignment.schema.json` | Adjudicated alignment for comparison and agreement research |
| `schema/casegraph.context.jsonld` | JSON-LD 1.1 context (RDF view of a document) |
| `schema/instruments.json` | Registry of standardised instruments with verified sources |
| `schema/profiles/` | Profiles: cbt, cpt, jungian, systemic, opd2 (psychodynamic), pbt (process-based therapy, idiographic networks), child (child and adolescent) |
| `examples/` | Valid examples; `invalid/` cases with expected error codes; `integrity/` a document modified after sealing; `quality/` a placeholder skeleton; `alignment-example.json` |
| `conformance/` | Data fixtures for other implementations: patches with expected results, canonical forms and digests, CGF-Text renderings, signed documents (`conformance/README.md`) |
| `tools/` | Reference tools: validate (incl. sealing; `json-strict` rejects duplicate member names), patch, render (label filtering and CGF-Text), compare (agreement, adjudicated alignment), agreement (Krippendorff's α, research profile), quality (structural completeness), sign (JWS signatures), to-jsonld, test; `tools/fixtures/` holds the α reference values and the CGF-Text red-team corpus |
| `research/prior-art.md` | Existing standards and related research |
| `research/validation-protocols.md` | Draft protocols of the five validation studies |
| `reviews/` | Review notes, scope decisions and the clinical reviewer questionnaire (Russian and Ukrainian) |
| `OPEN-QUESTIONS.md` | Decisions needed from the steward |
| `CHANGELOG.md` | History |
| `CONTRIBUTING.md`, `SECURITY.md`, `CITATION.cff` | How to contribute, how to report a security problem, how to cite |

## Quick start

```
cd tools && npm install
node validate.mjs ../examples/marta-cbt-full.cgf.json
node quality.mjs ../examples/marta-cbt-full.cgf.json
node render.mjs ../examples/marta-cbt-full.cgf.json --max-confidentiality normal --for-ai
node render.mjs ../examples/marta-cbt-full.cgf.json --max-confidentiality normal --filter-only > normal-only.cgf.json
node compare.mjs ../examples/marta-cbt-full.cgf.json ../examples/colleague-formulation.cgf.json --alignment ../examples/alignment-example.json
node agreement.mjs --base ../examples/marta-cbt-full.cgf.json --alignment ../examples/alignment-example.json ../examples/colleague-formulation.cgf.json ../examples/student-formulation.cgf.json
node sign.mjs keygen my-key --signer <your identifier> > my-key.jwk.json   # then: node sign.mjs sign doc my-key.private.pem --kid my-key --signer <your identifier>
# verify: put the public JWK(s) in a file {"keys":[ ... ]} and run  node sign.mjs verify signed.cgf.json keys.json  (or validate.mjs --keys keys.json)
node to-jsonld.mjs ../examples/minimal.cgf.json
node conformance.mjs      # the data fixtures in ../conformance
npm test
```

`examples/minimal.cgf.json` is the smallest case that reaches the Basic completeness level and shows a sealed (`meta.integrity`) document; `examples/marta-cbt-full.cgf.json` reaches Comprehensive.

## Status

Draft 7, prepared for public review. It is **not clinically validated**: no clinician has reviewed it yet, there is no independent implementation, and the validation studies have not started; it must not be called 1.0 final before that (14 §7). Licence: CC BY 4.0 for the text (`LICENSE-docs`), Apache-2.0 for schemas, tools and examples (`LICENSE`). The `$id` URLs (under `/1.0-draft.7/`), media types and namespace are proposed placeholders, not yet published or registered. Vocabularies were checked against published sources in Draft 4; Drafts 5 and 6 answer the external review of Draft 4 (`reviews/2026-11-06-draft4-review-response.md`); Draft 7 answers two further reviews (`reviews/2026-11-18-draft6-review.md`, `reviews/2026-11-19-independent-review.md`). Clinical review, approval of the completeness levels and the empirical validation studies (14 §6) are pending (see `spec/14-governance-versioning.md` §7 and `OPEN-QUESTIONS.md`). All case examples are fictional.
