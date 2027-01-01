# Rule catalog tools

Run from the repository root with Node.js and an existing `yaml` installation. By default the scripts resolve it from `/Users/alecfokapu/Github/worktrees/pi-atdd/installed`; set `ATDD_TOOLS_ROOT` to another directory containing `node_modules/yaml` if needed. They also read the two TOO-6 source rules from commit `b78d5b1f2e2f34bd10025ffa3bac5aadbe16be48` in `~/Github/worktrees/atdd/too-6-retire-flow`; set `ATDD_TOO6_ROOT` to another Git checkout containing that commit if needed. No installation or source-checkout modification is performed.

- `node tools/build-rules.mjs` regenerates the lean rules and pointer.
- `node tools/verify-rules.mjs` checks the generated catalog and package, including the installed Pi loader in a temporary overlay. C9 requires Bun and the Pi checkout's `src` directory.
