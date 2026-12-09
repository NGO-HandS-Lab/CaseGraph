# 06. Methodology profiles

A **profile** adds the constructs of one therapeutic method without changing the core. Profiles let a CBT therapist, a Jungian analyst and a family therapist describe the same kind of data — people, events, cognitions, relationships — and add what their method needs on top. A document declares the profiles it uses in `profiles[]` and places data under `extensions.<profile>` on the document, on sessions, nodes and edges. Each profile has a JSON Schema in `schema/profiles/<id>.schema.json` with `$defs` keys `document`, `session`, `node_<type>`, `edge_<type>`. A place with no `$defs` entry accepts **no** members from that profile (CGF-E109).

Profiles are *descriptive vocabularies*, not treatment recommendations. A document in profile X does not claim X is the right method for the case.

## cbt — Cognitive Behavioural Therapy

Covers the Beck Cognitive Conceptualization Diagram. Mapping of its components:

| Component | CGF |
|---|---|
| Relevant history | `event`, `person`, `relationship` |
| Core beliefs | `belief` kind `core_belief` |
| Intermediate beliefs (rules, attitudes, assumptions) | `belief` kind `intermediate_belief` |
| Compensatory / coping strategies | `behavior` |
| Situation | `event` with `extensions.cbt.is_situation` |
| Automatic thoughts | `belief` kind `automatic_thought` |
| Emotion | `emotion` |
| Behaviour | `behavior` |

Profile members: document `conceptualization_model`; belief `distortions[]` (registry `cognitive_distortions`), `conviction_before`, `conviction_after`, `alternative_thought`; event `is_situation`; behavior `cbt_role`; formulation `section`; intervention `technique_code`; homework `type`.

## cpt — Cognitive Processing Therapy

Stuck points (assimilated, over-accommodated, accommodated) attached to beliefs about safety, trust, power/control, esteem and intimacy, with the index event. Used for trauma-focused cases. Members: document `protocol_version`, `current_module`; belief `stuck_point`, `stuck_point_type`, `theme`, `self_or_other`; event `index_event`; emotion `nature` (natural vs manufactured); homework `worksheet`; session `module`. Symptom measures such as the PCL-5 are recorded as assessments (05 §3).

## jungian — Analytical psychology

Members: person `inner_figure`, `archetype`; event `material`, `symbols`; emotion `complex_ref`; formulation `archetype`, `polarity`, `transference_direction`; document `individuation_note`. Covers archetypes, complexes, shadow and inner figures, and dream or active-imagination material. Because these are interpretive, a conforming document SHOULD give them `epistemic.status = hypothesized`.

## systemic — Family systems

Genogram semantics on top of `relationship` and `group`: person `generation`, `birth_order`, `household_member`, `identified_patient`; group `household_size`; relationship `triangulated_with` (`abuse_type` is a core member of `relationship`, 03); formulation `pattern`; document `generations_covered`. Relationship qualities such as cutoff and fused are core (03).

## opd2 — Operationalized Psychodynamic Diagnosis (OPD-2)

Covers the five OPD-2 axes: I experience of illness and prerequisites for treatment, II interpersonal relations, III conflicts, IV level of structural integration, V mental and psychosomatic disorders (OPD Task Force 2008; axis, conflict and structure names as in Vierl et al. 2023). Axis V is the core `diagnosis` node with ICD or DSM codes. Members:

- document `axes_assessed[]`, `manual_version`;
- person `structure` — `overall` and eight `dimensions` (`self_perception`, `object_perception`, `self_regulation`, `regulation_of_object_relationships`, `internal_communication`, `communication_with_external_world`, `attachment_to_internal_objects`, `attachment_to_external_objects`), each on the OPD-2 seven-point level scale 1 (good), 1.5, 2 (moderate), 2.5, 3 (low), 3.5, 4 (disintegrated); `basis`; `illness_experience.note` (Axis I);
- formulation `axis`; `conflicts[]` with `conflict` (`individuation_vs_dependency`, `submission_vs_control`, `need_for_care_vs_autarky`, `self_worth`, `guilt`, `oedipal`, `identity`), `mode` and `significance`; `limited_conflict_perception`; `relationship_pattern` (Axis II, from the client's and from others' perspective); `focus` (selected treatment focus);
- process `opd_axis_ii` (process observation used as Axis II material).

The axis, conflict and structure vocabularies follow published descriptions of OPD-2. The value sets of `mode`, `significance` and the four-part split of `relationship_pattern` were proposed by the editors and MUST be checked against the OPD-2 manual by OPD practitioners before the profile is final. Psychodynamic formulations are interpretive and SHOULD be `hypothesized`.

## child — Child and adolescent cases

Adds what child and adolescent work needs on top of the core. Guardians, foster and adoptive parents are `person` nodes linked by `relationship` kinds `legal_guardian_of`, `foster_parent_of`, `adoptive_parent_of` (and inverses; registry). Members:

- document `consent` (`guardian_consent`, `child_assent`, `legal_basis_note`), `informants[]` (person nodes; CGF-E122);
- person `developmental_stage`, `school` (`setting`, `grade`, `special_educational_needs`, `attendance`, `note`), `developmental_history` (`pregnancy_birth`, `milestones`, `milestones_note`, `early_temperament`), `custody` (`arrangement`, `note`);
- relationship `legal_responsibility`;
- session `present_guardians[]` (person nodes; CGF-E122), `setting`.

Developmental events use the core event kind `developmental`; reports by parents and teachers use `epistemic.source = third_party_report`, and assessments completed by a parent name them as `informant` (05 §3). Adolescent instruments in the registry: PHQ-A; adolescent thresholds for GAD-7 as `population_notes`. Being a minor is personal data in itself: writers SHOULD set `meta.security.categories` and confidentiality accordingly (04 §3, 11).

## pbt — Process-based therapy and idiographic networks

Describes a case as a network of processes (Hayes, Hofmann & Ciarrochi 2020), including networks built from session transcripts (Ong et al. 2025). Members:

- document `network_basis` (`clinician_judgement`, `client_perceived`, `collaborative`, `statistical_estimate`, `llm_assisted`), `time_scale` (ISO 8601 duration of one measurement occasion);
- symptom, belief, emotion, behavior, resource, barrier, functioning, context and process nodes: `eemm` — `dimension` (`affect`, `cognition`, `attention`, `self`, `motivation`, `overt_behavior`), `level` (`biophysiological`, `psychological`, `sociocultural`), `function` (`variation`, `selection`, `retention`, `context`), `adaptive`; `process_name`;
- `influences` edges: `weight` (signed, −1..1, positive increases the target), `lag` (ISO 8601 duration; `P0D` contemporaneous), `estimation`, `ci_low`, `ci_high`, `method_note`.

`weight` and `lag` give the operational definition that the core `influences.strength` deliberately lacks (03). Weights from different `estimation` methods are not comparable, and weights are not comparable between documents unless the same statistical model was used.

## Adding a method

A method not covered (ACT, DBT, schema therapy, EMDR, …) is introduced either as a registered profile (via the process in 14) or as a private profile with a reverse-DNS id (07). `case.treatment_context.methods`, `sessions[].method` and `intervention.method` accept any method slug. `formulation.framework` is a closed list in this draft (`cbt`, `cpt`, `jungian`, `systemic`, `psychodynamic`, `integrative`, `other`): a formulation in another method uses `other` or `integrative` and names the method in `construct` (whether to open this list is OPEN-QUESTIONS 20).

## Profile-level conformance

A document that declares a profile MUST validate against that profile's schema (CGF-E109). A reader that does not implement a declared profile MUST ignore its extension data and MUST NOT reject the document.

## References

OPD Task Force (ed.). Operationalized Psychodynamic Diagnosis OPD-2: Manual of Diagnosis and Treatment Planning. Cambridge, MA: Hogrefe & Huber, 2008. ISBN 978-0-88937-353-2. Vierl L, von Bremen C, Hagmayer Y, Benecke C, Sell C. How are psychodynamic conflicts associated with personality functioning? A network analysis. Frontiers in Psychology 2023;14:1152150. Hayes SC, Hofmann SG, Ciarrochi J. A process-based approach to psychological diagnosis and treatment: the conceptual and treatment utility of an extended evolutionary meta model. Clinical Psychology Review 2020;82:101908. Ong CW, Arnaout H, Sheehan K, Fox E, Owtscharow E, Gurevych I. Testing the utility of using large language models to create personalized networks from therapy session transcripts: a proof of concept study. arXiv:2512.05836, 2025. Safran JD, Muran JC, Eubanks-Carter C. Repairing alliance ruptures. Psychotherapy 2011;48(1):80-87.
