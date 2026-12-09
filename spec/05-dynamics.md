# 05. Course of work: sessions, assessments, outcomes

The graph describes the case; this section describes the **work over time**: encounters, standardised measurements and change. Together they make a case description measurable.

## 1. Sessions

`sessions[]` records encounters (sessions, consultations, assessment meetings, reviews):

| Member | Description |
|---|---|
| **`id`**, **`number`** | Identifier and order (≥ 1). Session ids are unique (CGF-E100). |
| `date`, `start`, `duration_min` | Partial date; RFC 3339 start time; length in minutes. |
| `kind` | `intake`, `assessment`, `therapy`, `review`, `crisis`, `follow_up`, `termination`, `other`. |
| `modality` | `in_person`, `video`, `phone`, `text`, `other`. |
| `format` | `individual`, `couple`, `family`, `group`. |
| `participants[]` | Person nodes present (CGF-E123 if not a person). |
| `method` | Method slug (06). |
| `summary` | Free-text summary. |
| `summary_security` | Labels for the summary (04 §3); default: the session's `security`. |
| `themes[]` | Elements worked on. |
| `disclosed[]` | Elements the client disclosed for the first time (04 §1). |
| `homework[]` | Homework nodes assigned. |
| `assessments[]` | Assessments administered (§3). |
| `notes[]` | `{text, author_role?, author?, kind?, created?, security?}`; `kind` ∈ `progress`, `observation`, `plan`, `other`. |
| `transcript` | Optional verbatim `excerpts[] {speaker, text, note?}` with `consent_reference` (11 §6). |
| `graph_revision` | Revision of the case document the session record refers to. |
| `security` | Labels for the session record (04 §3). |

Interventions performed in a session are `intervention` nodes with `performed_in`; confirmations made in a session are recorded with `epistemic.established_in`. All session references MUST resolve (CGF-E110).

**Derived documents.** In a document with `meta.base` (a formulation or snapshot), `disclosed[]` and `themes[]` refer to elements of the base case; a validator checks them when the base is available. Sessions conducted by the author of a formulation MAY be recorded in that formulation.

## 2. Change over time

Change is recorded in four complementary ways:

1. **Revisions** of the case document (01 §8), each produced by a CGP patch (09 §1) that records who changed what and why.
2. **Status members** on nodes: `symptom.course`, `goal.status` and `goal.progress`, `homework.status`, `intervention.outcome`, `risk.status`.
3. **Temporal members** (`temporal`, `relationship.history[]`) for change in the client's life before and outside the work.
4. **Repeated assessments** (§3), which give comparable numbers across time.

## 3. Standardised assessments

`assessments[]` holds results of questionnaires, rating scales, structured interviews and tests:

| Member | Description |
|---|---|
| **`id`** | Shares the id space of graph elements. |
| **`instrument`** | `{name, version?, language?, code?, uri?, registry_id?}`. `registry_id` refers to the CGF instrument registry (§3a). `code` is a `{system, code, display?}` reference, for example LOINC `70274-6` (GAD-7 total score) or `44261-6` (PHQ-9 total score). |
| **`subject`** | Person assessed (CGF-E123 if not a person). |
| **`date`** | Partial date of administration. |
| `session` | Session in which it was administered. |
| `mode` | `self_report`, `clinician_rated`, `observer_rated`, `performance`, `interview`. |
| `informant` | Person who answered, if not the subject (for example a parent). |
| `score` | `{value, min?, max?, unit?, direction?}`; `direction` ∈ `higher_is_worse`, `higher_is_better`. `value` MUST lie within `[min, max]` when both are given (CGF-E124). |
| `subscales[]` | Named scores with the same shape. |
| `band` | Severity band or category as defined by the instrument (for example `moderate`). |
| `interpretation` | Free text. |
| `targets[]` | Elements the result bears on (symptoms, risks, goals). |
| `epistemic`, `security`, `extensions` | As for elements. Assessment results are normally `established` with source `assessment`. |

Rules:

1. Writers SHOULD identify an instrument by a code system where one exists (LOINC, SNOMED CT) and MUST NOT invent codes; an uncoded instrument is identified by `name` and `version`.
2. CGF does not define scoring rules or cut-offs; `band` and `interpretation` record those of the instrument as applied by the clinician.
3. Licensed instruments: CGF stores scores, not item content. Writers MUST NOT include copyrighted item wording unless licensed to do so.

### 3a. Instrument registry

`schema/instruments.json` is a registry of commonly used instruments: identifier, full name, construct, number of items, total score range and direction, subscales, published bands and screening thresholds, LOINC codes where they exist, licence status, and Ukrainian-language versions and validation studies where published. Every entry lists the sources it was verified against; `null` means *not verified*, not *does not exist*. The registry contains no item wording.

An entry MAY carry `subscales[]`, a `scoring_note`, and `population_notes[]` (thresholds reported for a specific population, such as adolescents, with their source). For instruments without a single total (for example the ITQ or the DASS-21), `score` is `null` and `subscales[]` give the ranges, so that CGF-L019 is not applied to a combined score. Entries of Draft 6: ITQ, WAI-SR, SRS, ORS, CORE-OM, PHQ-A, and adolescent thresholds for GAD-7.

Rules: an assessment that names a `registry_id` unknown to the registry is noted (CGF-L018); a score outside the registered range is flagged (CGF-L019). Registry entries are added through the change process (14 §4) with sources.

## 4. Outcomes and goals

A goal's `measures[]` (`{name, instrument?, registry_id?, unit?, baseline?, target?, current?}`) state how progress is judged. A measure is tied to assessments of the client through `registry_id` (equal to `assessments[].instrument.registry_id`) or `instrument` (a code equal to `assessments[].instrument.code`). When a measure is so tied, `baseline` and `current` SHOULD agree with the first and the latest of those assessments. An outcome summary for a goal is then computable as change from baseline and whether the target is reached.

## 5. Homework

Homework between sessions is modelled as `homework` nodes assigned in one session (`assigned_in`) and reviewed later (`status`). The session's `homework[]` lists those assigned in it.
