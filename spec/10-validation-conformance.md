# 10. Validation and conformance

## 1. Three levels

| Level | Checks | Result | Codes |
|---|---|---|---|
| **1 — Schema** | JSON Schema 2020-12 `schema/casegraph.schema.json`, `unevaluatedProperties: false`, discriminators on `type` | error | `CGF-E000`, `CGF-E001` |
| **2 — Semantics** | Referential integrity, domain/range, acyclicity, cross-references, profile schemas | error | `CGF-E1xx` |
| **3 — Lint** | Clinical and structural quality | warning / info | `CGF-L0xx` |

A document is **valid** iff it has no Level 1 or Level 2 error. Level 3 findings never make a document invalid. A validator in `--strict` mode MAY treat warnings as failures; research datasets SHOULD be validated in strict mode, so that, for example, a `confirmed` element without evidence (CGF-L004) fails.

**Integrity** (08 §7) is a separate check, not a level: a validator reports `verified`, `mismatch` (CGF-E125) or `absent`. A mismatch does not make a document invalid; it means the document is not the state its sender sealed. Whether to accept it is the recipient's decision.

## 2. Error code registry

### Level 1 and parsing
| Code | Meaning |
|---|---|
| CGF-E000 | File cannot be parsed as JSON. |
| CGF-E001 | Schema violation (path and message identify the member). |
| CGF-E002 | The document declares a MINOR version higher than the validator implements; it is not validated (08 §3). |
| CGF-E003 | Duplicate member name, or nesting deeper than 256 levels (08 §1, §4). |

### Level 2
| Code | Meaning |
|---|---|
| CGF-E100 | Duplicate id. Nodes, edges, facts and assessments share one id space; sessions have their own. |
| CGF-E101 | Edge endpoint is not a node. |
| CGF-E102 | Edge type not allowed between the endpoint node types. |
| CGF-E103 | Fact subject is not an element. |
| CGF-E104 | `case.clients` entry is not a person node. |
| CGF-E105 | `is_client` and `case.clients` disagree: a listed client without `is_client: true`, or a person with `is_client: true` that is not listed. |
| CGF-E106 | Cycle in `part_of` or `precedes`. |
| CGF-E107 | *Retired in draft 3.* |
| CGF-E108 | Profile/namespace not declared in `profiles[]` (registered profiles and reverse-DNS namespaces), or not registered and not reverse-DNS / `x-`. |
| CGF-E109 | Extension data invalid for its profile, or profile defines nothing for that place. |
| CGF-E110 | Reference to an unknown session, assessment or wrong-typed element (`established_in`, `disclosed_in`, `performed_in`, `assigned_in`, `observed_in`, `assessments[].session`, `sessions[].disclosed`, `themes`, `homework`, `assessments`). In a document with `meta.base`, `disclosed` and `themes` are checked against the base when it is available. |
| CGF-E111 | `meta.base` missing for role `formulation` or `snapshot`. |
| CGF-E113 | Self-loop edge. |
| CGF-E117, CGF-E119, CGF-E121 | *Retired in draft 3.* |
| CGF-E120 | Status `established` in a `formulation` document. |
| CGF-E122 | A person reference (`disclosure.known_by`, `disclosure.hidden_from`, `process.toward`, and person references of registered profiles) is not a person node. |
| CGF-E123 | Assessment `subject` or `informant`, or session `participants`, is not a person node; or assessment `targets` references an unknown element. |
| CGF-E124 | Assessment score, or subscale score, outside its stated `[min, max]`. |
| CGF-E126 | Node, edge or fact without `epistemic.status` in a `case` or `template` whose `data_origin` is `real`, `deidentified` or `composite`, or in any `snapshot` (01 §5). |
| CGF-E128 | Transcript excerpts in a `real` case without `transcript.consent_reference` (11 §6). |

### Integrity (reported separately, not a validity condition)
| Code | Meaning |
|---|---|
| CGF-E125 | `meta.integrity.digest` does not match the document content. Kept under its Draft 4 number; reported as integrity, not as a Level 2 error. |
| CGF-E127 | A signature in `meta.signatures` is not verified: invalid, unknown key, or made over another digest (08 §7a). |

### Patches
| Code | Meaning |
|---|---|
| CGF-E201 | Patch violates `patch.schema.json`, or a merge uses the member name `__proto__`, `constructor` or `prototype`. |
| CGF-E202 | Target document, `base_revision` or `base_digest` mismatch. |
| CGF-E203 | Non-author creates `established` element. |
| CGF-E204 | Contributor-created element lacks `epistemic`, or its `asserted_by` is not the actor's kind, or a contributor changes `asserted_by`. |
| CGF-E205 | Operation target not found. |
| CGF-E206 | Attempt to change `id` or `type`. |
| CGF-E207 | Illegal epistemic transition; or actor `ai` / `system` sets or creates status `confirmed` or `refuted`. |
| CGF-E208 | Node removal with incident edges without `cascade`. |
| CGF-E209 | Actor other than `author` modifies, removes or changes the status of an element of a case, template or snapshot that is established or that it did not assert itself (including through `cascade`), changes or removes an assessment it did not make, adds or changes a session record, removes a client, or changes `meta` or `case`. |
| CGF-E210 | Actor declares kind `author`, but the document lists identified authors and `actor.id` is none of them. |

### Level 3
| Code | Sev. | Meaning |
|---|---|---|
| CGF-L001 | warning | Goal does not address a request. |
| CGF-L002 | warning | Request or goal without exactly one `owns` edge. |
| CGF-L003 | warning | Active risk of level moderate+ with no protective factor. |
| CGF-L004 | warning | `confirmed` node with no evidence and no `established_in`; `confirmed` edge or fact with no `established_in`. |
| CGF-L005 | warning | Orphan node. |
| CGF-L006 | warning | Duplicate edge. |
| CGF-L007, CGF-L008 | — | *Retired in draft 3.* |
| CGF-L010 | info | Value outside an open vocabulary. |
| CGF-L012 | warning | Symmetric relationship declared both ways, or stored with its inverse. |
| CGF-L015 | warning | Client owns no request. |
| CGF-L016 | warning | Element with sensitive categories labelled `unrestricted`. |
| CGF-L017 | warning | Element of a `real` or `deidentified` case labelled `unrestricted`. |
| CGF-L018 | info | Assessment `registry_id` not in the instrument registry. |
| CGF-L019 | warning | Assessment score outside the range registered for its instrument. |
| CGF-L020 | warning | Active risk without `risk_formulation`. |
| CGF-L021 | info | Node of a `formulation` without `aligns_with` (other than a client); it has no counterpart in comparison (12 §5). |
| CGF-L022 | warning | Placeholder text: a label or free-text member with fewer than two letters, a single repeated character, or a filler word (`x`, `tbd`, `todo`, `test`, `lorem` …). |
| CGF-L023 | warning | A `resource` that predisposes, triggers, causes, maintains, reinforces or exacerbates something (03). |
| CGF-L024 | warning | Unlabelled free text may repeat content of an element marked `no_ai_processing` (04 §3 rule 7; heuristic). |
| CGF-L025 | warning | Signature whose `signer` is not an author identifier in `meta.authors`, or signatures without `meta.integrity` (08 §7a). |
| CGF-L026 | warning | `deidentified` document without `meta.privacy.deidentification_method` (11 §1). |
| CGF-L027 | warning | Element with status `established` that is asserted by `ai` or has source `ai_generated` (09 §4). |
| CGF-L028 | warning | `disclosure.disclosed_in` names a session that does not list the element in `disclosed` (04 §1). |
| CGF-L029 | info | Signatures are present but were not verified because no keys were given (08 §7a). |

Structural completeness checks (12 §2) are reported separately as B1–B7, S1 and S3–S8, C1–C8; they are not validity errors.

Codes not listed are reserved. Retired codes MUST NOT be reused. Implementations MUST NOT reuse a code for a different meaning.

## 3. Conformance classes

| Class | Requirement |
|---|---|
| **Document** | Valid under Level 1 and 2 against this specification. |
| **Writer** | Emits only Document-conformant output; preserves unknown extensions it read. |
| **Reader** | Accepts every Document-conformant file of the same MAJOR and of a MINOR not higher than the one it implements (08 §3); rejects duplicate member names; ignores unknown extensions; applies the effective defaults of 01 §5 (status) and 04 §3 (labels); presents epistemic status wherever it displays an element; never presents an element without status in a real, deidentified or composite case as established. |
| **Validator** | Implements Levels 1–2 and reports the codes above; Level 3 SHOULD be implemented. |
| **Patch processor** | Implements 09 §1 including all codes; does not treat `actor.kind` as authenticated. |
| **Label-aware recipient** | Reader that preserves security labels and honours handling obligations (04 §3). |
| **Structural quality assessor** | Computes the structural completeness levels and indicators of 12 Part A exactly as defined; gives no level to an invalid document. |
| **Signature verifier** | Implements 08 §7a and reports each signature as verified, invalid, unknown_key or digest_mismatch, and whether the key is bound to the signer. |
| **Research agreement tool** | Implements 12 §11 exactly; refuses rater documents without adjudicated alignment. |
| **Comparison tool** | Implements 12 Part B, including the alignment precedence of §5 and adjudicated alignment files (§5a); reports where alignments came from. |
| **AI integration** | Label-aware recipient + 09 §2–5. |

## 4. Test suite

`examples/*.cgf.json` MUST validate; every file in `examples/invalid/` MUST be listed in `examples/invalid/EXPECTED.json` and rejected with the code given there (the runner fails on unlisted files). `examples/integrity/` holds documents that are valid but fail the integrity check; `examples/quality/` holds valid documents used by quality checks. `tools/test.mjs` runs all of these, plus patch, label filtering, CGF-Text (including the red-team corpus `tools/fixtures/cgf-text-redteam.json`), integrity, signatures, instrument registry, alignment, comparison, Krippendorff's α against reference values (`tools/fixtures/alpha-reference.json`), profiles, JSON-LD and quality checks, including regression tests for the probes of the Draft 4 review (`reviews/2026-11-05-draft4-review.md`). `conformance/` holds data fixtures for the parts that documents alone cannot test: patches with the expected result or error codes, canonical forms and digests, CGF-Text renderings, and signed documents with the expected verification result (`conformance/README.md`; `tools/conformance.mjs` runs them against the reference tools). A third-party implementation claims conformance by passing the same files.

## 5. Reference tools

`tools/validate.mjs` (Ajv 8, `ajv/dist/2020`, `ajv-formats`) is a reference implementation, not a normative one: where it and this text differ, this text and the schemas prevail, and the difference is a defect to be reported.
