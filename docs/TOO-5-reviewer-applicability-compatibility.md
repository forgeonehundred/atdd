# TOO-5 reviewer applicability compatibility

## Contract boundary

`selectors/default.yaml` remains `pi-atdd/selectors/v1` and preserves its historical selectors, including the word-triggered `review-reconciliation` selector. This is required for behavior compatibility: Pi ATDD v0.6.7 ignores v2 files, so removing the selector from v1 would silently remove guidance when a v1 consumer updates the package. The legacy selector still overmatches worker/task contexts and must not be represented as role-aware or governed.

`selectors/reviewer-v2.yaml` is the package-owned role-aware contract. It declares `replaces` entries as exact `{schema, id}` pairs. A compatible consumer must:

1. explicitly recognize selector schema v2 and reject unsupported schemas/fields before delivering guidance;
2. validate each replacement target exists exactly once in the declared earlier-schema registry, otherwise fail closed;
3. remove only those exact v1 selector instances before unioning v2 selectors with the remaining defaults;
4. derive `actor_role` only from a trusted, verified reviewer-role fact and select `reviewer-policy` only for `operation=review` and `actor_role=reviewer`;
5. union reviewer-role rules with independently matched changed-file rules, without injecting unrelated `shared.*` rules;
6. retain each matched strict rule applicable to other verified roles; missing or untrusted role facts leave reviewer applicability unknown and cannot produce a governed approval.

Until all six behaviors are implemented and tested in a consumer, v2 is not active. A v1 consumer continues its historical word-based behavior; its review is **not governed by the new reviewer-role policy** and must not be reported as such. The package-owned replacement metadata lets a v2 consumer supersede the legacy selector without hard-coding its ID in consumer logic.

## Verified legacy boundary

Pi ATDD v0.6.7 at `f28c9667` pins `github:forgeonehundred/atdd#conventions-v0.1.2`. Its selector type has no actor-role field; its matcher uses operation, task terms, paths, and `always`; and `validateSelectors` rejects a selector without `always`, `paths`, or `terms`. The attempted role-only v1 selector therefore fails validation before review guidance can be resolved. Passing the actor role into a context observation does not make the selector matcher consume it.

The v0.6.5 Pi ATDD checkout and several local Pi ATDD worktrees inspected also pin conventions-v0.1.2. This is a local evidence sample, not an exhaustive inventory of consumers. A local workstation dependency is pinned to a separate commit; its package role/applicability was not established here. No remote consumer inventory was available.

## Coordinated migration required

A future release must not advertise a minimum consumer version until a role-aware consumer release implements the generic replacement contract and its real-package fixture tests pass. The consumer and its package pin must ship together (or in a separately verified, explicitly ordered migration). Test at least: v0.6.7 loads unchanged v1 selectors and demonstrates the legacy worker word match; the supported role-aware consumer applies the declared replacement and loads v2; reviewer role gets reviewer rules; changed-file rules are added without unrelated shared rules; non-review and non-review-role controls do not activate reviewer rules; unknown role facts do not permit governed approval; missing or ambiguous replacement targets fail closed.

This package-only candidate does not update consumer pins or shared installations. The v2 contract is intentionally inactive pending consumer evidence.
