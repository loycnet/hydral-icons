// The type of each icon module of this package, such as `@loyc/hydral-icons-more/Icon3dRotation`
// (see "exports" in package.json)
/** An icon as SVG path data. It fits the type `IconData` of `@loyc/hydral/react`, but is declared
 *  here so that this package needs no other. */
interface IconData {
    /** Text, at most 2 terminal cells wide, that stands for the icon in a text terminal. */
    terminalText: string;
    /** An emoji that stands for the icon in a terminal that shows emoji. */
    terminalEmoji?: string;
    /** The paths to fill with the nonzero rule, bottom first. A path has the color of the text, at
     *  reduced opacity if its `color` is `'faint'` (the secondary layer of a two-tone icon). */
    layers: readonly { d: string; color?: 'faint' }[];
    /** The SVG viewBox of the layers' paths: '0 0 24 24' when omitted. */
    viewBox?: string;
}

declare const icon: IconData;
export default icon;
