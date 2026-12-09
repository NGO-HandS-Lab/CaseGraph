# 00. Introduction

**CaseGraph Format (CGF) 1.0 — Draft 7**
Maintained by HandS Lab. Status: public draft, not yet ratified (see 14).

## 1. Purpose

CGF is an open, technical standard for **describing a psychological or psychotherapeutic case** and **exchanging that description** between people, institutions and software. A CGF document records who the client is, what has happened to them, how they function, what they ask for, what the people working with them understand about it, what has been done and measured — and, for every statement, **how it is known**, **who knows it** and **how it must be handled**.

The aim is a shared, structured language for the descriptive part of a case, so that case descriptions become:

- **comparable** — two clinicians, a team or a research group can describe the same case in the same terms and see where they agree;
- **measurable** — standardised assessments, goals with measures and explicit links between hypotheses and evidence make progress and reasoning quantifiable;
- **assessable** — the structural completeness of a case description can be checked against defined levels and indicators (its clinical quality remains a matter of expert judgement);
- **exchangeable** — a description can move between practices, clinics, training programmes, research datasets and software tools without losing structure or privacy controls;
- **usable by AI when needed** — the same structure can be given to an AI system for analysis or support, with clear rules on certainty, provenance and confidentiality.

## 2. Who it is for

Practising psychologists and psychotherapists; clinics and services; university programmes and their students; research laboratories; authors of teaching cases and case reports; developers of clinical, research and educational software, including AI tools. CGF does not assume any particular platform, method or institution.

## 3. Typical uses (informative)

| Use | What CGF provides |
|---|---|
| Case documentation and handover | A structured record that another professional can read without re-interviewing. |
| Second opinions and case discussion | Shared language; separate formulations by different people aligned to one case; agreement measures. |
| Teaching cases and case reports | Fictional or de-identified cases in a reusable format, with explicit uncertainty. |
| Research | Datasets of cases with coded constructs, assessments and inter-rater agreement. |
| Outcome monitoring | Assessments over time linked to goals and problems. |
| AI-assisted analysis | A bounded text form that honours the data's labels, and a change protocol that keeps AI suggestions separate from established content. |

## 4. What CGF is, and is not

CGF **is**: a JSON document format with a JSON Schema (Level 1), semantic rules (Level 2) and quality lints (Level 3); a vocabulary of typed nodes and edges for persons, events, problems, cognitions, emotions, behaviours, functioning, health conditions, social and cultural context, resources, risks, requests, goals, interventions, formulations and the therapeutic process (alliance, ruptures, transference); an epistemic model; a model of disclosure and confidentiality; records of sessions and standardised assessments; method profiles (CBT, CPT, Jungian, systemic, OPD-2, process-based therapy) and a child and adolescent profile; structural completeness levels, structural indicators and agreement metrics; a change protocol (CGP); a text form for AI systems (CGF-Text).

CGF is **not**: an electronic health record (informative mappings to FHIR exist, 13), a diagnostic instrument, a classification of mental disorders (it carries ICD-11, DSM-5-TR and other codes, it does not replace them), a treatment protocol, a teaching or simulation platform, or a dialogue format.

## 5. Design principles

1. **Description first.** The standard describes cases; it prescribes no workflow, platform or method.
2. **Thin core, open extension.** The core is what every method needs; method-specific constructs live in profiles; application data lives in namespaced extensions that readers may ignore.
3. **Epistemic honesty.** Every element can say whether it is established, reported, hypothesised, confirmed or refuted, by whom and on what basis. A hypothesis is never silently presented as a fact: in descriptions of real people the status of every statement is explicit (01 §5).
4. **One document per perspective.** The case and each person's formulation of it are separate documents linked by alignment, so perspectives can be compared rather than overwritten.
5. **Measurable by design.** Standardised assessments, goal measures and evidence links are first-class.
6. **Labels, not access control.** Data origin, confidentiality, sensitive categories and handling obligations travel with the data; who may access it is decided by the systems that hold it, by law and by ethics.
7. **Machine-checkable.** Validity and completeness are defined precisely so that independent tools agree.
8. **Language-neutral content.** Identifiers and vocabularies are English; free text may be in any language.

## 6. Conformance language

The key words MUST, MUST NOT, REQUIRED, SHALL, SHALL NOT, SHOULD, SHOULD NOT, RECOMMENDED, MAY and OPTIONAL are interpreted as in RFC 2119 and RFC 8174 when, and only when, they appear in capitals.

## 7. Normative references

RFC 2119, RFC 8174 (requirement keywords); RFC 8259 (JSON); RFC 7396 (JSON Merge Patch); RFC 8785 (JSON Canonicalization Scheme); FIPS 180-4 (SHA-256); RFC 7515 (JWS), RFC 7518 (JWA), RFC 8037 (EdDSA in JOSE) for signatures (08 §7a); JSON Schema Draft 2020-12; ISO 8601 / RFC 3339 (dates and times); BCP 47 (language tags).

## 8. Informative references

HL7 Confidentiality and sensitivity codes (security labels), HL7 FHIR Data Segmentation for Privacy (DS4P) and AI Transparency on FHIR; JSON-LD 1.1 (context in 08 §9); HL7 FHIR R5 (FamilyMemberHistory, Goal, Condition, Observation, QuestionnaireResponse, Provenance), GA4GH Pedigree Standard, HL7 V3 CGPED, LOINC, SNOMED CT, ICD-11, DSM-5-TR, W3C PROV-O, MedBiquitous Virtual Patient. Prior art: `research/prior-art.md`.

## 9. Document map

| File | Content |
|---|---|
| 01-data-model | Document, roles, identifiers, epistemic model |
| 02-node-types | The 20 node types |
| 03-edge-types | The 13 edge types and their domain/range |
| 04-disclosure-and-knowledge | Client awareness, disclosure, who knows what, security labels |
| 05-dynamics | Course of work: sessions, standardised assessments, outcomes |
| 06-methodology-profiles | CBT, CPT, Jungian, systemic, OPD-2, process-based therapy, child and adolescent |
| 07-extensions | Extension rules and namespaces |
| 08-serialization-interchange | Files, media type, encoding |
| 09-llm-interop | Change protocol (CGP) and use with AI systems (CGF-Text) |
| 10-validation-conformance | Validation levels, code registry, conformance classes |
| 11-privacy-ethics-safety | Data origin, de-identification, consent, clinical boundaries |
| 12-comparison-evaluation | Structural completeness, structural indicators, agreement and comparison |
| 13-informative-mappings | FHIR, LOINC, PROV-O, property graphs |
| 14-governance-versioning | Versioning, change process, roadmap |
