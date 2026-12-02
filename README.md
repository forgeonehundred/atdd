# ATDD — canonical conventions

ATDD (Agentic Train Driven Development) is Forge's canonical, harness-independent source of engineering conventions. This repository is a data package, not an agent harness, execution engine, or Python toolkit.

## Consumers

- [Pi ATDD](https://github.com/forgeonehundred/pi-atdd) — native Pi extension
- [Claude ATDD](https://github.com/forgeonehundred/claude-atdd) — Claude Code plugin
- [Codex ATDD](https://github.com/forgeonehundred/codex--atdd) — Codex plugin
- Future harnesses use the same versioned convention contract.

```mermaid
flowchart TD
  A[ATDD canonical convention package] --> P[Pi ATDD]
  A --> C[Claude ATDD]
  A --> X[Codex ATDD]
  A --> F[Future adapters]
```

ATDD defines what must be respected. Each adapter observes its harness, resolves applicable conventions, injects guidance and enforces supported gates. No harness-specific executable code belongs here.

## Package contents

| Directory | Purpose |
| --- | --- |
| vendor/ | Canonical upstream YAML conventions, relationships and source locks |
| catalog/ | Additional authored YAML conventions and relationships |
| conventions/ | Rule aliases, provenance and terminology |
| conventions-neutral/ | Neutral JSON representations with existing audit status |
| conventions-sidecar/ | Decision-ready derivations, split mappings and audit evidence |
| profiles/ | Structure profiles and schema |
| selectors/ | Applicability data, including existing selector vocabulary |

The initial baseline is the complete convention data snapshot from [Pi ATDD commit 979da3a](https://github.com/forgeonehundred/pi-atdd/commit/979da3ace32b11e82733efabcc219d64a4f662c6), imported without rewriting the data. Existing IDs, relationships, digests, references, paths, profile data and audit evidence are preserved. Directory names and historical schema identifiers do not imply that Pi owns the rules. Source YAML remains canonical for imported rules; neutral cores and sidecar derivations retain their existing semantics and audit status, not competing independent authorities. Unresolved dependencies remain unresolved. Harness-specific or stack-specific applicability must not be mistaken for universal obligations.

## Distribution

The package is `@forgeonehundred/atdd-conventions`. It is distributed privately through GitHub Packages, contains data only, and requires no Python runtime or coding agent. Consumers should pin a reviewed package revision and load it locally, without network access at runtime. Releases use GitHub Packages only (`https://npm.pkg.github.com`), with restricted visibility. Grant each private consumer repository Read access in the package's Manage Actions access settings. Dependabot uses the same access grant. For local installation configure the `@forgeonehundred` npm scope and authenticate with a read-packages token; never commit credentials. Bump the package version for every new catalog release.

## Governance

Author shared conventions here, not in adapters. Preserve rule IDs, authored relationships, provenance, exceptions and verification obligations. Review all changes and regenerate affected derived artifacts and integrity locks before release. New adapters must prove equivalent rule resolution for equivalent observed facts. Harness-specific observations, event hooks and executable enforcement remain in the adapters.

## Migration

1. Replace the legacy Python toolkit with the convention-only baseline from Pi ATDD, retaining Git history and license notices.
2. Refactor Pi ATDD to import this package and remove its duplicated catalog after parity checks.
3. Implement Claude, Codex and future adapters against the same package contract.

The legacy ATDD snapshot remains recoverable through Git history. Legacy-only conventions are intentionally not merged into the new baseline. No runtime parity is claimed by the data migration.
