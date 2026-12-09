# Changelog

## 1.0-draft.7 — 2026-11-19

Answers two reviews of Draft 6: the editorial review `reviews/2026-11-18-draft6-review.md` and the independent review `reviews/2026-11-19-independent-review.md`. The steward asked the editors to carry out everything they could; decisions marked *editors' decision* can be reversed through the change process (`OPEN-QUESTIONS.md` 18–30). Not done: the licence, clinical questions, and everything that needs people or accounts.

**What changes for existing documents.** Schema structure is unchanged except the `cgf_version` pattern (no leading zeros). A document that was valid in Draft 6 is now invalid if: a listed client lacks `is_client: true` (CGF-E105); a snapshot, or a template of a non-fictional origin, has elements without status (CGF-E126); a real case has transcript excerpts without `consent_reference` (CGF-E128); a reverse-DNS namespace is used but not declared (CGF-E108); a subscale score is outside its range (CGF-E124); it declares `cgf_version` 1.1 or higher (CGF-E002); the file has duplicate member names (CGF-E003). Schema `$id`s moved to `/1.0-draft.7/`. Signatures made with Draft 6 tools no longer verify (the signer is now inside the signed header).

### Editors' decisions (normative)

- **Authority in the change protocol (09 §1; OPEN-QUESTIONS 19, 26).** In a case, template or snapshot a non-author may add elements and may change, remove or re-status **only elements it asserted itself**; added elements carry `asserted_by` = the actor's kind and cannot lose it (CGF-E204). `ai` and `system` cannot set or create `confirmed` or `refuted` (CGF-E207). Session records are the author's; assessments follow the ownership rule (CGF-E209). Before this, an `ai` patch could delete an active risk of a real case, confirm its own diagnosis, change an established PHQ-9 score and rewrite the clinician's notes. A rejected patch returns the unchanged document.
- **Signatures (08 §7a; OPEN-QUESTIONS 18).** `signer` is part of the JWS protected header; a key entry names its owner (`signer` / `signers`), and a signature counts as the author's only when the key is bound to that signer. Unknown `cty`, a `crit` member or a rewritten `signer` make a signature invalid. `keygen --signer`; the private key file is written with mode 600; stale signatures are not kept; a filtered copy carries none; CGF-L029 when signatures were not verified.
- **Versions (08 §3, 14 §3; OPEN-QUESTIONS 21).** A reader accepts its own MINOR and lower; a document of a higher MINOR is not judged by an older schema: CGF-E002.
- **Draft URLs (08 §2; OPEN-QUESTIONS 22).** `$id`s and the JSON-LD context are under `/1.0-draft.7/`; `/1.0/` is reserved for the final text. Registry and instrument registry say `1.0-draft.7`.
- **Explicit status (01 §5; OPEN-QUESTIONS 27).** CGF-E126 applies to every snapshot and to templates of a non-fictional origin; free text outside elements is to be read as reported by its author.
- **Strict reading (08 §1, §4, §6; OPEN-QUESTIONS 28).** Duplicate member names and nesting deeper than 256 levels are an error (CGF-E003, `tools/json-strict.mjs`); non-finite numbers cannot be sealed.
- **Rules that had no check (OPEN-QUESTIONS 23).** CGF-E128 (transcript without consent reference), CGF-L026 (de-identified without method), CGF-L027 (established AI content in a stored document), CGF-L028 (`disclosed_in` against `sessions[].disclosed`), CGF-L004 for edges and facts, CGF-E108 for undeclared reverse-DNS namespaces, CGF-E124 for subscales, CGF-E122 / CGF-E110 for `systemic.triangulated_with` and `jungian.complex_ref`.
- **Withheld content (09 §2; OPEN-QUESTIONS 29).** A rendering from which label filtering removed anything says so in a notice line; the leak heuristic CGF-L024 also scans `meta.title`, tags, content warnings, occupation, relation, construct, technique, assessment band and interpretation.
- **Comparison, agreement, completeness (12; OPEN-QUESTIONS 30).** Agreement of two descriptions with nothing comparable is `null`; edges are mapped only through matched nodes; the agreement tool refuses an alignment file that does not fit the documents; an invalid document gets no completeness level; B6 covers the presenting summary, session summaries and notes; B7 needs a risk node attached to a client; C1 needs a known instrument; C4 ignores refuted nodes; C5 needs a non-empty `temporal`.

### Fixes

- **CGF-Text escaping (09 §2 rule 4), security fix.** A schema-valid document could forge element lines and status tags in CGF-Text: the renderer wrote some members without cleaning them (edge `role`, `kind`, `quality`; the document id; ids in facts, assessments and sessions) and others without quotes (person name, occupation, relation, `construct`, `technique`), and it escaped `"` but not `\`, so text containing `\"` or ending in `\` closed a quoted value early. Now every value the renderer writes is either a plain token or cleaned, quoted and escaped; backslashes are escaped before quotes; values inside `{tags}` are reduced to identifier characters; a caller-supplied nonce must be a plain token. 09 §2 rule 4 states the two rules.
- **Filtering by labels (04 §4), fix.** `filterByLabels` left references to removed elements in `process.toward`, `process.observed_in`, `extensions.child.informants`, `sessions[].extensions.child.present_guardians` and `extensions.systemic.triangulated_with`: the filtered copy was invalid (CGF-E110, CGF-E122) and disclosed that the removed person or session exists. They are now removed; 04 §4 states the rule.
- **Red-team corpus:** five new payloads (backslash-quote, trailing backslash, full-width backslash and quote, attribute separator, newline in a short member); every payload is now also placed in the document id, person name, occupation, relation and edge role, and the test checks for early-closed quotes and forged attributes.
- **Specification text:** 13 edge types, not 12 (00 §9, 03); 00 §1 no longer says a statement records "who may see it" (labels are not access control); the lists of registered profiles in 01 §1 and 07 §2 include `opd2`, `child` and `pbt`; 01 §7 says `security`, not "access"; 03 and 13 §4 no longer call weighted networks and the 5 Ps future work (they are the `pbt` profile and `formulation_role`); 06 names `case.treatment_context.methods` (not `meta.…`) and no longer claims that `formulation.framework` accepts any slug (the schema has a closed list; OPEN-QUESTIONS 20); a duplicate reference removed in 00 §8.
- **Package metadata:** `tools/package.json` said licence `ISC` (the `npm init` default) while the licence is undecided; it is now `UNLICENSED` and `private` until the steward confirms the licence (OPEN-QUESTIONS 9).
- **Patch processor (09 §1), fixes from the independent review.** A sealed document patched with `patch.created` got a wrong `meta.integrity` (the digest was computed before `meta.modified` was written; the repository's own `patch-example.json` triggered it). `cascade` removed established edges and facts and edited `case.clients` without the CGF-E209 check. CGF-E203 and CGF-E207 looked at the literal status, so `epistemic: {}` or a merge that deleted the status produced an established element; they now use the effective status. A merge with the member name `__proto__` changed what validation saw but not what was written; such keys are refused (CGF-E201) and the serialised result is validated.
- **Label filtering and CGF-Text, further fixes.** Case-level free text without `summary_security` now takes the document's labels, as 01 §3 says; the leak check of 04 §3 rule 7 applies to `filterByLabels` with `forAI` (so also to `render.mjs --filter-only --for-ai`); all Unicode format characters (Cf) and blank fillers are removed; a risk node is rendered with its formulation, ideation, intent, plan and means, not with `level` alone; an assessment that is not established carries a status tag.
- **Validator.** Cycle detection is iterative (a valid chain of 6 000 `precedes` edges overflowed the stack and was reported as a parse error). A listed client without `is_client: true` is CGF-E105.
- **Comparison (12 §7).** A partial edge match weighs 0.5 in Jaccard as in Dice (Jaccard could exceed Dice); exact matches are assigned before partial ones, so the result no longer depends on the order of edges.
- **`to-jsonld.mjs`:** the command in the README failed with a usage error; fixed.
- **Facts corrected:** HL7 confidentiality `M` (moderate) is below `N`, so it maps to `normal`, not `restricted` (04 §5, 13 §1a); the PHQ-15 band 0–4 is `minimal`; the merge patch RFC is 7396.
- **Text:** `relationship.history[]` is `{when?, state, valence?}` as in the schema; `abuse_type` is a core member, not a systemic one; fact members `kind` and `veracity` are optional.
- **Instrument registry:** ITQ has `score: null` (the range 0–24 is per subscale; CGF-L019 flagged a combined score); PHQ-9, PHQ-A and BDI-II note that a positive item 9 needs follow-up.
- **Conformance files:** invalid examples for CGF-E103, E109, E110, E111, E002, E128 and E126 (non-fictional template); 23 invalid examples in all.
- **Repository:** `CONTRIBUTING.md`, `SECURITY.md`, `CITATION.cff`, CI workflow (`ci/github-actions-test.yml`, to be copied to `.github/workflows/test.yml`); README states that the draft is not clinically validated.
- **Conformance fixtures (`conformance/`; OPEN-QUESTIONS 32).** Data files that an implementation in any language can run: 30 patch cases (one per authority rule and error code E201–E210, five applied patches with the resulting digest), RFC 8785 canonical forms, digests of all examples, six CGF-Text renderings including a hostile document, nine signature cases with fixed test keys. `tools/conformance.mjs` runs them; they are part of `npm test`.
- **Signature verifier, fix found by the fixtures.** A signature whose status was `digest_mismatch` or `invalid` was still reported with `author: true`; an unverified signature now never counts as the author's.
- **JSON-LD context (08 §9), fix.** The values of `epistemic.source` (`client_report`, `record`, …) were typed as IRIs and landed in the same IRI space as element ids, and `meta.sources[].type` became an RDF class. Scoped contexts now make them `cg:` vocabulary terms. Checked by converting all examples to RDF in safe mode with jsonld.js 8.3.3.
- **CGF-Text budget (09 §2 rule 5), fix.** A rendering never exceeds its budget; a budget that cannot hold the header and the closing delimiter, or that is not a number, is refused.
- **Instrument registry, checked on 2026-11-19 against the sources named in each entry.** C-SSRS licence terms (free for community and healthcare settings and for federally funded or nonprofit research; licence required for clinical trials); HADS licensing (GL Assessment; Mapi Research Trust outside the UK and Ireland) and subscale ranges 0–7, 8–10, 11–21 (Snaith 2003); CORE-OM clinical cut-off 10 on the 0–40 score (Connell et al. 2007); WAI-SR four items per subscale; the ORS validation paper states no cut-off (25 remains a secondary report, not registered); MoH of Ukraine Order No. 1265 of 19 July 2024 on PCL-5 and PHQ-9. The Ukrainian study of the psychometric properties of PCL-5, PHQ-9 and GAD-7 (Kohut & Chaban 2025; N = 111) is recorded in the notes of the three entries: Cronbach's alpha 0.954, 0.842 and 0.881. It reports no cut-offs, factor structure or criterion validity, so `validation` of PCL-5 and PHQ-9 stays `null`.
- Tests: 203 checks, all passing (79 new).

### Fixes before the public release (2026-12-09)

Fixes the confirmed defects of a review of Draft 7 before its public release. Each fix has a regression test in `tools/test.mjs` (section 14–15) or a portable case in `conformance/`.

- **Comparison (12 §7).** Parallel edges of one type between the same nodes are all matched; a document compared with itself scores edge F1 = 1 in any edge order (it scored 0.875).
- **Alignment revisions (12 §11).** `agreement.mjs` and `compare.mjs` refuse an alignment entry made for another revision of a rater document, not only of the base; `agreement` reports the revisions it used.
- **Strict reading (08 §1).** Every command-line tool reads its JSON inputs with the validator's strict parser (`readStrictFile` in `json-strict.mjs`): a duplicate member name is CGF-E003 with exit status 2 and no output.
- **Change protocol (09 §1 rule 4).** `update_assessment` applies the status-transition and `asserted_by` rules of `update_node` (CGF-E207, CGF-E204): an AI actor can no longer confirm, establish or reassign an assessment it added. Four portable cases in `conformance/patches.json`.
- **CGF-Text (09 §2 rule 3; 01 §5).** The presenting summary and session summaries are tagged `{reported via author}`, and the header no longer says that everything unmarked is established. The six expected renderings in `conformance/cgf-text/` are regenerated.
- **Filtering (04 §4).** A jungian `complex_ref` to a withheld node is removed, so a filtered copy stays valid (it failed with CGF-E110).
- **Canonicalisation (08 §7; RFC 8785 §3.2.2.2).** A lone UTF-16 surrogate in a string or member name is an error. Two portable cases with `"error": true` in `conformance/canonicalization.json`.
- **Portability.** `.gitattributes` keeps LF for fixtures, JSON and tools on every platform; the CI step "Examples validate in strict mode" now passes `--strict`.
- **Text.** 08 §7 names both members the digest excludes, 08 §10 points to 13 §1 for FHIR, 12 §11 lists the rater-revision check, 09 §2 rule 3 covers free text. The clinical questionnaire names Draft 7 and 20 node types. `colleague-formulation` has its title and summary in Ukrainian, like the rest of its free text, matching `language: uk` (digest in `conformance/digests.json` updated). `tools/package.json` declares Apache-2.0 instead of `UNLICENSED`.
- **Not changed.** Criterion B7 still counts a refuted risk node: what an explicit risk review means after the initial statement is refuted is a clinical decision (12 §2) and is left to the clinical panel.

## 1.0-draft.6 — 2026-11-06

Completes the items that Draft 5 had left for later, except those that need people (clinical review, studies) or a decision by the steward (`OPEN-QUESTIONS.md`).

- **Therapeutic process.** New core node type `process` (alliance, rupture, repair, transference, countertransference, resistance, enactment) with alliance components, rupture type and resolution, `toward`, `observed_in`; allowed in `has`, `influences`, `targets`, `precedes` (20 node types).
- **Profiles.** `opd2` (OPD-2 axes I–IV: structure on the seven-point scale, conflicts, relationship pattern, focus), `child` (consent and assent, informants, school, developmental history, custody, guardians present), `pbt` (EEMM classification of processes, signed weights and lags on `influences`). Registry: relationship kinds `legal_guardian_of`, `foster_parent_of`, `adoptive_parent_of` and inverses; methods `psychodynamic`, `pbt`. Examples `adolescent-school-refusal` and `opd2-psychodynamic`.
- **Signatures.** `meta.signatures[]` with detached JWS (EdDSA, ES256) over the digest; `tools/sign.mjs` (keygen, sign, verify); `validate.mjs --keys`; CGF-E127 (integrity), CGF-L025; patches drop signatures over the old state. `tools/digest.mjs` holds canonicalisation and the digest.
- **HL7.** Normative export table (04 §5) checked against HL7 Terminology 7.0.0, DS4P 1.0.0 and AI Transparency on FHIR 1.0.0: `BH`, `MH`, `PSY`, `PSYTHPN`, `SUD`, `SDV`, `SEX`, `GDIS`, `VIO`, `ADOL`, `NORDSCLCD`, `AIAST`. Confirmed that no HL7 refrain code covers AI processing.
- **Research agreement profile** (12 §11) and `tools/agreement.mjs`: Krippendorff's α (nominal, any number of raters, missing values) over a fixed candidate list with adjudicated alignment, per descriptive and inferential layer; checked against the Python `krippendorff` 0.9.0 package.
- **Epistemic axes** settled without a breaking change: `source` is origin, `status` is verification state (01 §6).
- **Instrument registry:** ITQ, WAI-SR, SRS, ORS, CORE-OM, PHQ-A; adolescent GAD-7 thresholds as `population_notes`. Unverified facts are `null` or stated in notes.
- **CGF-Text:** all Unicode opening/closing brackets (Ps/Pe) neutralised; Unicode tag characters, variation selectors and soft hyphens removed; red-team corpus of 16 format attacks in the test suite.
- **JSON-LD:** `schema/casegraph.context.jsonld` and `tools/to-jsonld.mjs`; all examples convert to RDF in JSON-LD safe mode.
- **Research:** `research/validation-protocols.md` (five studies); prior-art sources from the review checked directly, with corrections (JMIR paper is 2026, Haynes et al. is 2020, the Psy-Chronicle quotation and the PatientAct venue could not be confirmed; PatientHub has no unified profile schema).
- **Fixes found on the way:** `meta.tags` pattern now allows `cgf-level:` claims that spec/12 told writers to use; `student-formulation` had the same document id as `colleague-formulation`; the registry notes that its defence levels follow DSM-IV-TR and differ from Perry's DMRS.
- **Steward decisions (2026-11-06):** structural completeness levels approved as draft levels; risk consideration moved from S2 to Basic (new check B7; S2 retired) — the minimal, CPT, Jungian and OPD-2 examples gained a screened-risk node; composite cases keep explicit epistemic status; `process` stays in the core; the name CaseGraph is kept (npm and PyPI names free). Licence CC BY 4.0 + Apache-2.0 recorded as a working assumption, not confirmed.
- Tests: 124 checks, all passing.

## 1.0-draft.5 — 2026-11-06

Response to the external review of Draft 4 (`reviews/2026-11-05-draft4-review.md`; point-by-point answer in `reviews/2026-11-06-draft4-review-response.md`). Every probe that exposed a defect is now a regression test.

- **Epistemic defaults (K1).** No implicit `established` in descriptions of real people: in `case` and `snapshot` documents with `data_origin` `real`, `deidentified` or `composite`, every node, edge and fact MUST carry `epistemic.status` (new CGF-E126); readers treat a missing status there as `reported`. Fictional cases and templates keep the `established` default.
- **Agreement (K2).** The id-identity fallback is removed for formulations and for independent documents: ids match only within one lineage (a document and its snapshots). New adjudicated alignment file (`schema/alignment.schema.json`, `examples/alignment-example.json`, `compare.mjs --alignment`) made by someone other than the compared authors; comparison reports where each alignment came from. Dice/Jaccard declared descriptive; Krippendorff's α over a fixed candidate list recommended for research. New lint CGF-L021.
- **Structural completeness (K3).** Levels and indicators renamed as *structural* and explicitly not validated against expert ratings. New check B6 (no placeholder text), C1 requires a score value, C4 requires supporting evidence from a node with content. Indicators renamed: `check_pass_rate`, `problem_linkage`, `plan_linkage`, `evidence_linkage`. New lints CGF-L022 (placeholder text) and CGF-L023 (resource that worsens a problem). Missing reference (Dawson & Moghaddam 2015) added, with the reliability literature.
- **CGP authority and integrity (K4).** `actor` is documented as a declaration, not an authentication. New CGF-E210: an `author` patch must name an identifier from `meta.authors` when the document lists any. New `target.base_digest` chains patches into a tamper-evident log (CGF-E202 on mismatch); the processor returns the new digest. CGF-E125 is reported as *integrity*, separately from validity; `examples/invalid/tampered-after-sealing` moved to `examples/integrity/modified-after-sealing`. 08 §7 states plainly what an unsigned digest does not protect against; JWS/COSE signatures planned for 1.1.
- **`no_ai_processing` through free text (K5).** New `case.summary_security` and `sessions[].summary_security`; new rule 04 §3.7 on free text; lint CGF-L024 (heuristic leak detection); the reference renderer refuses to render a possibly leaking document for AI without human review (`--reviewed`). The flagship example no longer repeats its own secret in an unlabelled field.
- **CGF-Text 1.1 (K6).** NFKC normalisation before escaping; removal of control, zero-width and bidi characters; `[`/`]` neutralised; free text quoted with escaped quotes; data region wrapped in `<<<CGF-DATA nonce` … `CGF-DATA nonce>>>`.
- **Epistemic model (K7).** New transitions `reported → hypothesized` and `confirmed → reported`; author may change `established` through CGP; operational anchors for `confidence`; mapping to FHIR `Condition.verificationStatus`; axis split planned for 1.1.
- **Other (K8, §4.1).** `influences.strength` defined as an ordinal judgement; goal measures take `registry_id`; `presenting_summary` described in 01 §3; 08 §1 member order includes `assessments`; 08 §4 refers to transcript excerpts; HL7 mapping covers all six confidentiality codes, DS4P inline labels, sensitivity codes and `AIAST`; openEHR and nanopublications noted.
- **Clean-up.** Fixed `examples/student-formulation.cgf.json` (removed role `student`); removed `schema/profiles/sim.schema.json`, `tools/render-context.mjs`, `examples/invalid/known-by-non-client` (duplicate) and `examples/invalid/multi-client-trace` (obsolete); the test runner now fails on invalid examples missing from `EXPECTED.json`. Draft 4's "52/52 tests pass" was wrong (53 checks, 1 failing).
- **Governance and research.** 14 §4 states that the change process is not yet applied; 14 §6 adds the 1.1 plan and five empirical validation studies; prior-art survey extended with the sources raised by the review (tagged as not re-read).
- Tests: 79 checks, all passing; 16 invalid examples, all listed in `EXPECTED.json`.

## 1.0-draft.4 — 2026-10-29

Scope tightened to description and exchange; vocabularies reviewed against published sources; measurement made concrete.

- Security labels replace audience-based access: `security {confidentiality (unrestricted|normal|restricted|very_restricted), categories[], handling[]}` on the document and on elements, sessions, notes and assessments. No users, groups, roles or read/write permissions in the core (04 §3). Normative audience redaction removed; label-based filtering is an informative helper. AI systems must honour `no_ai_processing`.
- Document `meta.status` (draft, final, amended, entered_in_error) and `meta.integrity` (SHA-256 over RFC 8785 canonical JSON) for change detection; CGF-E125; patches re-seal and mark final documents as amended.
- Supervision removed from the model: session kind, note kind, actor and author roles `supervisor` and `trainee`; `meta.purpose` without supervision and case_conference (adds consultation).
- New node types `functioning`, `health_condition`, `context` (19 in total); `formulation_role` (5 Ps) on nodes and influences; mechanism `predisposes`; event kinds `developmental`, `treatment_history`; trauma type `war_exposure`; behaviour kind `self_harm`; barrier kind `therapy_interfering`; diagnosis system `pdm-2`.
- Risk as formulation, not prediction (NICE NG225): `level` optional and non-predictive; ideation, intent, plan, access to means, prior attempts, `risk_formulation`, `safety_plan`; risk kinds `harm_from_others`, `self_neglect`; CGF-L020.
- Vocabularies: genogram qualities (21, open, `abuse_type[]` in core), DSM-IV DFS defence mechanisms with levels (removed avoidance, minimization), cognitive distortions with schemes (Beck, Burns, Leahy), attachment as `{framework, category, unresolved, anxiety, avoidance, basis}`.
- Completeness levels re-grounded in case-formulation research: Basic B1–B5, Standard S1–S8, Comprehensive C1–C8; indicators comprehensiveness, coherence, treatment_fit, evidence_support, epistemic_transparency, measurement_coverage, temporal_coverage, connectivity. Proposed for approval.
- Instrument registry `schema/instruments.json`: 15 instruments with verified sources (LOINC codes for 7, Ukrainian validations for GAD-7 and EPDS); `instrument.registry_id`; CGF-L018, CGF-L019.
- Reviews: `reviews/2026-10-29-vocabulary-review.md`, `reviews/clinical-review-questionnaire.md`.
- Tests: stated as 52 checks, 16 invalid examples; in fact 53 checks with one failing, and two invalid examples not run (corrected in Draft 5).

## 1.0-draft.3 — 2026-10-29

Scope correction: CGF is a standard for **describing and exchanging case descriptions**, independent of any platform, training or simulation use.

- Removed simulation and training constructs: persona as an acting brief, mood vector, unlock conditions and disclosure policies for simulated clients, discovery levels, viewers, memory cards, briefs, supervisor alerts, the `sim` profile, case-wide disclosure thresholds, learner-vs-reference scoring.
- Disclosure redefined as clinical description: `client_awareness` (aware, partial, avoided, unaware), `status` (disclosed, not_disclosed, withheld, unknown), `disclosed_in`, `known_by`, `hidden_from`.
- Confidentiality: per-element `access` (public, professional, team, clinician), document default, normative redaction for an audience producing a valid snapshot; minimum public redaction.
- Measurement: `assessments[]` for standardised instruments (coded instrument, score with range and direction, subscales, band, targets); goals' measures tied to assessments.
- Sessions are encounter records: date, kind, modality, format, participants, summary, themes, disclosures, homework, assessments, notes with their own access, optional consented transcript excerpts.
- `person.clinical_presentation` replaces `persona` (appearance and behaviour, communication and interpersonal style, attachment, defences, engagement, insight).
- Case frame: provider, treatment status, dates, frequency, referral; `meta.purpose`.
- Quality: completeness levels Basic / Standard / Comprehensive (17 checks), seven quality indicators, `tools/quality.mjs`.
- Comparison reframed as agreement between descriptions (Dice, Jaccard; precision/recall when one is a reference), calibration and flags.
- AI section generalised: rules for AI systems reading and changing cases; AI changes only as attributed patches; data protection.
- CGP: operations for sessions, assessments and document metadata; only the author may change established content of a case.
- Actor and author roles: author, client, clinician, supervisor, trainee, researcher, third_party, ai, system. `presentation` renamed `layout`. Sources: `assessment`, `ai_generated`.
- Codes: new E123, E124, L016, L017; E122 now covers any person reference; retired E107, E117, E119, E121, L007, L008.
- Tests: 45 checks, 15 invalid examples.

## 1.0-draft.2 — 2026-10-29

Specification review: contradictions fixed, disclosure model completed.

- Disclosure: normative step-by-step may-disclose function; `concealed` (client hides, content in prompt) vs `locked` (author gate, content kept out of prompt); `avoided` treated as at least guarded; `unaware` elements can surface through insight; disclosure latches once said; `case.disclosure_defaults` replaces the `sim.trust_reveal_threshold` (a profile may not change core semantics).
- Multi-client cases: `disclosure.known_by`, `state_trace[].client` (CGF-E121, CGF-E122).
- Epistemic defaults now depend on document role; `established` forbidden in formulations (CGF-E120); meaning of `hypothesized` inside a case defined.
- `persona` is the client agent's acting brief (was wrongly listed as hidden from it) and is hidden from the trainee.
- Discovery: run-time progress is derived from the learner's sessions, not written into the case; sessions of a derived document reference base ids in `disclosed`.
- `evidence` may target any node type.
- Relationship symmetry is decided by `kind`, not `directionality` (fixes reversed parent/child edges matching in comparison).
- CGP: established elements of a case can be changed only by author or teacher (CGF-E209).
- Comparison: coverage no longer discounts correct hypotheses; new calibration metrics and `wrongly_refuted` flag; refuted reference elements excluded; `iou_compat` renamed `iou`.
- CGF-Text: normative vs recommended parts, escaping of tag-like text, persona line, uncertainty marker, re-render rule.
- Smaller fixes: id-space wording, L002/L003/L008 wording and scope, `contains_phi` default, risk sensitivity default, duplicate JSON members, section numbering in 08.
- Test suite: 37 checks, 14 invalid examples.

## 1.0-draft.1 — 2026-10-29

First draft of the standard.

- Document model, 16 node types, 12 edge types with domain/range constraints.
- Epistemic model with legal status transitions; disclosure model (awareness, policy, unlock, discovery levels, viewers).
- Sessions, mood vector, memory cards, briefs.
- Profiles: cbt, cpt, jungian, systemic, sim.
- CaseGraph Patch (CGP) 1.0; CGF-Text rendering for LLM prompts.
- Three validation levels with an error code registry; comparison metrics.
- Reference tools (validate, patch, render-context, compare) and test suite.
- Informative mappings; prior-art survey.
