# 01. Data model

## 1. Document

A CGF document is a JSON object (RFC 8259) conforming to `schema/casegraph.schema.json`.

| Member | Req. | Description |
|---|---|---|
| `cgf_version` | yes | `MAJOR.MINOR`, currently `"1.0"`. |
| `id` | yes | Globally unique document id. A URN (`urn:uuid:…`) is RECOMMENDED. |
| `revision` | no | Integer ≥ 1, incremented on every change. Default 1. |
| `meta` | yes | Descriptive and governance metadata (§2). |
| `profiles` | no | Array of profile references `{id, version?}` (registered profiles `cbt`, `cpt`, `jungian`, `systemic`, `opd2`, `child`, `pbt` — see 06 — or reverse-DNS ids). Version is `MAJOR.MINOR`. |
| `case` | yes | Case-level frame: clients, setting, treatment context (§3). |
| `graph` | yes | `nodes` and `edges` (§4). |
| `facts` | no | Atomic statements attached to elements (§7). |
| `sessions` | no | Records of encounters (05 §1). |
| `assessments` | no | Results of standardised assessments (05 §3). |
| `extensions` | no | Namespaced extension data (07-extensions). |
| `$schema` | no | Schema URL; informational. |

Unknown top-level members MUST be rejected by Level 1 validation; extension data goes in `extensions`.

## 2. Meta

REQUIRED: `title`, `language` (BCP 47, language of free text), `role`, `data_origin`.

`role` states what the graph represents:

- `case` — the description of a case: the people, history, problems, request, goals and work, as documented by its author(s). For a real case this is the case record; for a fictional or composite case it is the authored case.
- `formulation` — one person's or team's understanding of a case (a colleague, a team, a research rater, an AI tool). MUST carry `meta.base` and SHOULD align its elements to the case via `aligns_with` (12 §5).
- `snapshot` — a frozen or derived copy of a case (for example the description after session 3, or a copy filtered by labels, 04 §4).
- `template` — a reusable skeleton, not an individual case.

`data_origin` is one of `fictional`, `composite`, `deidentified`, `real` (11 §1). `purpose[]` states what the description was written for: `clinical_record`, `handover`, `consultation`, `teaching`, `research`, `publication`, `other`. `status` gives the state of this revision: `draft`, `final`, `amended`, `entered_in_error`. `integrity` holds a SHA-256 digest of the document for change detection (08 §7). `security` holds document-level labels (04 §3). Other members: `summary`, `created`, `modified`, `authors[] {name, role (author|clinician|researcher|clinical_reviewer|ai|tool), affiliation?, identifier?}`, `license`, `tags`, `content_warnings[]`, `privacy{contains_phi, deidentification_method, consent_reference}`, `base{id, revision}`, `sources[] {type (textbook|article|clinical_experience|transcript|free_text|llm_prompt|other), citation?, uri?}`.

## 3. Case

`case.clients` is a non-empty array of person node ids; the first is the primary client. Each listed node MUST have `is_client: true` and every node with `is_client: true` MUST be listed (CGF-E104, CGF-E105). `setting` is `individual`, `couple`, `family` or `group`. `treatment_context` describes the frame of work: `modality`, `methods[]` (method slugs), `provider` (private_practice, outpatient_clinic, inpatient, school, university_clinic, community_service, online_service, research_setting, other), `status` (assessment, ongoing, completed, interrupted, referred, not_started), `start`, `end`, `frequency`, `setting_note`. `referral` records `source` (self, family, physician, psychiatrist, school, employer, court, social_services, other), `reason` and whether the contact is `mandated`. `presenting_summary` is a short free-text account of the presenting picture: who the client is, what brings them, since when (required for the Basic level, 12 §2, B3). `summary_security` carries security labels (04 §3) for the case-level free text — `presenting_summary`, `referral.reason` and `treatment_context.setting_note` — which otherwise take the document's labels.

In couple, family and group work several persons are clients. Who in the case knows a given element (for example a family secret) is recorded with `disclosure.known_by` and `disclosure.hidden_from` (04 §2).

## 4. Graph

`graph.nodes[]` and `graph.edges[]`. Every element has a document-unique `id` matching `^[A-Za-z0-9_][A-Za-z0-9_.:-]{0,63}$`. Nodes, edges, facts and assessments share one id space; sessions have their own (CGF-E100). Node and edge types are fixed sets (02, 03); a Level 1 validator MUST reject unknown types. Each element type has its own required members and forbids undeclared ones (`unevaluatedProperties: false`), except under `extensions`.

## 5. Common element members

Every node and edge MAY carry:

| Member | Description |
|---|---|
| `description` | Free text. |
| `epistemic` | §6. |
| `disclosure` | Client awareness, disclosure status, who knows (04 §1–2). |
| `security` | Confidentiality, sensitive categories and handling obligations (04 §3). |
| `temporal` | `when`, `start`, `end` (partial ISO dates), `age_start`, `age_end`, `period` (prenatal, infancy, early_childhood, middle_childhood, adolescence, young_adulthood, adulthood, late_adulthood, recent, ongoing), `ongoing`. |
| `tags` | Free tags. |
| `aligns_with` | `{document?, element}` — correspondence to an element of the base case (12). |
| `layout` | Diagram hints (`position`, `color`, `avatar`, `collapsed`). Readers MUST NOT derive meaning from them. |
| `formulation_role` (nodes; also `influences` edges) | Role in a 5 Ps formulation: `presenting`, `predisposing`, `precipitating`, `perpetuating`, `protective` (02 §formulation roles). |
| `codes[]` (nodes) | `{system, code, display?}` anchors to ICD-11, DSM-5-TR, SNOMED CT, HPO, LOINC, etc. |
| `extensions` | 07. |

`label` (nodes) is a short human name.

**Default epistemic status.** A hypothesis is never silently presented as a fact (00 §5, principle 3). The effective status of an element without `epistemic.status` therefore depends on the document role **and** its data origin:

| Document | Status when absent |
|---|---|
| `formulation` | `hypothesized` |
| `case` or `template` with `data_origin` `fictional` | `established` (source `author`): the author of a fictional case sets its facts |
| `snapshot` (any origin) | **none.** The writer of a snapshot MUST write the status of every element (CGF-E126). A reader that meets an element without one treats it as `hypothesized`. |
| `case` or `template` with `data_origin` `real`, `deidentified` or `composite` | **none.** Every node, edge and fact MUST carry `epistemic.status` (CGF-E126). A reader that meets such an element anyway MUST treat it as `reported`, never as `established`. |

A writer that creates a snapshot of a case (including a copy filtered by labels) MUST write the status of every element explicitly; its absence is CGF-E126 whatever the data origin, because a snapshot would otherwise turn the facts of a fictional case into hypotheses and hide the missing statuses of a real one. A `template` whose origin is not `fictional` is treated like a case: relabelling a real case as a template must not bring the implicit `established` back. Assessments are exempt: their source is the instrument (05 §3). Free-text members that belong to no element (`presenting_summary`, session summaries and notes, `clinical_presentation.notes`) carry no status; a reader MUST treat what they say as reported by the author of the text, not as established.

## 6. Epistemic model

`epistemic` answers *how do we know this?*

- `status`: `established` | `reported` | `hypothesized` | `confirmed` | `refuted`
- `confidence`: 0..1, the subjective probability, as judged by `asserted_by`, that the statement is true; only meaningful for `reported` and `hypothesized`. It is not calibrated and not comparable between people. Writers SHOULD use the anchors 0.1 (unlikely), 0.3 (possible), 0.5 (as likely as not), 0.7 (likely), 0.9 (very likely). Research use SHOULD NOT treat it as a measurement unless the study defines and calibrates its own scale.
- `source` — where the information comes from: `author` (the document's author, without further attribution), `client_report`, `third_party_report` (a relative, teacher, other professional), `record` (documents, prior reports), `observation` (the clinician's observation in contact), `assessment` (a standardised instrument, 05 §3), `inference` (reasoning from other elements), `ai_generated`.
- `asserted_by` — who made the statement: `author`, `client`, `clinician`, `third_party`, `researcher`, `ai`, `system`; with optional `actor_id` (person, organisation or model identifier) and `asserted_at`.
- `established_in` — id of the session in which the element was confirmed or refuted.
- `rationale`: short text.

Meaning of statuses:

| Status | Meaning |
|---|---|
| `established` | Taken as given in this document: in a real case, a documented or verified fact (records, consistent independent sources); in a fictional or composite case, a fact set by the author. MUST NOT appear in a `formulation` document, which by definition expresses a view (CGF-E120); a `snapshot` MAY carry it when it copies a case. |
| `reported` | Stated by someone (usually the client) but not independently supported. |
| `hypothesized` | A conjecture by the clinician, a colleague, a rater or an AI tool, or a point the author leaves open ("the father may have drunk"). Readers and AI systems MUST NOT present it as fact (09 §3). A statement that comes from the client but that the clinician regards as an open question is `hypothesized` with `source: client_report`. |
| `confirmed` | A hypothesis or report supported by evidence, with `established_in` or incoming `evidence` edges. |
| `refuted` | Contradicted. Kept for traceability. |

**Allowed transitions** (CGP `set_epistemic`, CGF-E207):

| From | To |
|---|---|
| `hypothesized` | `confirmed`, `refuted` |
| `reported` | `hypothesized`, `confirmed`, `refuted` |
| `confirmed` | `reported`, `hypothesized`, `refuted` |
| `refuted` | `hypothesized` |
| `established` | none |

`reported → hypothesized` records that a report is now treated as an open question; `confirmed → reported` that the supporting evidence was withdrawn and only the report remains. These transitions bind every actor except `author`, who edits the content of their own document directly and MAY therefore also change an `established` element to any status (through CGP as well); the history of patches records that change (09 §1). A participant other than `author` MUST NOT create an element with status `established` (CGF-E203). A `confirmed` node SHOULD have a supporting `evidence` edge or `established_in`; a confirmed edge or fact SHOULD have `established_in` (lint CGF-L004).

**Two axes: origin and verification.** How a statement is known has two independent aspects, and CGF keeps them in two members:

- **origin** — who or what the statement comes from — is `source` (with `asserted_by`);
- **verification state** — how far it is checked — is `status`.

`status` values are therefore read as verification states: `established` (taken as given by the author), `reported` (taken as stated by its source, not yet checked), `hypothesized` (an open conjecture), `confirmed`, `refuted`. Any status combines with any source: "the client reports it, the clinician treats it as an open question" is `hypothesized` + `client_report`; "a relative reports it and the records confirm it" is `confirmed` + `third_party_report` with an `evidence` edge from the record. Writers MUST NOT use `status` to express origin. The correspondence with FHIR `Condition.verificationStatus` is given in 13 §1 (informative). *(Decision of Draft 6: the axes are separated by these two members rather than by a new member; this avoids a breaking change and is reviewed after field testing, OPEN-QUESTIONS 11.)*

## 7. Facts

A fact is an atomic statement about an element that should not clutter the graph: `{id, subject, text, kind?, veracity?, epistemic?, disclosure?, security?}`. `subject` MUST reference an existing element (CGF-E103). `kind` ∈ `biographical`, `event`, `relationship`, `symptom`, `secret`, `motive`, `other`. `veracity` ∈ `true`, `distorted`, `false`, `unknown` says how the statement relates to what is otherwise known: `distorted` and `false` record memories or beliefs the client holds sincerely but that other sources contradict. When another version is known (from records or third parties), the author SHOULD record it as a separate fact with the appropriate `epistemic.source`. Facts carry the same `epistemic`, `disclosure` and `security` members as nodes.

## 8. Revisions and identity

`id` identifies a logical document, `revision` an immutable state of it. Any change produces a new revision. A document with `meta.base` refers to the base by `id` and, RECOMMENDED, `revision`; tools that compare or render against the base SHOULD warn when the base has moved on.
