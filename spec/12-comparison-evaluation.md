# 12. Quality, measurement and comparison

A standard description is only useful if its quality can be judged and two descriptions can be compared. This section defines **structural completeness levels** and **structural indicators** for a single case description (Part A), and **agreement and comparison** between descriptions of the same case (Part B). All definitions are computable from the document alone. They measure what the *description* contains and how its parts are linked — not whether its content is clinically right, and not the quality of the clinical work.

Reference implementations: `tools/quality.mjs` (Part A), `tools/compare.mjs` (Part B).

## Part A. Structural quality of a case description

### 1. Scope

Structural completeness levels apply to documents with role `case`, `snapshot` or `template`. Only a valid document (10 §1) receives a level. A `formulation` is partial by design and receives no level (reported as `n/a`); structural indicators apply to all roles.

**What these measures are, and are not.** The levels and indicators are *structural proxies*: they count whether members, nodes and links of the right kinds are present. Their structure borrows from case-formulation research (below), but they are **not** the expert content ratings used there, and their validity against such ratings has **not been established**. A description can pass every check and still be clinically wrong or implausible. Until the criterion study of 14 §6 is done, they MUST NOT be reported as measures of formulation quality.

### 2. Structural completeness levels (approved as draft levels)

The levels borrow the structure that case-formulation research uses to judge comprehensiveness: first the descriptive information, then the inferred explanatory account (precipitating, perpetuating, predisposing and protective factors — the 5 Ps), then the plan, its fit to the formulation and its measurement (Eells 2010; Eells et al. 2005; Persons & Tompkins; Macneil et al. 2012). Risk is treated as a formulation, not a prediction (NICE NG225). A document reaches a level when it passes every check of that level and of all lower levels.

**Basic** — the case can be identified and its presenting picture understood.

| Id | Check |
|---|---|
| B1 | Every client has an age, birth year or life period. |
| B2 | A client owns a request recorded in the client's words (`verbatim`). |
| B3 | `case.presenting_summary` is given. |
| B4 | `case.setting` is given. |
| B5 | At least one presenting problem (symptom, emotion, behaviour, belief or functioning) is attached to a client with `has`. |
| B6 | No label or free-text member is placeholder text (CGF-L022), including `case.presenting_summary`, session summaries and notes. A skeleton filled with `x` reaches no level. |
| B7 | Risk has been considered explicitly (at least one `risk` node attached to a client with `has`; level `none` counts), and every `active` risk has a `risk_formulation`. Moved from S2 in Draft 6: a description passed to a colleague or an AI system must show that risk was considered. |

**Standard** — an explanatory account: enough for handover, a second opinion or case discussion.

| Id | Check |
|---|---|
| S1 | At least one goal addresses a request. |
| S3 | At least one protective factor or resource is described. |
| S4 | Relevant history: at least one `event`. |
| S5 | Social context: at least one `relationship` of a client. |
| S6 | At least one precipitating and one perpetuating factor (an `influences` edge with `triggers` / `maintains` / `reinforces`, or `formulation_role`). |
| S7 | Every element that is not `established` states its `epistemic.source`. |
| S8 | Functioning is described in at least one domain. |

**Comprehensive** — measured, evidenced and planned: suitable for research datasets and outcome evaluation.

| Id | Check |
|---|---|
| C1 | At least one assessment with an identified standardised instrument (`code`, `uri`, or a `registry_id` that is in the registry) and a numeric `score.value`. |
| C2 | At least one goal has `measures`. |
| C3 | At least one session is recorded. |
| C4 | There is at least one `formulation` or `diagnosis` that is not `refuted`, and each such node has at least one `evidence` edge that does not contradict it and comes from a node *with content*: a node without placeholder text that has a `description`, `statement`, `verbatim`, `definition`, `interpretation`, `task` or `risk_formulation`, or at least one fact about it. |
| C5 | Every `event` is placed in time (a non-empty `temporal`). |
| C6 | `case.treatment_context.methods` is given. |
| C7 | At least one predisposing factor is identified (`predisposes` or `formulation_role`). |
| C8 | Every `intervention` and `homework` addresses a goal or targets an element (treatment fit). |

A document MAY declare the level it claims in `meta.tags` as `cgf-level:basic|standard|comprehensive`; a quality tool SHOULD check the claim (`tools/quality.mjs` reports `claimed_level` and whether it is met).

These checks were approved by the steward as **draft levels** on 2026-11-06: they apply as defined here until clinical review and the criterion study (`research/validation-protocols.md`, study 4) confirm or change them (14 §7). The id S2 is retired (now B7) and MUST NOT be reused. They state what a description contains, not whether its content is clinically right; the content checks B6 and C4 only exclude obvious filler.

### 3. Structural indicators

Indicators are shares in [0,1], or `null` when the denominator is empty. Their names say what is counted. The first four are *named after* — not validated against — dimensions of published expert ratings of formulation quality; they count links, and a link can be clinically meaningless (a resource that "maintains" a symptom is a link; CGF-L023 flags only the most obvious cases).

| Indicator | Definition | Inspired by (not validated against) |
|---|---|---|
| `check_pass_rate` | Structural completeness checks passed / all checks. | Comprehensiveness (Eells et al. 2005) |
| `problem_linkage` | Problem nodes (symptom, emotion, behaviour, belief, functioning) with an incoming `influences` edge or a formulation's `concerns` / all problem nodes. | Coherence, elaboration (Eells et al. 2005) |
| `plan_linkage` | Goals, interventions and homework that address or target something / all of them. | Fit of plan and formulation (Eells et al. 2005) |
| `evidence_linkage` | `hypothesized` or `confirmed` nodes with an incoming `evidence` edge / all such nodes. | Testability (Persons & Tompkins; Dawson & Moghaddam 2015) |
| `epistemic_transparency` | Elements not `established` that state a source / all such elements. | — |
| `measurement_coverage` | Goals with `measures` / all goals. | Progress monitoring (Persons & Tompkins) |
| `temporal_coverage` | Events with `temporal` / all events. | — |
| `connectivity` | Nodes with at least one edge / all nodes. | — |

Draft 4 called the first four indicators `comprehensiveness`, `coherence`, `treatment_fit` and `evidence_support`; the names were changed because they suggested a validated measure of formulation quality. No validated thresholds exist for these indicators, and the standard defines none. Services, programmes or journals MAY set thresholds for their own purposes. External criteria for a validation study include the Case Formulation Content Coding Method (Eells et al.) and the Collaborative Case Conceptualization Rating Scale (CCC-RS; Kuyken et al. 2016).

**References.** Eells TD. The unfolding case formulation. Pragmatic Case Studies in Psychotherapy 2010;6(4). Eells TD et al. J Consult Clin Psychol 2005;73(4):579-589. Persons JB, Tompkins MA. Cognitive-behavioral case formulation, in Eells TD (ed.), Handbook of Psychotherapy Case Formulation, 3rd ed. (Guilford). Macneil CA et al. BMC Medicine 2012;10:111. NICE NG225, Self-harm: assessment, management and preventing recurrence, 2022. Dawson D, Moghaddam N (eds). Formulation in Action: Applying Psychological Theory to Clinical Practice. De Gruyter Open, 2015. Kuyken W, Beshai S, Dudley R, et al. Assessing competence in collaborative case conceptualization: development and preliminary psychometric properties of the Collaborative Case Conceptualization Rating Scale (CCC-RS). Behavioural and Cognitive Psychotherapy 2016;44(2). Kuyken W, Fothergill CD, Musa M, Chadwick P. The reliability and quality of cognitive case formulation. Behaviour Research and Therapy 2005;43(9). Bieling PJ, Kuyken W. Is cognitive case formulation science or science fiction? Clinical Psychology: Science and Practice 2003;10(1). Flinn L, Braham L, das Nair R. How reliable are case formulations? A systematic literature review. British Journal of Clinical Psychology 2015;54(3), doi:10.1111/bjc.12073.

## Part B. Agreement and comparison

### 4. Uses

Comparison applies whenever two descriptions of the same case exist: two clinicians or raters formulating independently (inter-rater agreement), a team formulation and an individual one, a description before and after new information, or a formulation and an expert reference in research or education.

### 5. Alignment

Comparison works in the coordinates of a shared **base** case. Each element of a formulation MAY declare `aligns_with: {document?, element}` pointing at the base element it describes. An element's **key** is, in order of precedence:

1. its entry in an **adjudicated alignment** (§5a) that covers its document (`null` there means "no counterpart");
2. its own `aligns_with.element`;
3. its own `id`, but **only** in the base document itself, or between documents of one lineage — the same document `id`, or a `snapshot` and the document named in its `meta.base`, or two snapshots of the same base — and **never** in a `formulation`.

An element with no key has no counterpart. Two elements correspond when their keys are equal and their types are the same. Each key is matched at most once; further elements with the same key count as unmatched. Short ids such as `n1` or `p1` are common, so a match by coincidental id between independent documents would inflate agreement; rule 3 excludes it (Draft 4 allowed it). A comparison tool MUST report where the alignment of each document came from (`adjudicated`, `self_declared`, `lineage`, `base`).

### 5a. Adjudicated alignment

`aligns_with` is written by the author of the formulation: the person being compared decides what they "matched". That is acceptable for teaching and discussion, but it is a source of bias in reliability research. For research use the alignment SHOULD instead be made by an **adjudicator** who did not author the descriptions being compared, ideally blind to who wrote them, and stored in a separate **alignment file** (`schema/alignment.schema.json`): the base, the adjudicator, the method, an optional fixed list of `candidates`, and for each mapped document a `map` from its element ids to base element ids or `null`. When an alignment file covers a document, its `aligns_with` members are ignored. Results based on self-declared alignment MUST be labelled as such when reported. Example: `examples/alignment-example.json`; `tools/compare.mjs --alignment`.

### 6. Scope

All node types are compared except `intervention` and `homework` (records of work rather than descriptions of the case); implementations MAY change the exclusion list but MUST report it. Statuses are effective statuses (01 §5). Elements with status `refuted` are excluded on both sides. Edges are compared only where both endpoints are in scope.

### 7. Node and edge agreement

For descriptions *A* and *B*: **matched** = corresponding nodes; **only A**, **only B** = the rest.

```
Dice    = 2·matched / (|A| + |B|)          symmetric agreement
Jaccard = matched / (matched + onlyA + onlyB)
```

When *A* is designated as a **reference** (for example an expert consensus), the same counts give `precision = matched / |B|` and `recall = matched / |A|`, and Dice equals their F1.

Edges are mapped into base coordinates through their endpoints. An edge pair is an **exact** match when type, endpoints and subtype agree (`relationship.kind`, `influences.mechanism`, `evidence.stance`), and a **partial** match (weight 0.5, in Dice and in Jaccard alike) when only type and endpoints agree. Exact matches are assigned first, then partial ones, so that the result does not depend on the order of edges in a file. An edge is compared without direction only if its type is symmetric (`associated_with`) or its relationship `kind` is symmetric in the registry; `directionality` plays no part (03).

Overall agreement is the mean of node and edge agreement (node agreement alone when neither description has edges). When neither description has a comparable node, agreement is undefined and reported as `null`. Edges are mapped only through **matched** nodes: an element that has no counterpart, or whose counterpart was already matched by another element, does not lend a counterpart to its edges.

Certainty does not affect agreement: two raters who both identify an element agree that it belongs in the case, whether one calls it confirmed and the other a hypothesis. Certainty is compared separately (§8).

### 8. Calibration

The elements of *B* are split by effective status: **confident** (`reported`, `confirmed`, and `established` in snapshots) and **hypothesised**. For each group, the share that corresponds to an element of *A* is reported (`confident_precision`, `hypothesis_precision`). High confident precision means statements made with certainty are supported by the other description; hypotheses are expected to match less often.

### 9. Flags

| Flag | Condition |
|---|---|
| `premature_confirmation` | A node of *B* is `confirmed` with neither a supporting `evidence` edge nor `established_in`. |
| `unsupported_claim` | A node of *B* with no counterpart in *A* is marked `confirmed` or `reported`. |
| `wrongly_refuted` | A node of *B* is `refuted` but corresponds to an element present in *A*. |

Flags are signals for discussion, not penalties.

### 10. Limits

Agreement measures structural overlap of descriptions. Two descriptions may differ for good clinical reasons, and high agreement does not establish that either is correct. Inter-clinician reliability of case formulations is known to be modest, especially for inferential components (Kuyken et al. 2005; Bieling & Kuyken 2003; Flinn, Braham & das Nair 2015), so an inflated metric would give a false picture.

Dice and Jaccard are **descriptive**. For research on reliability, use the research agreement profile (§11). Agreement between people is interpretable only if the same person coding the same material into CGF twice, or two coders coding one vignette, agree well enough; that coding-reliability study is a precondition (14 §6).

### 11. Research agreement profile

A study that reports agreement between independent CGF descriptions of the same case as a reliability result SHOULD follow this profile.

1. **Base and candidates.** All raters describe one base case (or vignette). The study fixes a list of candidate base elements in advance and records it in the alignment file (`candidates`); by default it is every base node except `intervention` and `homework`, excluding refuted ones. Candidates MAY include base edges.
2. **Adjudicated alignment.** Each rater's description is mapped to the base by an adjudicator who is not one of the raters (§5a). Self-declared `aligns_with` MUST NOT be used.
3. **Coding.** For each candidate and rater the value is 1 if the rater's description has a live (not refuted) element mapped to the candidate, else 0.
4. **Statistic.** Krippendorff's α for nominal data over these values, computed with the coincidence-matrix formula, which allows any number of raters and missing values: α = 1 − (n − 1) · Σ<sub>c≠k</sub> o<sub>ck</sub> / Σ<sub>c≠k</sub> n<sub>c</sub>n<sub>k</sub>. α is undefined when there is no variation in a layer, and is then reported as such, not as 1.
5. **Layers.** α is reported overall and separately for the **descriptive** layer and the **inferential** layer (by default `belief`, `formulation`, `diagnosis` and `process` nodes, and `influences`, `evidence` and `concerns` edges). Reliability of formulations is known to differ between these layers (§10).
6. **Reporting.** Report the candidate list, the number of raters and units, prevalence (share of 1s), observed unanimity, α per layer, the adjudication procedure, and the version of CGF and of the tool. Dice and Jaccard per pair MAY be added as descriptive statistics.

What α does **not** cover: whether raters agree on *how* an element is described (status, subtype, wording), and elements that are in no rater's candidate list (elements a rater added that are not in the base). Studies that need these SHOULD code them as additional categorical variables.

A tool MUST refuse an alignment file that does not fit the documents: a mapped id that is not an element of the rater's document, a target that is not an element of the base, a pair of different types (§5), a `base.revision` other than the base's, a `documents[].revision` other than that rater document's, the same rater document twice, or an adjudicator who is an author of a rater document. Reference implementation: `tools/agreement.mjs`, checked against the Python package `krippendorff` 0.9.0 (`tools/fixtures/alpha-reference.json`). Krippendorff K. *Content Analysis: An Introduction to Its Methodology*. Sage (the coincidence-matrix computation of α).
