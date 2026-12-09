# 02. Node types

CGF has 20 node types. All nodes have `id`, `type`, `label` plus the common members of 01 §5. Tables list type-specific members; **bold** members are REQUIRED. Enumerations marked *(open)* accept values outside the registry with a Level 3 notice (CGF-L010).

## person
**identity** `{name (required), surname, aliases[], pronouns}`; `demographics` `{age, birth_year, gender (male|female|nonbinary|other|unspecified), ethnicity, occupation, education, marital_status (single|partnered|married|separated|divorced|widowed|unspecified), location}`; `is_client` (bool); `relation_to_client`; `status` (`living|deceased|unknown`); `clinical_markers[]` *(open, registry)*; `clinical_presentation` (below).
`clinical_presentation` describes how the person presents in contact with the clinician — a clinical descriptor, usable for clients and, where observed, for other persons: `appearance_behavior`, `communication_style`, `interpersonal_style`, `attachment` (below), `defense_mechanisms[]` *(open, registry: the DSM-IV Defensive Functioning Scale names, each with its defence level; `avoidance` and `minimization` are not defences — use a `behavior` node or `denial`)*, `engagement` (`engaged|ambivalent|reluctant|mandated|unknown`), `insight` (`good|partial|limited|absent|unknown`), `notes`.
`attachment` `{framework, category, unresolved?, anxiety?, avoidance?, basis?, instrument?}`: `framework` is `bartholomew_horowitz` (categories `secure`, `preoccupied`, `dismissing`, `fearful`), `aai` (`secure_autonomous`, `dismissing`, `preoccupied`, `cannot_classify`; `unresolved` is the AAI overlay) or `clinical_informal` (`secure`, `anxious`, `avoidant`, `disorganized`); `anxiety` and `avoidance` are optional dimensional values in [0,1]; `basis` is `clinician_judgement`, `instrument` or `interview`. Naming the framework keeps categories from different models from being confused.

A person who is not the client but appears only as a name (an unseen relative) SHOULD still be a node if relationships refer to them.

## group
**kind**: `family|household|work|friends|study|community|faith|online|healthcare|legal|peer|other`. Persons join via `member_of`.

## event
**kind**: `trauma|trigger|loss|conflict|transition|milestone|illness|developmental|treatment_history|other` (`treatment_history` records earlier psychological or psychiatric care); `impact` (`low|moderate|high|severe`); `trauma_type` (`interpersonal_violence|sexual_violence|childhood_adversity|combat|war_exposure|accident|disaster|medical|bereavement|other`). Ordered with `precedes`. In `cbt` a *situation* is an event with `extensions.cbt.is_situation`.

## symptom
**domain**: `affective|cognitive|somatic|behavioral|interpersonal|perceptual|sleep|appetite|other`; `severity` (`mild|moderate|severe`); `frequency` (`rare|occasional|frequent|constant`); `course` (`improving|stable|worsening|fluctuating`).

## belief
**kind** (`automatic_thought|intermediate_belief|core_belief|other`), **statement**; `conviction` 0..100; `domain` (`self|others|world|future`). Cognitive distortions and schema labels live in the `cbt` profile.

## emotion
**emotion** *(open, registry)*; `intensity` 0..100; `valence` (`negative|positive|mixed|neutral`).

## behavior
**kind**: `coping|avoidance|safety_behavior|compulsion|withdrawal|substance_use|self_harm|self_care|help_seeking|aggression|other`; `function` (`escape|avoidance|regulation|attention|connection|control|other`); `adaptiveness` (`adaptive|maladaptive|mixed|unknown`); `frequency`.

## resource
**kind**: `personal_strength|skill|social_support|material|value|interest|community|spiritual|treatment_motivation|other`. Strengths are first-class: a case without resources triggers no error but a reader SHOULD NOT infer absence.

## barrier
**kind**: `ambivalence|avoidance|practical|relational|stigma|cognitive|motivational|therapy_interfering|systemic|other`. Obstacles to change or to treatment.

## risk
**kind** (`suicide|self_harm|harm_to_others|harm_from_others|self_neglect|substance_use|psychosis|acute_crisis|other`), **status** (`active|historical|denied|unknown`); `level` (`none|low|moderate|high|imminent`); `ideation` (`none|passive|active|unknown`); `intent` (`none|ambivalent|present|unknown`); `plan` (`none|vague|specific|unknown`); `access_to_means` (`no|yes|unknown`); `prior_attempts` (count); `risk_formulation` (narrative); `safety_plan` `{warning_signs[], coping_strategies[], social_supports[], professional_contacts[], means_safety[], agreed_on}`; `assessed_on`.

A risk node documents a **risk formulation**, not a prediction. Current guidance (for example NICE NG225 on self-harm) advises against using risk scales or global low/medium/high stratification to predict outcomes or to allocate care, and asks for a formulation of historic, current changeable, future and protective factors. Accordingly:

1. `level` is OPTIONAL and records only the clinician's estimate of current concern; readers and software MUST NOT treat it as a prediction.
2. An `active` risk SHOULD carry `risk_formulation` (lint CGF-L020; completeness B7).
3. Risk and protective factors are linked as `influences` edges with mechanism `exacerbates` or `protects_against`; an active risk of moderate or higher concern SHOULD have at least one protective link (CGF-L003).
4. Risk nodes are at least `restricted` unless labelled otherwise (04 §3).

## diagnosis
**status** (`provisional|working|confirmed|ruled_out`); `system` (`icd-11|icd-10|dsm-5-tr|pdm-2|other`); codes in `codes[]`. A diagnosis is a clinical construct and is normally `hypothesized` (provisional, working) or `confirmed`.

## request
**verbatim** (the client's words); `interpretation` (the clinician's reading of the request); `urgency` (`critical|chronic|normal`). Owned by exactly one person (`owns`).

## goal
**definition**, **status** (`proposed|agreed|in_progress|achieved|abandoned`); `progress` 0..100; `strategy`; `target_date`; `measures[]` `{name, instrument?, registry_id?, baseline?, target?, current?, unit?}`; `instrument` is a code (`{system, code}`) and `registry_id` an instrument registry id, matched against the assessments of the client (05 §4). A goal SHOULD address a request (CGF-L001).

## intervention
**technique**, **status** (`planned|performed|withheld`); `method` (profile slug); `performed_in` (session id); `outcome` (`helpful|neutral|unhelpful|unknown`); `rationale`. Excluded from structural comparison by default (12 §5).

## homework
**task**, **status** (`assigned|in_progress|completed|partially_completed|not_done|abandoned`); `assigned_in` (session id); `due`.

## formulation
**framework** (`cbt|cpt|jungian|systemic|psychodynamic|integrative|other`), **construct** (name of the construct within the framework), **statement**. A formulation node is the clinician-level explanation that `concerns` the elements it explains. It is always hypothesised unless confirmed.

## functioning
**domain** (`work|study|family|social|intimate_relationships|self_care|daily_living|leisure|other`); `impairment` (`none|mild|moderate|severe|unknown`); `course`. Describes how problems affect everyday life in a domain. Severity of functioning is distinct from severity of symptoms and is required for a Standard description (12 §2).

## health_condition
**kind** (`medical_condition|medication|disability|pregnancy_postpartum|neurodevelopmental|sleep_disorder|other`); `status` (`current|past|suspected|ruled_out|unknown`); `dosage`. Biological and medical factors of the biopsychosocial picture, including medication. Medical diagnoses use `codes[]`.

## context
**kind** (`cultural_identity|explanatory_model|religious_spiritual|socioeconomic|housing|employment|education|legal|migration_displacement|armed_conflict|digital|other`); `valence` (`stressor|support|neutral|mixed`). Social, cultural and situational context, including the client's own explanatory model of their difficulties (as in the DSM-5 Cultural Formulation). Attached to persons with `has`, to events with `involved_in`, and linked causally with `influences`.

## process
**kind** (`alliance|rupture|repair|transference|countertransference|resistance|enactment|other`); `components[]` (`goal|task|bond`, for the alliance); `level` (`strong|adequate|weak|strained`); `rupture_type` (`withdrawal|confrontation|mixed`); `resolution` (`resolved|partially_resolved|unresolved|unknown`); `valence` (`positive|negative|mixed|neutral`); `toward` (a person node, when the pattern is directed at someone other than the clinician; CGF-E122); `observed_in[]` (sessions; CGF-E110).

Describes the **therapeutic process** between the client(s) and the clinician, which every method treats as part of the case: the working alliance (goal, task and bond; Bordin), alliance ruptures — episodes of tension or breakdown in the collaborative relationship, of the withdrawal or confrontation type — and their repair (Safran, Muran & Eubanks-Carter 2011), transference and countertransference, resistance and enactments. The clinician is not a node (04 §2); a `process` node is attached to the client with `has`, ordered with `precedes` (a rupture precedes its repair), linked causally with `influences`, and targeted by interventions with `targets`. Alliance measures such as the WAI-SR or SRS are `assessments[]` whose `targets` name the `process` node. Countertransference describes the clinician's reactions as material of the case; writers SHOULD label it `restricted` or higher. Process descriptions are interpretive: unless observed and agreed, they SHOULD be `hypothesized`.

## Formulation roles

Any node, and any `influences` edge, MAY carry `formulation_role` ∈ `presenting`, `predisposing`, `precipitating`, `perpetuating`, `protective`. This gives a method-neutral **5 Ps** view of the case without new edge types. The `influences` mechanism `predisposes` expresses a distal vulnerability (for example an early loss predisposing to a core belief), complementing `triggers` (precipitating) and `maintains`/`reinforces` (perpetuating).

## Type-level rules

- Types are closed; new kinds of node require a CGF revision (14), not an extension.
- `codes[]` entries use the system URI or short name (`icd-11`, `dsm-5-tr`, `snomed-ct`, `hpo`, `loinc`); `code` is the system's own code verbatim.
