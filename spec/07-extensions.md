# 07. Extensions

## 1. Where extensions go

Extension data is carried only in an `extensions` object, which MAY appear on the document, a session, a node, an edge, a fact, and some nested objects. Its members are **namespaces**; each value is an object owned by that namespace.

## 2. Namespaces

| Form | Example | Rule |
|---|---|---|
| Registered profile | `cbt`, `cpt`, `jungian`, `systemic`, `opd2`, `child`, `pbt` | Defined by this standard; MUST be listed in `profiles[]` as `{id, version?}`; validated (CGF-E108, E109). |
| Reverse-DNS | `org.example.attachment` | Any party controlling the domain: method profiles not (yet) registered, and application data of a particular product, service or research project. MUST be listed in `profiles[]`. Not validated by Level 1. |
| Private | `x-lab-scratch` | Local use only; MUST NOT be published as a stable format. |

Anything else is invalid (CGF-E108).

## 3. Reader obligations

- A reader MUST ignore namespaces it does not understand and MUST preserve them when re-serialising the document unchanged.
- A reader MUST NOT alter the interpretation of core members because of an extension.
- An extension MUST NOT redefine core members, add node or edge types, or change required status.

## 4. Vocabularies

Open vocabularies (emotions, relationship kinds, clinical markers, defence mechanisms, cognitive distortions, genogram qualities) are listed in `schema/registry.json`. Values outside the registry are valid and produce an informational notice (CGF-L010) unless prefixed `x:` or with a declared profile id and `:` (for example `cbt:double_standard`). New registry values are added through 14 §4.

## 5. Writing a profile

A profile is a JSON Schema document with `$defs` keys `document`, `session`, `node_<type>`, `edge_<type>`. Each `$defs` entry SHOULD set `additionalProperties: false`. A profile specification SHALL state: purpose, the meaning of each member, any requirement on `epistemic.status`, and examples. Registration requires a worked example that passes validation.
