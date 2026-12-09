# 13. Informative mappings

This section is **non-normative**. It shows how CGF relates to neighbouring formats so that implementers can build importers and exporters. CGF is self-contained: nothing here is required for conformance.

## 1. FHIR R5

| CGF | FHIR R5 |
|---|---|
| `person` (non-client relative) + `relationship` | `FamilyMemberHistory` (relationship, sex, born/age, condition); relationship *quality* has no FHIR home |
| `goal` | `Goal` (`lifecycleStatus` from status; `target` from `measures`; `addresses` from `addresses`) |
| `goal.status` | proposed→`proposed`, agreed→`accepted`, in_progress→`active`, achieved→`completed` + achievementStatus, abandoned→`cancelled` |
| `diagnosis` | `Condition` (`verificationStatus`: provisional/working→`provisional`, confirmed→`confirmed`, ruled_out→`refuted`) |
| `risk` | `RiskAssessment` |
| `symptom`, `emotion`, `functioning` | `Observation` |
| `health_condition` | `Condition`; medication as `MedicationStatement` |
| `assessments[]` | `Observation` (total and subscale scores; `code` from LOINC where available) and, if item answers are held elsewhere, `QuestionnaireResponse` |
| `sessions[]` | `Encounter` |
| `intervention` (performed) | `Procedure` |
| `epistemic.asserted_by`, `source` | `Provenance` |
| `epistemic.status` | `Condition.verificationStatus` (`unconfirmed`, `provisional`, `differential`, `confirmed`, `refuted`, `entered-in-error`): `reported` → `unconfirmed`; `hypothesized` → `provisional` (or `differential` when several alternatives are recorded); `confirmed` → `confirmed`; `refuted` → `refuted`; `established` → `confirmed` (no exact equivalent: FHIR has no status for an author-set fact); a document with `meta.status: entered_in_error` → `entered-in-error`. |
| Family structure | GA4GH Pedigree Standard / HL7 CGPED; relation codes via the Kinship Ontology (`codes[]`) |

No FHIR resource covers `belief`, `formulation`, client awareness or disclosure; they stay CGF-only.

## 1a. Security labels

CGF's labels follow the HL7 approach in which security labels travel with the data and the recipient must honour them. Per-element labels correspond to the *inline security labels* of HL7 FHIR Data Segmentation for Privacy (DS4P), which record a label on a portion of a resource through an extension; document-level labels correspond to `meta.security`.

| CGF `security` | HL7 security labels |
|---|---|
| `confidentiality`: `unrestricted`, `normal`, `restricted`, `very_restricted` | Confidentiality codes U, N, R, V. HL7 defines six codes (U, L, M, N, R, V); CGF has no equivalent of L (low) and M (moderate). HL7 orders them U < L < M < N < R < V, so an importer SHOULD map both L and M to `normal`, i.e. upwards. |
| `categories` | Sensitivity codes of the HL7 InformationSensitivityPolicy value set (`BH`, `MH`, `PSY`, `PSYTHPN`, `SUD`, `SDV`, `SEX`, `GDIS`, `VIO`, `ADOL` …); see 04 §5. |
| `handling`: `no_redisclosure` | Refrain policy "no redisclosure without consent" (`NORDSCLCD`). |
| `handling`: `no_ai_processing` | No HL7 equivalent: none of the refrain policy codes concerns AI or automated processing (checked 2026-11-06). Proposing one to HL7 Terminology (THO) is an option for the steward (OPEN-QUESTIONS 15). |
| `epistemic.source = ai_generated` | HL7 AI Transparency on FHIR uses `AIAST` (code system v3-ObservationValue), a security tag indicating that AI was involved in producing the data; an exporter SHOULD attach it to elements whose source is `ai_generated` or whose `asserted_by` is `ai`. |

The full, normative table for exporters is in 04 §5; codes were checked against HL7 Terminology 7.0.0, the DS4P implementation guide 1.0.0 (STU 1) and the AI Transparency on FHIR build (1.0.0) on 2026-11-06.

## 1b. openEHR (informative)

openEHR archetypes cover parts of the clinical layer — for example mental status examination and standardised questionnaires such as PHQ-9 — and are an alternative export target to FHIR for `assessments[]`, `symptom` and `functioning`. No mapping has been written.

## 2. W3C PROV-O

`epistemic.asserted_by` → `prov:wasAttributedTo`; `meta.base` and patches → `prov:wasDerivedFrom` / `prov:wasGeneratedBy`; a session → `prov:Activity`.

## 3. Property graphs and linked data

Nodes map to vertices and edges to typed relationships in GQL/Cypher-style databases without loss. The JSON-LD context is described in 08 §9. Nanopublications and micropublications (an assertion, its evidence and support or challenge relations, and provenance) are the closest formal analogue of `epistemic` + `evidence` edges and are a natural target for that context.

## 4. Research formats for case structure

Research on structured client models (for example the cognitive conceptualisation models of PATIENT-Ψ and the Client Psychological Graphs of *Graph2Counsel*, 2026) represents a client's thoughts, emotions and behaviours as nodes with relational edges. Such a graph maps to `belief` (`automatic_thought`), `emotion` and `behavior` nodes linked by `influences`. 5Ps formulations (predisposing, precipitating, perpetuating, protective, presenting) map to `formulation_role` on nodes and `influences` edges (02), with a `formulation` node for the narrative. Idiographic network approaches in process-based therapy (client networks of processes, for example classified by the dimensions of the Extended Evolutionary Meta-Model) map to nodes linked by `influences`; their operationally defined weights and time lags are carried by the `pbt` profile (06). Importers have not been written; review the released schemas first (research/prior-art.md).

## 5. Teaching-case formats

The MedBiquitous Virtual Patient standard (ANSI/MedBiquitous VP.10.1-2010) models a medical chart plus a learner activity path in XML/SCORM. A CGF case can supply the chart-like content of such a package; the learner path is outside CGF's scope.
