# 14. Governance and versioning

## 1. Steward

HandS Lab maintains CGF as an open format. The intent is to move governance to a neutral body or community group once there are independent implementations. Until then this document is a **public draft**.

## 2. Licensing

Specification text (`spec/`, `README.md` and other prose): CC BY 4.0 (`LICENSE-docs`). Schemas, registries, reference tools, conformance fixtures and examples: Apache-2.0 (`LICENSE`), chosen over MIT for its explicit patent grant. Confirmed by the steward (CGF-4, OPEN-QUESTIONS 9). Examples are fictional.

## 3. Version numbers

`MAJOR.MINOR`:

- **MINOR** — backward-compatible: new optional members, new open-vocabulary values, new registered profile, new lint codes.
- **MAJOR** — breaking: new or removed node/edge types, changed required members, changed semantics of existing members.

A document declares `cgf_version`. Readers follow 08 §3: a reader accepts its own MINOR and lower ones, and does not judge a document of a higher MINOR by an older schema. Each schema file carries its version in `$id`; drafts use a draft path (`/1.0-draft.N/`) and `/1.0/` is reserved for the final text.

## 4. Change process

1. Proposal (issue) stating problem, alternatives, impact on existing documents.
2. Draft change with schema, spec text, a valid and an invalid example.
3. Review period of at least 30 days for MINOR, 90 for MAJOR.
4. Acceptance requires two independent reviewers, at least one a practising clinician or educator.
5. Entry in `CHANGELOG.md`; deprecated features remain for at least one MAJOR.

New registry values (emotions, kinds, markers) are MINOR and need no review period beyond a pull request.

**Status of the process.** Until the steward adopts it, this process is declarative. Drafts 1–4 were produced on one day (2026-10-29) by the editors, and Draft 5 (2026-11-06) answers one external review (`reviews/2026-11-05-draft4-review.md`). None of these drafts has passed the review periods or the two independent reviewers of rule 4; the review notes in `reviews/` are editorial self-reviews unless stated otherwise.

## 5. Profile registration

A profile is registered by contributing its schema, specification, and a validating example; the namespace id is then reserved. Reverse-DNS profiles need no registration.

## 6. Roadmap

### Done in Drafts 5–6 (2026-11-06)

Patch hash chain and optional JWS signatures (08 §7–7a); normative HL7 export table (04 §5); research agreement profile with Krippendorff's α (12 §11); epistemic axes settled as `source` + `status` (01 §6); `process` node type (02); profiles `opd2`, `child`, `pbt` (06); instruments ITQ, WAI-SR, SRS, ORS, CORE-OM, PHQ-A (05 §3a); JSON-LD context (08 §9); CGF-Text red-team corpus in the test suite.

### Done in Draft 7 (2026-11-19)

Fixes and decisions from the reviews of 2026-11-18 and 2026-11-19 (`reviews/`, `CHANGELOG.md`): escaping of every value in CGF-Text and a notice when content is withheld; ownership rule for non-author actors and limits on `ai` and `system` in CGP (09 §1); signer inside the signed header and key-to-signer binding (08 §7a); version rule and CGF-E002 (08 §3); duplicate member names as an error (CGF-E003); explicit status in every snapshot and in non-fictional templates; draft URLs.

### Empirical validation of the standard (precondition for 1.0 final)

Draft protocols: `research/validation-protocols.md`.

1. **Expressiveness.** Code 20–30 published cases of different methods into CGF; report the share of statements expressible without `associated_with` or free text, and losses by type.
2. **Coding reliability.** Two independent coders turn the same vignette into a graph (about 30 vignettes); α over a fixed candidate list, separately for descriptive and inferential layers (12 §11). Without it, agreement between clinicians measured with CGF cannot be interpreted.
3. **Usability.** Coding time, SUS, interviews; a sample of Ukrainian-speaking clinicians together with `reviews/clinical-review-questionnaire.md`.
4. **Criterion validity of structural completeness.** Correlate levels and indicators with expert ratings (Case Formulation Content Coding Method, CCC-RS); test whether levels separate cases experts judge adequate for handover.
5. **Safety of AI integration.** Model-level tests of CGF-Text and of the leak lint, building on the format red-team corpus already in `tools/test.mjs`.

### Further roadmap

1. Clinical review panel for vocabularies, completeness levels, node types and the new profiles (psychologists and psychotherapists from several methods; OPD practitioners for `opd2`).
2. Publish schema and context URLs and register media types.
3. Profiles: PDM-2, ACT, DBT, schema therapy.
4. Extend the instrument registry with further measures and Ukrainian validation studies as they are published.
5. FHIR export tool (using 04 §5 and 13); importers for PatientHub JSON profiles and other client-model formats.
6. An independent second validator (another team, another language) and a separately published conformance suite.
7. Field testing with practices, a clinic, a university programme and a research group.

## 7. Status of this draft

Draft 7 reflects one author team's judgement, revised after one external review and two editorial reviews (`reviews/`), and has no independent implementation yet. Primary sources still have to replace secondary ones for the defence-mechanism scale (DSM-IV-TR, Appendix B; the registry follows the editors' reading of it, which differs from Perry's DMRS) and genogram conventions (McGoldrick, Gerson & Petry, *Genograms: Assessment and Treatment*, 4th ed., Norton 2020). Independent clinical review of vocabularies, thresholds and profiles is REQUIRED before the standard is called 1.0 final.
