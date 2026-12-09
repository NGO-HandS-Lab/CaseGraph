# Contributing to CaseGraph Format (CGF)

CGF is a draft. Comments from clinicians, researchers and implementers are what it needs most.

## Ways to contribute

- **Clinical review.** Fill in `reviews/clinical-review-questionnaire.md` (Ukrainian and Russian) for the method you practise, or open an issue about a vocabulary, a node type or a profile that does not fit clinical reality. `OPEN-QUESTIONS.md` item 31 lists points on which the editors need a clinician's judgement.
- **Implementation reports.** If you implement a validator, renderer or patch processor from the text of `spec/`, tell us where the text was ambiguous or disagreed with the reference tools. Where they differ, the text and the schemas prevail and the difference is a defect (10 §5).
- **Defects.** Open an issue with the smallest document or patch that shows the problem and the output you got.

## Rules for changes

The change process is in `spec/14-governance-versioning.md` §4. In short: a proposal states the problem, the alternatives and the effect on existing documents; a change comes with schema, spec text, one valid and one invalid example, and a `CHANGELOG.md` entry.

- Run the tests before you send a change: `cd tools && npm ci && npm test`. Every defect that is fixed gets a regression test.
- Every invalid example in `examples/invalid/` must be listed in `EXPECTED.json` with its error code.
- Error and lint codes are never reused (10 §2).
- **Never put real client data in an issue, an example or a test.** All examples are fictional; keep it so.
- Facts about instruments, classifications and published methods need a source; what is not verified is `null` or marked as such, not guessed.

## Licence

Contributions to the specification text are accepted under CC BY 4.0 (`LICENSE-docs`); contributions to schemas, tools, fixtures and examples under Apache-2.0 (`LICENSE`). By opening a pull request you agree to license your contribution on these terms.
