# 04. Knowledge, disclosure and security labels

A case description has to say more than *what* is the case. It also has to say *who knows it*: whether the client is aware of it, whether the client has told the clinician, and who else in the client's world knows. And because descriptions are exchanged, the data carries labels saying how confidential it is and how it must be handled. CGF keeps these questions apart:

| Question | Member | Section |
|---|---|---|
| How certain is it, and where does it come from? | `epistemic` | 01 §6 |
| Is the client aware of it? Has the client told the clinician? | `disclosure.client_awareness`, `disclosure.status` | §1 |
| Who in the case knows, and from whom is it kept secret? | `disclosure.known_by`, `disclosure.hidden_from` | §2 |
| How confidential is it, what kind of sensitive content is it, what must a recipient do or not do with it? | `security` | §3 |

`disclosure` can be set on nodes, edges and facts; `security` also on the document, assessments, sessions, notes and transcripts, and — for free text that belongs to no element — as `case.summary_security` and `sessions[].summary_security`.

## 1. Client awareness and disclosure

`disclosure.client_awareness` describes the client's own relation to the element:

| Value | Meaning |
|---|---|
| `aware` (default) | The client knows it and can speak about it. |
| `partial` | The client knows part of it or sees it only in some situations. |
| `avoided` | The client knows but steers away from it (shame, fear, habit). |
| `unaware` | Outside the client's awareness; it shows in behaviour, emotion or patterns noticed by others. |

`disclosure.status` says whether the client has told the clinician:

| Value | Meaning |
|---|---|
| `disclosed` | The client has spoken about it. `disclosed_in` MAY name the session in which this first happened. |
| `not_disclosed` | Known from other sources (records, relatives, observation, the author of a fictional case) or inferred, but not raised by the client. |
| `withheld` | The client is known to keep it back or has declined to discuss it. |
| `unknown` (default) | Not recorded. |

These are descriptions of the clinical situation, not instructions to any software. Together with `epistemic` they distinguish, for example, "the client says she was the first to find her father" (`reported`, `client_report`, `disclosed`) from "the mother says the client was the first to find him; the client has not mentioned it" (`reported`, `third_party_report`, `not_disclosed`).

Sessions record first disclosures in `sessions[].disclosed` (05 §1). The two MUST NOT contradict each other: if an element has `disclosed_in: s2`, it SHOULD appear in `disclosed` of session `s2`.

## 2. Who knows

In family and systemic work it matters who knows what. `disclosure.known_by[]` lists person nodes in the case who know about the element; `disclosure.hidden_from[]` lists persons from whom it is kept secret. Both MUST reference person nodes (CGF-E122). Neither implies anything about the clinician, who is not a node of the case.

Example: a parent's affair known to one child and kept from the other parent is an event with `known_by: [child]`, `hidden_from: [other_parent]`.

## 3. Security labels

A case description travels between systems that have their own users, groups and access rules. CGF does not define who may access a document; that is decided by the systems that hold it, by law and by professional ethics. What CGF carries are **labels about the data**, set by the sender, that every recipient can interpret in its own access model. This follows the practice of health-data exchange standards, where security labels travel with the data and access policy lives elsewhere.

`security` MAY appear on the document (`meta.security`, default for all elements), on any node, edge or fact, on assessments, sessions, session notes and transcripts, and on case-level and session free text (`case.summary_security`, `sessions[].summary_security`):

| Member | Values | Meaning |
|---|---|---|
| `confidentiality` | `unrestricted`, `normal`, `restricted`, `very_restricted` | How confidential the sender considers the data. Informative mapping to four of the six HL7 Confidentiality codes, U, N, R, V; CGF has no equivalent of L (low) and M (moderate) (13 §1a). |
| `categories[]` | `suicide_self_harm`, `violence_abuse`, `sexual`, `substance_use`, `legal`, `reproductive`, `genetic`, `third_party_information`, `other` | Kinds of sensitive content, so that recipients can apply category-specific rules. |
| `handling[]` | `no_redisclosure`, `no_ai_processing`, `deidentify_before_secondary_use`, `delete_after_use` | Obligations the sender places on any recipient. |

Rules:

1. **Effective confidentiality** of an element is its own label; otherwise the document label; otherwise `restricted` for `real` and `deidentified` documents and `normal` for `fictional` and `composite` ones. A `risk` node is at least `restricted` unless labelled otherwise. A session note or transcript without its own label takes the session's.
2. **Effective categories**: an element's own; a `suicide` or `self_harm` risk node without categories counts as `suicide_self_harm`.
3. **Effective handling** is the union of the document's and the element's obligations.
4. A recipient MUST NOT discard labels when it stores, transforms or re-exports a document, and MUST honour handling obligations. In particular, a system MUST NOT send an element marked `no_ai_processing` to an AI system (09 §5).
5. A writer SHOULD NOT label as `unrestricted` an element with sensitive categories (lint CGF-L016) or any element of a `real` or `deidentified` case (lint CGF-L017).
6. Labels are not access-control lists. CGF deliberately has no members for users, groups, roles or read/write permissions: these are local to a system, would not survive exchange, and a file cannot enforce them. Systems that need to carry such data MAY do so in their own extension namespace (07).

7. **Free text is not covered by element labels.** Removing a labelled element does not remove what other free text says about it: a session summary, a note, the presenting summary or another element's description may name the same content. Labels cannot clean free text. Therefore:
   - writers SHOULD label free text that mentions sensitive content (`case.summary_security`, `sessions[].summary_security`, the note's or element's own `security`), and SHOULD keep the details of an element marked `no_ai_processing` out of unlabelled text;
   - a validator SHOULD report unlabelled free text that refers to an element marked `no_ai_processing` — a session that lists it in `themes` or `disclosed`, or text that repeats its label or distinctive words (lint CGF-L024; heuristic);
   - a document that contains any element marked `no_ai_processing` SHOULD NOT be sent to an AI system, even filtered, until a person has checked its free text (09 §5). The reference renderer refuses to render such a document for AI use when CGF-L024 applies, unless told that the review has been done.

## 4. Filtering by labels (informative)

A recipient or tool that needs a reduced copy, for example only `normal` content, or content without `no_ai_processing` elements, can filter by labels: keep elements whose effective confidentiality is at or below the chosen level, drop dependent edges, facts and references, and write the result as a `snapshot` with `meta.base` pointing to the source and explicit epistemic status on every element. Whether and when to filter is the recipient's policy, not part of this standard. A filtered copy MUST NOT keep references to what was removed (a removed person in `known_by`, `hidden_from`, `process.toward` or a profile's person references; a removed session in `established_in`, `disclosed_in`, `performed_in`, `assigned_in`, `observed_in`): they would make the copy invalid and would disclose that the removed element exists. Case-level free text without `case.summary_security` is filtered by the document's labels (01 §3). A copy made for an AI system is subject to rule 7 of §3 however it is produced. Reference helper: `tools/render.mjs` (`filterByLabels`).

## 5. Correspondence with HL7 security labels (normative for exporters)

A system that exports CGF labels as HL7 security labels (for example FHIR `meta.security` or the DS4P inline security label extension `http://hl7.org/fhir/uv/security-label-ds4p/StructureDefinition/extension-inline-sec-label`) MUST use the codes below; an importer SHOULD use the reverse direction and map upwards when in doubt. Code systems: `v3-Confidentiality`, `v3-ActCode` (sensitivity codes of the InformationSensitivityPolicy value set), `v3-ActCode` refrain policies, `v3-ObservationValue`. Codes were checked against HL7 Terminology (THO) 7.0.0 on 2026-11-06.

| CGF | HL7 code(s) |
|---|---|
| `confidentiality: unrestricted` | Confidentiality `U` |
| `confidentiality: normal` | `N` (import: `L` and `M` → `normal`; HL7 orders the codes U < L < M < N < R < V) |
| `confidentiality: restricted` | `R` |
| `confidentiality: very_restricted` | `V` |
| any CGF document (psychological case content) | sensitivity `BH` (behavioral health) and `MH` (mental health); add `PSY` (psychiatry disorder) when a `diagnosis` node is present |
| session notes and transcripts | `PSYTHPN` (psychotherapy note) |
| category `suicide_self_harm` | `MH` (no more specific code) |
| category `violence_abuse` | `SDV` (sexual assault, abuse or domestic violence) and/or `VIO` (violence) |
| category `sexual` | `SEX` |
| category `reproductive` | `SEX`; `PREGNANT` when pregnancy is concerned |
| category `substance_use` | `SUD` (substance use disorder); the older `ETH` (substance abuse) MAY be added for systems that expect it; `ETHUD` and `OPIOIDUD` for alcohol and opioid use disorder |
| category `genetic` | `GDIS` |
| category `legal`, `third_party_information`, `other` | no equivalent; keep as CGF labels in an extension |
| client is a minor (child profile, or age < 18) | `ADOL` (adolescent information sensitivity) |
| `handling: no_redisclosure` | refrain policy `NORDSCLCD` (no redisclosure without consent directive) |
| `handling: no_ai_processing` | **no HL7 code exists** (checked 2026-11-06); keep as a CGF label in an extension. |
| `handling: deidentify_before_secondary_use`, `delete_after_use` | no direct equivalent found |
| `epistemic.source: ai_generated` or `asserted_by: ai` | `AIAST` (v3-ObservationValue, "Artificial Intelligence asserted"), per HL7 AI Transparency on FHIR |
