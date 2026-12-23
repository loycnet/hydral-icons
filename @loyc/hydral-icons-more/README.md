# @loyc/hydral-icons-more: more Material icons as path data

[Homepage, with live demos](https://hydral.loyc.net) · [Manual](https://hydral.loyc.net/introduction)

The 3,233 icons of Google's [Material Icons](https://github.com/google/material-design-icons)
(two-tone) and the [Material Symbols](https://fonts.google.com/icons) that Material Icons lacks
(outlined) beyond the 1,000 most popular in
[@loyc/hydral-icons](https://www.npmjs.com/package/@loyc/hydral-icons). Each icon is shipped as its
own ES module of plain SVG path data, so apps bundle only the icons they
import.

## Install

```sh
npm install @loyc/hydral-icons-more
```

## Minimal example

```tsx
import Icon3dRotation from '@loyc/hydral-icons-more/Icon3dRotation';
import { m } from '@loyc/hydral/react';

<m.Icon icon={Icon3dRotation} aria-label="Rotate"/>
```

Module naming and `IconData` layout match `@loyc/hydral-icons` (see its README), so an icon moving
between the two packages keeps the same module name. See
[names.txt](https://github.com/loycnet/hydral-icons/blob/master/@loyc/hydral-icons-more/names.txt) for the
full list, [AGENTS.md](https://github.com/loycnet/hydral-icons/blob/master/AGENTS.md) to
regenerate both packages, and [Hydral's manual](https://hydral.loyc.net/introduction) for
the full documentation.

## License

The package's code is under the MIT License. The icon data comes from Google's Material Icons and
Material Symbols under the [Apache License 2.0](https://www.apache.org/licenses/LICENSE-2.0);
`scripts/generate.mjs` of `@loyc/hydral-icons` derived each icon module from Google's SVG files by
extracting and joining their path data. The [LICENSE](LICENSE) file holds both licenses' text.
