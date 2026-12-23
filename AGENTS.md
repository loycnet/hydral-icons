# hydra-icons

This repo is an npm workspace holding two packages, whose folders are named after them. They were in the
repository [loycnet/hydra](https://github.com/loycnet/hydra) until 2026-12-22 (commit 763efc1).

- `@loyc/hydra-icons` and `@loyc/hydra-icons-more`: Google's Material icons as path data, one module per
  icon (`@loyc/hydra-icons/CheckCircle`), whose default export is an `IconData` (`terminalText`,
  `terminalEmoji?`, `layers` of `{ d, color? }`, `viewBox?`; a type of `@loyc/hydra/react`, which `m.Icon`
  draws): the 1000 most popular icons in the first, the rest in the second. `src/icons/*.js` are the
  committed ES modules, which are published as they are, and one `icon.d.ts` types them all. So there is
  no build.
- `@loyc/hydra-icons/scripts/generate.mjs` (`npm run generate` in the root) writes both packages' modules
  and `names.txt` from the SVG packages in its devDependencies, with terminal text from `terminal.json`
  (`{ "name": [text, stars, emoji?] }`, required for every icon) and popularity from `popularity.json`.
  Its top comment says how to refresh `popularity.json` from Google's metadata.
- Hydra's widgets draw a few icons of their own, copied so that `@loyc/hydra` does not depend on these
  packages. `npm run generate -- --hydra <path of a checkout of loycnet/hydra>` writes those too
  (`@loyc/hydra/src/react/icons.ts` there). Run it after changing `terminal.json` for one of them
  (`coreIconNames`), or the format of the icons.
- If `IconData` changes, publish `@loyc/hydra` first, then update it here.

Keep `npm run typecheck` and `npm test` green. `npm run safePublish` publishes both
packages after those.

Follow the skill `the-programming-process`
([SKILL.md](.agents/skills/the-programming-process/SKILL.md)) on every task that writes code. The style
directives in [Hydra's AGENTS.md](https://github.com/loycnet/hydra/blob/master/AGENTS.md) apply here too.
