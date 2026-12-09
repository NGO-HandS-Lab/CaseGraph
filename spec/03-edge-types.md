# 03. Edge types

CGF has 13 edge types. An edge has `id`, `type`, `source`, `target`, optional `label`, and the common members of 01 §5. Edges are **directed**; edge types marked *symmetric* are read as undirected. The machine-readable domain/range rules are in `schema/constraints.json` and are normative (CGF-E102). A self-loop is an error (CGF-E113).

| Type | Source → Target | Members | Meaning |
|---|---|---|---|
| `relationship` | person\|group → person\|group | **kind** (open, registry), `quality` (open, registry), `abuse_type[]`, `domain`, `directionality`, `valence`, `weight`, `status`, `hot_spot`, `history[]` | Social tie. |
| `member_of` | person\|group → group | `role` | Membership. |
| `involved_in` | person\|group → event\|context | `role` (`participant|affected|perpetrator|witness|supporter|deceased|other`) | Participation in an event. |
| `has` | person → symptom\|belief\|emotion\|behavior\|resource\|barrier\|risk\|diagnosis\|functioning\|health_condition\|context\|process | — | A person possesses the thing. |
| `owns` | person → request\|goal\|homework | — | Primary ownership. |
| `addresses` | goal→request, intervention→goal, homework→goal | — | Means-ends chain. |
| `targets` | goal\|intervention\|homework → symptom\|belief\|emotion\|behavior\|risk\|barrier\|resource\|event\|formulation\|functioning\|health_condition\|context\|process | — | What a plan acts on. |
| `influences` | many node types (including `process`) → symptom\|belief\|emotion\|behavior\|risk\|goal\|barrier\|resource\|event\|functioning\|health_condition\|process | **mechanism**, `strength`, `formulation_role` | Causal or functional influence. |
| `evidence` | any → any node | **stance** (`supports|contradicts`), `strength` | Support for, or against, the epistemic status of the target. |
| `part_of` | same type, or any → diagnosis\|formulation | — | Composition; acyclic. |
| `precedes` | event\|process → event\|process | `interval` | Temporal order; acyclic. |
| `concerns` | formulation → any | `role` | What a formulation explains. |
| `associated_with` | any ↔ any | — | Weak association, *symmetric*; use only when no better type fits. |

`influences.mechanism` ∈ `predisposes|triggers|causes|maintains|reinforces|exacerbates|alleviates|protects_against|facilitates|obstructs|moderates`.

`influences.strength` is an ordinal judgement by the author of the edge, written as 0.25 (weak), 0.5 (moderate), 0.75 (strong) or 1 (dominant). It is not an effect size, implies no time scale, and is not comparable between documents. Weighted idiographic networks with estimated weights and lags are described with the `pbt` profile (06). A `resource` that predisposes, triggers, causes, maintains, reinforces or exacerbates a problem is linted (CGF-L023): such an element is better modelled as a `barrier` or a `behavior`.

## relationship

- `kind` identifies the role pair using `registry.json` `relationship_kinds`. For asymmetric kinds (e.g. `parent_of`) `source` is the one named first: `source parent_of target`. Each such kind has an `inverse`; storing both `parent_of` and its inverse between the same pair is redundant (CGF-L012).
- `quality` is an open vocabulary following genogram conventions (GenoPro emotional relationships; McGoldrick, Gerson & Petry): `unspecified`, `close`, `very_close`, `harmonious`, `fused`, `fused_hostile`, `distant`, `indifferent`, `never_met`, `conflictual`, `hostile`, `distant_hostile`, `distrust`, `cutoff`, `cutoff_repaired`, `abusive`, `violent`, `neglectful`, `controlling`, `manipulative`, `focused_on`. For `abusive` and `violent`, `abuse_type[]` (`physical`, `emotional`, `sexual`, `financial`, `neglect`) SHOULD be given. Directed qualities (abuse, control, focus) use `directionality`.
- `domain` is the area of the tie: `emotional|functional|financial|sexual|social`.
- `directionality`: `source_to_target|target_to_source|bidirectional`; default bidirectional. It describes the **flow of the quality** (who is hostile, who idealises whom), not the roles. Whether an edge can be read in reverse is decided by `kind` alone: symmetric kinds (`sibling`, `partner`…) are undirected; asymmetric kinds (`parent_of`) never are, whatever the directionality.
- `valence` ∈ [-1,1] (negative to positive); `weight` ∈ [0,1] closeness/importance; `status`: `current|past|estranged`; `hot_spot` marks a charged relationship; `history[]` entries `{when?, state, valence?}` model change over time (`state` is a short description of the tie in that period).

## Cardinality and structure rules

1. Each `request` and `goal` SHOULD be the target of exactly one `owns` edge (CGF-L002).
2. Each `goal` SHOULD be the source of at least one `addresses` edge (CGF-L001).
3. The client SHOULD own at least one request (CGF-L015).
4. Elements without any incident edge are reported as orphans (CGF-L005).
5. Two edges with identical `type`, `source`, `target` (and `kind` for relationships, `mechanism` for influences) are duplicates (CGF-L006).
6. `part_of` and `precedes` MUST be acyclic (CGF-E106).

## Choosing an edge

Prefer the most specific type. `influences` with a mechanism for clinical dynamics; `evidence` for justification; `concerns` to attach a formulation to what it explains; `associated_with` only as a last resort.
