# hydral-icons

This repo is an npm workspace holding two packages, whose folders are named after them. They were in the
repository [loycnet/hydral](https://github.com/loycnet/hydral) until 2026-12-22 (commit 763efc1).

- `@loyc/hydral-icons` and `@loyc/hydral-icons-more`: Google's Material icons as path data, one module per
  icon (`@loyc/hydral-icons/CheckCircle`), whose default export is an `IconData` (`terminalText`,
  `terminalEmoji?`, `layers` of `{ d, color? }`, `viewBox?`; a type of `@loyc/hydral/react`, which `m.Icon`
  draws): the 1000 most popular icons in the first, the rest in the second. `src/icons/*.js` are the
  committed ES modules, which are published as they are, and one `icon.d.ts` types them all. So there is
  no build.
- `@loyc/hydral-icons/scripts/generate.mjs` (`npm run generate` in the root) writes both packages' modules
  and `names.txt` from the SVG packages in its devDependencies, with terminal text from `terminal.json`
  (`{ "name": [text, stars, emoji?] }`, required for every icon) and popularity from `popularity.json`.
  Its top comment says how to refresh `popularity.json` from Google's metadata.
- `synonyms.json` has the words, besides those of its name, by which Hydral's manual finds each icon
  (`{ "name": "word word" }`, required for every icon). A model chose them (Claude Sonnet 5.6, 2026-12-26),
  since Google's own tags are too generous: 245 icons had the tag "options", even `search` and `share`. For new
  icons, choose 4 to 8 single words each, best first, starting from the tags in Google's metadata. Include a word
  only if somebody who types just that word would be glad to see the icon among the first 20 or 30 results.
- Hydral's widgets draw a few icons of their own, copied so that `@loyc/hydral` does not depend on these
  packages. `npm run generate -- --hydral <path of a checkout of loycnet/hydral>` writes those too
  (`@loyc/hydral/src/react/contracts/icons.ts` there), and `manual/src/icons/iconInfo.json`, with the stars
  and search words that the manual's icon page shows and searches. Run it after changing `terminal.json`,
  `synonyms.json`, `popularity.json`, or the format of the icons.
- Each package's `icon.d.ts` has its own copy of `IconData`, so that the packages do not depend on
  `@loyc/hydral`. If that type changes, update both copies.

Keep `npm run typecheck` and `npm test` green. `npm run safePublish` publishes both
packages after those.

Follow the skill `the-programming-process`
([SKILL.md](.agents/skills/the-programming-process/SKILL.md)) on every task that writes code. The style
directives in [Hydral's AGENTS.md](https://github.com/loycnet/hydral/blob/master/AGENTS.md) apply here too.
