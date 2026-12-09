# Prior art: are there existing standards for this?

*Research note for the CaseGraph Format (CGF) 1.0 draft — 2026-10-29.*

## Method and limits

The first pass of this note was made without web search (pages read directly by URL). A **second pass with keyword search** was run later the same day (section 6) and its findings are folded into the conclusion. Search was limited to five queries and result pages were read through a summarising fetcher, so coverage is still partial. Every claim carries a verification tag:

- **[V]** — verified by reading the cited page during this work.
- **[M]** — from the author's background knowledge; **not** re-checked. Treat as a lead, not a fact.
- **[R]** — reported, with quotations, by the external review of Draft 4 (`reviews/2026-11-05-draft4-review.md`); not re-read by the editors.

Absence from this list does **not** prove that no competing format exists; the remaining open searches are listed at the end.

## Conclusion

Nothing found fits the problem as a whole. Several mature standards cover **parts** of it, and CGF should align to them rather than compete. None of the verified sources defines a graph of a psychotherapy case that carries (a) an *epistemic status* per element (fact, report, hypothesis, confirmed, refuted), (b) a record of *who knows what* — the client's awareness, what the client has disclosed, who in the family knows — together with per-element *confidentiality* for sharing, (c) method-specific constructs for CBT, CPT, Jungian and systemic work, and (d) defined *completeness levels and agreement measures* for case descriptions. That is the gap CGF targets.

**Second-pass update (keyword search).** Still no published interchange standard for psychotherapy case graphs was found. But the idea itself is now clearly active in research: *Graph2Counsel* (April 2026) generates counselling sessions from "Client Psychological Graphs" and *PatientAct* (August 2026) uses 5Ps case formulations. Both are simulation research, but they show that structured case models are converging on similar building blocks (cognitions, emotions, behaviours, formulations). Neither page described a released, versioned graph schema. CGF should therefore (a) cite and align with these lines of work, (b) stay able to import such graphs, and (c) publish early, since the field is converging on the same idea without a shared format. The MedBiquitous VP standard was confirmed as ANSI-approved and is XML/SCORM-based.

## 1. Closest in purpose: virtual patients and case-based learning

| Source | What it is | Tag | Relevance |
|---|---|---|---|
| MedBiquitous **Virtual Patient** data standard | **Second pass [V]:** ANSI/MedBiquitous VP.10.1-2010, v1.0 (6 April 2010), "Approved Standard"; XML Schemas (`virtualpatientdata.xsd`, `dataavailabilitymodel.xsd`, `activitymodel.xsd`) in a SCORM 2004 4th Ed. zip package; five parts (Virtual Patient Data, Media Resources, Data Availability Model, Activity Model, Player spec). VPD root holds PatientDemographics, VPDText, Medication, InterviewItem, PhysicalExam, DiagnosticTest, Diagnosis, Intervention, Organization, XtensibleInfo — medical-chart oriented, no psychological constructs. Source: AAMC MedBiquitous download. First pass: The Wikipedia article on virtual patients states that the MedBiquitous consortium set up a working group in 2005 "to create a free and open data standard for expressing and exchanging virtual patients", and that it became an **ANSI standard in 2010**. It cites "An XML Standard for Virtual Patients". | [V] | The nearest precedent for *exchanging a teaching case between systems*. Its Activity Model is a learner path; its Virtual Patient Data is a medical chart. Whether the standard is still maintained was **not** confirmed. |
| **OpenLabyrinth** | Case-based learning software; cases are *maps* of *nodes* joined by links, with counters recording state. | [V] (`openlabyrinth.ca`) | Same family: graph of authored nodes. Its nodes are narrative steps, not people, events and beliefs. Whether it exports the MedBiquitous format was **not** confirmed by the page. |

**Implication.** The precedent of an open, ANSI-style *exchange* standard for teaching cases supports the goal. CGF differs in what the graph *represents* (the case world and the clinician's reasoning, not a navigation path). Appendix material should say so and offer an informative export of a CGF case to a linear scenario.

## 2. Clinical record standards (adjacent, not a replacement)

| Source | Finding | Tag | Use in CGF |
|---|---|---|---|
| HL7 FHIR **FamilyMemberHistory** (R5, trial use) | Records conditions of relatives with levels of precision: relationship, sex, born/age/deceased, `condition[]`, `procedure[]`, `status`. Explicitly a basis for genetic pedigree analysis. No relationship *quality*. | [V] (`hl7.org/fhir/familymemberhistory.html`) | Informative mapping for family members (spec/13). Confirms that relationship *quality* needs its own vocabulary. |
| HL7 FHIR **Goal** (R5, trial use) | `lifecycleStatus` (proposed … completed, cancelled, rejected), separate `achievementStatus`, `target[]` with `measure`/`detail`/`due`, and `addresses` pointing at Condition/Observation/RiskAssessment etc. | [V] (`hl7.org/fhir/goal.html`) | The goal node follows the same split between a plan state and a progress measure, and `goal.measures[]` mirrors `target`. Status vocabularies are mapped in spec/13. |
| FHIR Condition, CarePlan, RiskAssessment, Observation, Provenance | Named by the Goal page (RiskAssessment, Observation) or known from background. | Goal page [V]; others [M] | Export targets only. FHIR has no resource for beliefs, formulations or disclosure policy. |
| **GEDCOM 7.0** | Genealogy format: `INDI`/`FAM` records, sources and hypothesised facts. States no coverage of clinical or psychosocial relationship quality. | [V] (`gedcom.io/specifications/FamilySearchGEDCOMv7.html`, first 100 000 of 106 627 characters) | Confirms the family-structure layer is covered by others while the *clinical* layer is not. Its explicit notion of "hypothesized facts" parallels CGF's `epistemic.status`. |
| HL7 V3 **Clinical Genomics Pedigree (CGPED)** and **GA4GH Pedigree Standard** | CGPED: ANSI-approved July 2007 (R1-2007), normative, a Family History Model for EHR/decision support. GA4GH Pedigree Standard: computable exchange of family structure; relationships coded with the Kinship Ontology (KIN); detailed clinical data left to other standards; **no psychosocial relationship quality**. | [V] (`wiki.hl7.org/Product_CGPED`, `pedigree.readthedocs.io`) | Informative mapping of `person` + family edges; CGF may reference KIN codes via `codes[]`. Confirms the quality layer is uncovered. |
| NSGC pedigree nomenclature; McGoldrick–Gerson genogram conventions | Standard drawing conventions for pedigrees and genograms. | [M] | CGF's `relationship.quality` vocabulary (close, distant, conflictual, fused, cutoff, abusive, neglectful) follows genogram usage. Must be checked against the primary texts before 1.0 final. |

## 3. Ontologies for mental functioning and disease

| Source | Finding | Tag |
|---|---|---|
| **Mental Functioning Ontology (MF)** | OBO Foundry ontology, "an overarching ontology for all aspects of mental functioning", built on BFO and related to OGMS; CC BY 3.0; maintained by Janna Hastings. | [V] (`obofoundry.org/ontology/mf.html`; the page lists no classes) |
| **Mental Disease Ontology (MFOMD)** | Describes and classifies mental diseases, with annotations to DSM-IV and ICD codes; CC BY 3.0. | [V] (`obofoundry.org/ontology/mfomd.html`) |
| **HiTOP** | Empirical hierarchical classification of psychopathology. The site does **not** present a data or interchange format. | [V] (`hitop-system.org`) |
| **Cognitive Atlas** | Collaborative knowledge base of cognitive-science concepts, tasks, phenotypes and theories (CC BY-SA 3.0 US); an API is linked, interchange format not stated. | [V] (`cognitiveatlas.org`) |
| RDoC, Behaviour Change Intervention Ontology (BCIO), HPO, SNOMED CT, ICD-11, DSM-5-TR | Known classification/ontology resources. The BCIO page address tried did not load. | [M] / not verified |

**Implication.** These describe *what mental phenomena and diseases are*, not *one particular case*. CGF therefore reserves `codes[]` on every node (ICD-11, DSM-5-TR, SNOMED CT, HPO, LOINC) so that elements can be anchored to them, and does not redefine disease or mental-function classes. A later informative mapping from node types to MF classes is worth evaluating; the MF page gave no class list, so no mapping was drafted.

## 4. Structured case models in AI research

| Source | Finding | Tag |
|---|---|---|
| **Graph2Counsel** (Mandal et al., arXiv 2604.20382, 22 Apr 2026) | Generates 760 synthetic counselling sessions from 76 **Client Psychological Graphs** (nodes: cognitive, emotional and behavioural states; edges: relations among them); code, data and model stated to be public. The page read gave no node/edge schema or file format. | [V] (abstract only) |
| **PatientAct** (arXiv 2608.12750, Aug 2026; venue not confirmed, see section 7) | LLM client simulation using the **5Ps** case formulation (not tied to one modality) and a dynamic memory layer whose items carry **trust thresholds**: symptoms early, formative memories only after sustained alliance. Graph structure not stated. | [V] (summary page) |
| **PsyCLIENT**, **Interactive Agents / SimPsyDial** (Qiu et al.) | Client simulation from conversational trajectories / role-played persona; no graph or exchange format stated. | [V] (abstracts) |
| **CARE-Bench** (arXiv 2511.09407) | Benchmark of diverse client simulations; listed in search results, not read. | not verified |
| **PATIENT-Ψ** (Wang et al.; arXiv 2405.19660) | An LLM patient-simulation framework for CBT training built on **cognitive models**. Each model is a Beck-style *Cognitive Conceptualization Diagram* with eight components: relevant history, core beliefs, intermediate beliefs, coping strategies, situation, automatic thoughts, emotions, behaviours (plus an "intermediate beliefs during depression" field). The dataset **PATIENT-Ψ-CM** has 106 such models authored by clinical psychologists. | [V] (`arxiv.org/abs/2405.19660`, `arxiv.org/pdf/2405.19660`) |

**Implication.** This is the strongest evidence that structured case models improve simulated clients, and it is CBT-only and a fixed form rather than a graph or an exchange standard. CGF's `cbt` profile covers all eight components (history → `event`/`person`; core and intermediate beliefs and automatic thoughts → `belief.kind`; coping strategies → `behavior`; situation → `event` with `is_situation`; emotions → `emotion`; behaviours → `behavior`). Graph2Counsel and PatientAct (above) show the same direction independently. The 5Ps formulation used by PatientAct (predisposing, precipitating, perpetuating, protective, presenting) is a candidate for an informative profile.

## 5. Generic building blocks CGF relies on

| Source | Finding | Tag | Use |
|---|---|---|---|
| **JSON-LD 1.1** | W3C Recommendation (16 July 2020): JSON serialisation of Linked Data. | [V] (`w3.org/TR/json-ld11/`) | Optional future context file (roadmap), keeping CGF documents usable as RDF. |
| **W3C PROV-O** | Entity / Activity / Agent with `wasGeneratedBy`, `wasDerivedFrom`, `wasAttributedTo`, `wasAssociatedWith`. | [V] (`w3.org/TR/prov-o/`) | `epistemic.source`, `asserted_by`, `meta.base` and patches map onto PROV (informative mapping in spec/13). |
| **ISO/IEC 39075 (GQL)** | Property-graph query language, edition 1 published April 2024. | [V] (`iso.org/standard/76120.html`) | CGF is a *document* format, not a query language; the typed nodes and edges map cleanly onto a property graph, which makes GQL/Cypher import straightforward. |
| JSON Schema 2020-12, RFC 7386 (JSON Merge Patch), RFC 2119/8174 | Specification machinery. | [M] | Used directly. |
| xAPI / IMS Caliper | Learning-event standards. | [M] | Candidates for exporting session timelines. Not verified. |

## 6. Second pass: name check and remaining gaps

- **"CaseGraph" name search [V, weak]:** one query returned only unrelated graph-layout tools (Graph#, ArcGIS Graph toolset, CaseMap). No psychotherapy-format collision seen. A proper trademark/registry check (npm, PyPI, GitHub, USPTO/EUIPO) is still required before publication.
- **Case-formulation ontologies / RDF:** the query returned no relevant standard (hits were JMIR preprint and thesis pages, not read).
- **Genogram/ecomap software with an open data format:** not found; GA4GH/HL7 results cover genetic pedigrees only.

## 7. Third pass: sources raised by the external review of Draft 4 (2026-11-05), checked 2026-11-06

The review found that the survey missed adjacent standards and research lines. On 2026-11-06 the editors re-checked each source directly. Tags: **[V]** verified by reading the page; **[R]** only as reported by the review. Where the review was wrong, the correction is stated.

| Source | Finding | Tag | Use in CGF |
|---|---|---|---|
| **HL7 FHIR DS4P** (Data Segmentation for Privacy), IG 1.0.0, STU 1 | "Inline security labels are defined to enable recording a security label on a portion of a FHIR resource" via the extension `…/StructureDefinition/extension-inline-sec-label`. | [V] `hl7.org/fhir/uv/security-label-ds4p/inline_security_labels.html` | Direct analogue of CGF per-element labels (04 §5). |
| **HL7 InformationSensitivityPolicy** value set (THO 7.0.0) | 49 concepts, including `BH`, `MH`, `PSY` (psychiatry disorder), `PSYTHPN` (psychotherapy note), `SUD`, `ETH`, `ETHUD`, `OPIOIDUD`, `SDV`, `SEX`, `GDIS`, `VIO`, `ADOL`. | [V] `terminology.hl7.org/7.0.0/ValueSet-v3-InformationSensitivityPolicy.html` | Normative export table 04 §5. |
| **HL7 RefrainPolicy** value set | 19 codes incl. `NORDSCLCD` "Prohibition on redisclosure without patient consent directive"; **no code concerns AI or automated processing**. | [V] `terminology.hl7.org/en/ValueSet-v3-RefrainPolicy.html` | `no_redisclosure` → `NORDSCLCD`; `no_ai_processing` has no equivalent. |
| **HL7 AI Transparency on FHIR** (hl7.fhir.uv.aitransparency 1.0.0, CI build) | "`AIAST` is an HL7 Observation value for metadata that indicates that AI was involved"; code system v3-ObservationValue; "Any Resource SHALL have the code `AIAST` in `.meta.security`" for AI-involved data. Correction: the review called it a ballot; the build reads 1.0.0. | [V] `build.fhir.org/ig/HL7/aitransparency-ig/en/requirements.html` | `ai_generated` → `AIAST`. |
| **FHIR `Condition.verificationStatus`** | unconfirmed, provisional, differential, confirmed, refuted, entered-in-error. | [M] (FHIR R5; not re-read) | Mapping in 13 §1; axes in 01 §6. |
| **openEHR archetypes** | Clinical models incl. mental status and PHQ-9. | [R] | Alternative export target (13 §1b). |
| **Nanopublications / micropublications** | Assertion + evidence + support/challenge + provenance. | [M] | Analogue of `epistemic` + `evidence`; JSON-LD (08 §9). |
| **Ong CW, Arnaout H, Sheehan K, Fox E, Owtscharow E, Gurevych I.** *Testing the utility of using large language models to create personalized networks from therapy session transcripts: a proof of concept study.* arXiv:2512.05836 (5 Dec 2025) | 8,028 utterances from 77 transcripts (N = 6); pipeline identifies, clusters, labels and links clinically relevant processes; annotation dimensions "taken from the extended evolutionary meta-model (EEMM)"; mentions perceived causal networks (Andreasson et al. 2023). Rater agreement on performance ranged from poor to substantial. The acronym "PECAN" does not appear. | [V] | `pbt` profile (06). |
| **Yokotani K, Jikihara Y, Koiwa K.** *Knowledge graphs based on meta-analysis papers improve the quality of case formulation: mixed methods design.* JMIR Formative Research **2026**;10:e76808, doi:10.2196/76808 | "This study aims to demonstrate that providing a knowledge graph based on meta-analytic literature can enhance CF quality." Correction: the review dated it 2025. | [V] | Related use of graphs in case formulation. |
| **Haynes SN, O'Brien WH, Godoy A.** *A proposed model for the psychometric evaluation of clinical case formulations with quantified causal diagrams.* Psychological Assessment **2020**;32(6):541-552, doi:10.1037/pas0000811 | Abstract not read. Correction: the review dated it 2025. | [V] (bibliographic record) | Relevant to 12 Part B; **to read in full**. |
| **PatientHub** — Sabour S, Ng TY, Huang M. *A unified framework for patient simulation.* arXiv:2602.11684 (Feb 2026); code `github.com/Sahandfer/PatientHub` (MIT) | 16 simulators, a graph-based orchestrator, LLM-as-judge evaluation; profiles are JSON files per simulator, converted between formats with an `adapt` command; **no unified profile schema** is published on the abstract or README. | [V] | Not a competing format. An importer would read its JSON profiles. |
| **PatientAct** — Sabour S, Ng TY, Chen Y, Bi G, Zhao J, Huang M. *Theory-grounded mental health client simulation.* arXiv:2608.12750 (Aug 2026) | "Our profiles integrate the 5Ps clinical case formulation". The Findings of EMNLP 2026 venue reported by the review **could not be confirmed**. | [V] (venue not confirmed) | 5Ps via `formulation_role`. |
| **CARS** in Qin Y, Zhao J, Ma C, Tao Y, Yang M, Liu C, Hu B. *When clients stop following: a Cognitive Conceptualization Diagram-driven framework for strategic counseling.* arXiv:2606.04389 (Jun 2026) | CARS is the client simulator that "explicitly models dynamic resistance via Cognitive Conceptualization Diagrams". | [V] | CCD maps to the `cbt` profile; resistance to `process` kind `resistance`. |
| **Psy-Chronicle** — Gou C. arXiv:2605.22140 (2026) | Semester-long synthetic counselling dialogues built on "a semester-spanning temporal stress event graph". The sentence quoted by the review ("life events … not linked into a timeline with dates and dependencies") **does not appear** in the paper; its critique is that prior datasets "lack explicit modeling of clients' long-term life backgrounds, event triggers, and cross-session change processes". | [V] | `temporal` and `precedes` cover dated, ordered events. |
| Case-formulation reliability and quality: Kuyken et al. 2005; Bieling & Kuyken 2003; Flinn, Braham & das Nair 2015; CFCCM (Eells); CCC-RS (Kuyken et al. 2016) | Inter-clinician reliability of formulations is modest, especially for inferential parts. | [V] titles/journals of Kuyken 2005, Flinn 2015, CCC-RS; Bieling & Kuyken [M] | 12 §5a, §10–11; `research/validation-protocols.md`. |

**Updated conclusion.** No published interchange standard for psychotherapy case graphs was found by the review or by this check; PatientHub, the nearest candidate, has no unified profile schema. The security-label, AI-provenance and verification-status parts of CGF have mature precedents, now mapped in 04 §5 and 13.

**Name check (2026-11-06).** Web searches for "CaseGraph" as software or trademark returned only unrelated legal case-management products. Package registries: `casegraph` and `@casegraph/core` are not registered on npm; `casegraph` is not on PyPI. GitHub: about 34 repositories named casegraph, all small (≤ 1 star), mostly legal-evidence or fraud-investigation graph tools; none is a data standard. Trademark registers (EUIPO, USPTO, Ukraine) were not searched.

## What still needs searching

1. Read the Graph2Counsel repository: does it release a CPG schema? If so, write an import mapping (spec/13).
2. 5Ps and other formulation frameworks as machine-readable models; Beck CCD beyond PATIENT-Ψ.
3. BCIO, RDoC, MF class lists for an informative mapping.
4. Genogram conventions primary texts (McGoldrick–Gerson) for `relationship.quality`.
5. Package/trademark collision check for "CaseGraph" and the media type.
6. Whether MedBiquitous VP is still maintained and whether any mental-health extension exists.
7. Read Haynes, O'Brien & Godoy (2020) in full.
8. openEHR archetypes for mental status and questionnaires (section 7, still [R]).

## Design consequences already applied to CGF

- Keep a thin clinical core and align by `codes[]` instead of inventing classifications.
- Make *epistemic status*, *disclosure* and *confidentiality* first-class — the gap above.
- Make case descriptions measurable: standardised assessments, completeness levels, agreement metrics.
- Cover the eight PATIENT-Ψ components in the `cbt` profile and add CPT, Jungian and systemic profiles.
- Provide informative mappings to FHIR and PROV-O rather than adopting any of them as the core.

*Note (draft 3):* the simulation-oriented features of earlier drafts (disclosure thresholds for simulated clients, discovery levels) were removed; CGF is a description and exchange standard. The simulation research above remains relevant as prior art for structured case models.
