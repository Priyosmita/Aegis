# ADR-005: Deterministic Three-Valued Policy DSL (Typed JSON AST)

- **Status:** Accepted
- **Date:** 2026-12-18
- **Owners:** Dev 1

## Context

Organizations need expressive governance rules ("Production releases cannot be approved while any blocking Security issue is not Done, require independent Security Lead approval, and must reference a current Confluence Release Policy").

Two traps exist in policy engines:
1. Allowing arbitrary scripted expressions (`eval`, `new Function`, or user-supplied JS) creates code-injection and DoS vulnerabilities inside Forge's 25s/512MB runtime.
2. Using naive two-valued boolean logic (`true`/`false`) silently treats missing, stale, or permission-restricted evidence as either "no blockers found (`true`)" (catastrophic false-allow) or indistinguishable from a real violation.

## Decision

1. Define policies as a **typed, versioned, Zod-validated JSON AST** (with a human-readable structured builder in Policy Studio and optional YAML/JSON editor). No arbitrary code execution is ever permitted.
2. Evaluate all predicates under **Kleene Strong Three-Valued Logic** (`TRUE`, `FALSE`, `UNKNOWN`):
   - `AND`: `FALSE` dominates; `TRUE ∧ TRUE = TRUE`; `TRUE ∧ UNKNOWN = UNKNOWN`.
   - `OR`: `TRUE` dominates; `FALSE ∨ FALSE = FALSE`; `FALSE ∨ UNKNOWN = UNKNOWN`.
   - `NOT`: `¬TRUE = FALSE`, `¬FALSE = TRUE`, `¬UNKNOWN = UNKNOWN`.
   - Quantifiers (`ALL_LINKED`, `ANY_LINKED`, `NONE_LINKED`): if any required linked node is `RESTRICTED`, `STALE`, or `MISSING`, quantifier yields `UNKNOWN` unless already falsified by a visible violation (`FALSE` dominates `UNKNOWN` in `ALL`/`NONE`).
3. Every policy declares:
   - `enforcement`: `MANDATORY` | `ADVISORY`
   - `onFailure`: `BLOCK` | `REVIEW` (for `MANDATORY` rules)
   - `onUnknown`: `BLOCK` | `REVIEW` (default `BLOCK` for critical security/release rules — **never** `ALLOW`!)
   - `scope`: project keys, issue types, action types, target status categories/names, labels.
4. Policy lifecycle is strictly state-machined: `DRAFT` → `IN_REVIEW` → `PUBLISHED` → `SUPERSEDED` | `ARCHIVED`. Rovo-extracted policies from Confluence always enter as `DRAFT` with `origin: 'ROVO_EXTRACTED'` and cannot be enforced until explicitly validated and published by a Governance Admin.

## Alternatives Considered

- **OPA / Rego WASM inside Forge:** Powerful, but adds WASM bundle weight, custom tooling friction for non-engineers in Policy Studio, and loses native Kleene 3-valued provenance tracking. **Rejected for P0/P1.**
- **LLM-evaluated natural language policies:** Non-deterministic, vulnerable to prompt injection, non-auditable. **Strictly rejected** ("The LLM must never be the final authorization authority").

## Consequences

- **Positive:** 100% deterministic, sub-millisecond evaluation, structured failure explanations that feed directly into the Remediation Planner, zero injection surface, seamless mapping to No-Code Policy Studio.
- **Negative:** Complex custom predicates outside the supported operator catalog require extending the typed AST specification.
