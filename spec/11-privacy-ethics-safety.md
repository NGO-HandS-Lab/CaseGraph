# 11. Privacy, ethics and safety

A case graph can describe a real person's most sensitive information. CGF therefore makes provenance and handling explicit.

## 1. Data origin

`meta.data_origin`:

| Value | Meaning | Handling |
|---|---|---|
| `fictional` | Invented. | Free sharing. |
| `composite` | Blended from several cases so none is identifiable. | Share with the de-identification note. |
| `deidentified` | Derived from a real case with identifiers removed. | `meta.privacy.deidentification_method` SHOULD be given (lint CGF-L026); assess re-identification risk. |
| `real` | Describes an identifiable person. | Not for public interchange; requires consent and a lawful basis (`consent_reference`). |

In `real`, `deidentified` and `composite` cases every node, edge and fact MUST carry an explicit `epistemic.status` (01 §5, CGF-E126): an unverified statement about a real person, such as an allegation of abuse, must never read as an established fact to a colleague or an AI system.

`meta.privacy.contains_phi` states whether protected health information is present. A writer that cannot determine this MUST set it to `true`. When it is absent, readers MUST assume `true` for `real` and `deidentified` documents and `false` otherwise.

## 2. De-identification

**Guidance (informative).** Remove or generalise names, exact dates (use a year or an age), places, employers, rare events and unique phrases in `verbatim` and transcripts. Replace `identity.name` with a pseudonym. A *graph structure* (an unusual family constellation, a rare sequence of events) can itself identify a person; consider merging or generalising such detail, or making the case `composite`.

Before a case leaves the context in which it was written (publication, teaching, research datasets), the author or sending system SHOULD at least remove `identity.surname`, `identity.aliases`, `demographics.location`, `demographics.birth_year`, session start times and `meta.privacy.consent_reference`, and SHOULD apply the obligation `deidentify_before_secondary_use` where re-use by the recipient is expected.

## 3. Sensitive content

Sensitive content is marked with security labels (04 §3): a `confidentiality` level, `categories` such as `suicide_self_harm` or `violence_abuse`, and `handling` obligations. Risk nodes are treated as at least `restricted` unless labelled otherwise. Systems SHOULD keep sensitive categories out of logs and analytics unless needed.

## 4. Consent and lawful basis

Describing a real person requires a lawful basis under the applicable law (for example health-data provisions of data-protection law) and professional ethics codes. `meta.privacy.consent_reference` records where consent or another basis is documented; the standard does not define consent forms. Any sharing beyond the purpose for which the data were collected requires that basis to cover it; the standard records the basis, it does not decide it.

## 5. Clinical use boundaries

CGF is not a diagnostic or decision tool. `diagnosis` nodes record a clinician's working or confirmed diagnosis; software MUST NOT derive treatment decisions for real people from a graph without human clinical judgement. AI-generated content MUST be marked (09 §4).

## 6. Transcripts and verbatim material

Verbatim client speech is among the most identifying content. Writers SHOULD prefer summaries; where `transcript` excerpts are stored for a real case, `consent_reference` MUST be given (CGF-E128) and the transcript SHOULD be labelled `very_restricted` with `no_redisclosure`.

## 7. Ethical use of epistemic fields

The distinction between `reported`, `hypothesized` and `confirmed` is a safeguard against stigma and error: a hypothesis about a person MUST NOT be presented as fact to anyone who could act on it.

## 8. Cultural and diagnostic validity

Vocabularies (genogram qualities, defence mechanisms, diagnostic codes, standardised instruments and their norms) carry cultural assumptions. Authors SHOULD record cultural context in `description` or tags, SHOULD state the language and version of instruments, and SHOULD NOT treat the absence of a vocabulary value as absence of the phenomenon.
