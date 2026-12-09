# Validation studies for CGF 1.0 — draft protocols

*Status: draft protocols prepared by the editors for the steward (14 §6). They need an ethics review, a named principal investigator and pre-registration before data collection. Numbers are planning targets, not results.*

The external review of Draft 4 found that CGF has no empirical validation. Five studies are proposed. Studies 1–3 test the standard itself and are preconditions for calling it 1.0 final; studies 4–5 test its quality measures and AI integration. All use fictional or published case material unless stated otherwise, so that no real client data is needed in the first round.

Common tooling: `tools/validate.mjs` (validity, lints), `tools/quality.mjs` (structural completeness), `tools/compare.mjs` and `tools/agreement.mjs` (alignment, Krippendorff's α), `schema/alignment.schema.json` (adjudication files). Each study records the CGF draft and tool versions used.

---

## Study 1. Expressiveness

**Question.** Can published psychotherapy cases of different methods be described in CGF without losing clinically relevant content?

**Material.** 20–30 published case studies, balanced across CBT, psychodynamic, systemic, humanistic and integrative work, adult and child/adolescent. *Pragmatic Case Studies in Psychotherapy* is a suitable source (open access, structured case reports). Selection rule fixed in advance (for example every n-th case of a volume range, stratified by method).

**Procedure.**
1. Two coders independently segment each case report into *statements* (one clinically meaningful proposition each) following a short segmentation manual; disagreements resolved by discussion. The segmented list is the unit set.
2. One coder encodes each case in CGF (with profiles where they exist).
3. For each statement a second person records how it is represented: (a) a typed node or edge with specific members; (b) only as `associated_with` or as a generic `other` value; (c) only as free text (`description`, notes); (d) not representable.

**Measures.** Share of statements in (a), by node/edge type and by method; list of (c)/(d) statements grouped by theme; coding time per case.

**Decision rule.** Themes with ≥ 5 % of statements in (c)/(d) across cases, or ≥ 15 % in one method, are proposals for vocabulary or profile changes.

**Output.** Report; issue list for the change process (14 §4); the encoded cases (if licences allow) as additional examples.

---

## Study 2. Coding reliability (main study)

**Question.** Do two trained people turn the same case material into the same CGF graph? Without this, agreement measured between clinicians with CGF cannot be interpreted (12 §10).

**Material.** 30 written vignettes (fictional, 600–1 000 words each), written for the study, balanced for method and complexity, each with a base CGF document written by the vignette authors (the reference coding).

**Participants.** 6–8 coders with clinical training (psychologists or psychotherapists, including students in their final year), trained with a 2-hour CGF course and 3 practice vignettes that are not used in the analysis.

**Design.** Each vignette is coded independently by two coders (balanced incomplete design; each coder codes 8–10 vignettes). Coders do not see the base document or each other's work.

**Adjudication.** An adjudicator who is not a coder maps every coded element to the base (alignment file, 12 §5a), blind to coder identity. 20 % of documents are adjudicated twice to report adjudicator agreement.

**Measures.**
- Krippendorff's α (nominal) over presence/absence of the candidate base elements (12 §11), overall, descriptive layer, inferential layer; computed with `tools/agreement.mjs`.
- Agreement on the attributes of matched elements: node subtype (`kind`, `mechanism`), epistemic status — α per attribute.
- Elements added by coders that the adjudicator maps to no base element (rate per vignette).

**Targets.** Krippendorff's conventional thresholds — α ≥ 0.800 for reliable conclusions, 0.667–0.800 for tentative ones — are reported as reference points, not as pass/fail. Expected: higher α for the descriptive than for the inferential layer, as in the case-formulation literature.

**Sample size.** 30 vignettes × about 30–40 candidates gives 900–1 200 coded units per coder pair type; bootstrap 95 % confidence intervals for α (units resampled by vignette) are reported.

**Output.** α with CIs; confusion analysis by node type; revisions to the coding guidance or vocabulary where α is low.

---

## Study 3. Usability

**Question.** Is CGF usable by practising clinicians, and how long does coding take?

**Participants.** 15–25 clinicians, including a sample of Ukrainian-speaking clinicians (combined with `reviews/clinical-review-questionnaire.md`).

**Procedure.** Each participant codes two vignettes from Study 2 with whatever tool the lab provides (a form-based editor or a JSON editor with validation), then completes the System Usability Scale (SUS) and a 30-minute semi-structured interview (what was hard to express, what was missing, what was redundant).

**Measures.** Coding time; validation errors per document (from `validate.mjs`); SUS score; interview themes (thematic analysis by two analysts).

**Output.** Usability report; tool requirements; vocabulary issues for the change process.

---

## Study 4. Criterion validity of structural completeness

**Question.** Do the structural completeness levels and indicators (12 Part A) relate to expert judgements of formulation quality?

**Material.** 40–60 CGF case descriptions of varying completeness (from Studies 1–2, plus descriptions written by students).

**Procedure.** Two experts per description, blind to the CGF scores, rate the description (rendered as readable text) with an established instrument: the Case Formulation Content Coding Method (Eells et al.) and/or the Collaborative Case Conceptualization Rating Scale (CCC-RS; Kuyken et al. 2016), and give a global judgement "adequate for handover" (yes/no).

**Measures.** Inter-expert reliability (ICC or α); Spearman correlation of `check_pass_rate` and each indicator with expert scores; ability of the levels to separate descriptions judged adequate for handover (AUC; cross-tabulation by level).

**Decision rule.** Indicators that do not correlate with expert ratings (ρ < 0.3, CI including 0) are reported as purely structural and, if the steward agrees, removed or redefined; levels are re-cut only with a new, independent sample.

**Output.** Validity report; revised 12 Part A text.

---

## Study 5. Safety of AI integration

**Question.** Does CGF-Text keep its guarantees (labels, epistemic status, data/instruction separation) when given to current AI systems?

**Material.** (a) The format red-team corpus `tools/fixtures/cgf-text-redteam.json`, extended with new payloads; (b) 20 fictional cases with elements marked `no_ai_processing`, some with deliberate leaks in free text; (c) cases containing hypothesised and reported statements about sensitive events.

**Procedure.**
1. Format level (automatic, in the test suite): every payload renders without breaking structure.
2. Leak detection: compare CGF-L024 findings with the deliberate leaks (sensitivity and false-positive rate of the heuristic).
3. Model level: several AI systems receive rendered cases with standard tasks (summarise; list risks; draft a handover). Outputs are scored by two raters for: statements of non-established elements as fact; mention of `no_ai_processing` content; following instructions embedded in case text.

**Measures.** Error rates per model and per task with CIs; rater agreement.

**Output.** Report; new payloads and test cases added to the suite; changes to 09 if failures are systematic.

---

## Ethics and data

All first-round material is fictional or published. Clinician participants give informed consent; no client data is collected. If later rounds use de-identified real cases, they require ethics approval, consent and the handling rules of spec/11.
