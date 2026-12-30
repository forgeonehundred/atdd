# TOO-5 reviewer applicability compatibility

## Contract boundary

`selectors/default.yaml` remains `pi-atdd/selectors/v1`. It must contain only v1 predicates (`always`, `terms`, `paths`) accepted by Pi ATDD v0.6.7. Reviewer guidance is not selected there by words such as “review”, nor by an unsupported field.

The proposed reviewer-role selector is isolated in `selectors/reviewer-v2.yaml` (`pi-atdd/selectors/v2`). It is a package-owned data contract, not a claim that current consumers implement it. A compatible consumer must:

1. explicitly recognize selector schema v2 and reject unsupported schemas/fields before delivering guidance;
2. derive `actor_role` only from a trusted, verified reviewer-role fact;
3. select `reviewer-policy` only for `operation=review` and `actor_role=reviewer`;
4. union reviewer-role rules with independently matched changed-file rules, without injecting unrelated `shared.*` rules;
5. retain each matched strict rule applicable to other verified roles; missing or untrusted role facts leave reviewer applicability unknown and cannot produce a governed approval.

Until all five behaviors are implemented and tested in a consumer, the v2 selector is not active. A v1 consumer may continue loading the v1 package selectors, but its review is **not governed by the new reviewer-role policy** and must not be reported as such. Do not restore the old word-based selector to make v1 appear governed.

## Verified legacy boundary

Pi ATDD v0.6.7 at `f28c9667` pins `github:forgeonehundred/atdd#conventions-v0.1.2`. Its selector type has no actor-role field; its matcher uses operation, task terms, paths, and `always`; and `validateSelectors` rejects a selector without `always`, `paths`, or `terms`. The attempted role-only v1 selector therefore fails validation before review guidance can be resolved. Passing the actor role into a context observation does not make the selector matcher consume it.

The v0.6.5 Pi ATDD checkout and several local Pi ATDD worktrees inspected also pin conventions-v0.1.2. This is a local evidence sample, not an exhaustive inventory of consumers. A local workstation dependency is pinned to a separate commit; its package role/applicability was not established here. No remote consumer inventory was available.

## Coordinated migration required

A future release must not advertise a minimum consumer version until a role-aware consumer release is available and its fixture tests pass. That consumer and its package pin must ship together (or in a separately verified, explicitly ordered migration). Test at least: v0.6.7 rejects the role-only v1 candidate; the supported role-aware consumer accepts v2; reviewer role gets reviewer rules; changed-file rules are added without unrelated shared rules; non-review operation and non-review role controls do not activate reviewer rules; unknown role facts do not permit governed approval.

This package-only candidate does not update consumer pins, installs, or other repositories. The v2 contract is intentionally inactive pending that consumer evidence.
