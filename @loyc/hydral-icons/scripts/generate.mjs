// Generates the icon modules (src/icons/*.js) and names.txt of @loyc/hydral-icons, which gets the
// `popularCount` most popular icons, and of @loyc/hydral-icons-more, which gets the rest, from the
// SVG files of Google's Material Icons (two-tone) and Material Symbols (outlined, only names that
// Material Icons lacks), with the terminal text of terminal.json and the popularity of
// popularity.json. Run it with `npm run generate` in the root.
//
// `npm run generate -- --hydral ../../../hydral` also writes, in a checkout of the repository
// loycnet/hydral, the copies of the icons that the widgets of @loyc/hydral draw (`coreIconNames`), and
// what the manual's icon page knows about each icon besides its data (`writeManualIconInfo`). A
// relative path starts at the folder @loyc/hydral-icons.
//
// `npm run generate -- --popularity <icons.json> <symbols.json>` instead
// rewrites popularity.json from Google's metadata of Material Icons
// (https://fonts.google.com/metadata/icons) and Material Symbols
// (https://fonts.google.com/metadata/icons?key=material_symbols&incomplete=1), saved as files.
// `npm run generate -- --tags <icons.json> <symbols.json>` rewrites tags.json from the same files.
import { mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { dirname } from 'node:path';
import { pathToFileURL } from 'node:url';

/** How many of the most popular icons go in @loyc/hydral-icons; @loyc/hydral-icons-more gets the
 *  rest. Google's numbers say that the 1000 most popular get about 90% of the use. */
export const popularCount = 1000;
/** The icons that core's widgets draw, which @loyc/hydral/src/react/contracts/icons.ts copies, so
 *  that @loyc/hydral does not depend on the icon packages */
const coreIconNames = ['arrow_drop_down', 'calendar_today', 'schedule', 'visibility', 'visibility_off'];
/** The color role of the opacity-.3 layer of a two-tone icon (see IconColor in @loyc/hydral/react) */
const faintColor = 'faint';
/** The folder of the @loyc packages, from this package's folder, which npm runs scripts in */
const packagesFolder = '../';
/** Unusual things found in the SVG files, each with the names of the icons that have it */
const notes = {};

if (process.argv[1] && pathToFileURL(process.argv[1]).href === import.meta.url) {
    const [option, ...paths] = process.argv.slice(2);
    if (option === '--popularity')
        writePopularity(...paths);
    else if (option === '--tags')
        writeTags(...paths);
    else
        generate(option === '--hydral' ? paths[0] : undefined);
    for (const [note, names] of Object.entries(notes))
        console.log(`  ${note}: ${names.length} (${names.slice(0, 8).join(', ')}${names.length > 8 ? ', ...' : ''})`);
}

function generate(hydralFolder) {
    const terminal = readJson('terminal.json');
    const popularity = readJson('popularity.json');
    const { iconsFolder, symbolsFolder, iconNames, symbolNames } = listSvgs();
    const icons = addTerminalText(dropIconsWithCollidingModuleNames([
        ...iconNames.map(name => ({ name, source: 'icons', ...readIcon(iconsFolder, name) })),
        ...symbolNames.map(name => ({ name, source: 'symbols', ...readIcon(symbolsFolder, name) })),
    ].map(icon => ({ ...icon, moduleName: getModuleName(icon.name) }))), terminal);
    for (const icon of icons.filter(icon => !(icon.name in popularity)))
        addNote('not in popularity.json (so in @loyc/hydral-icons-more)', icon.name);
    for (const name of Object.keys(terminal).filter(name => !icons.some(icon => icon.name === name)))
        addNote('terminal.json names no such icon', name);

    const [popular, more] = splitByPopularity(icons, popularity, popularCount);
    writePackage('hydral-icons', popular);
    writePackage('hydral-icons-more', more);
    if (hydralFolder) {
        writeCoreIcons(hydralFolder, icons.filter(icon => coreIconNames.includes(icon.name)));
        writeManualIconInfo(hydralFolder, sortByPopularity(icons, popularity), terminal);
    }
    const countFrom = source => icons.filter(icon => icon.source === source).length;
    console.log(`Wrote ${icons.length} modules (${popular.length} in @loyc/hydral-icons, ${more.length} in `
        + `@loyc/hydral-icons-more): ${countFrom('icons')} from Material Icons (two-tone), `
        + `${countFrom('symbols')} from Material Symbols (outlined)`);
}

/** Gets the icons with the terminal text (and emoji, if any) of their entries in `terminal`
 *  (`{ name: [text, stars, emoji?] }`), leaving out the stars. Throws if an icon has no entry. */
export function addTerminalText(icons, terminal) {
    const missing = icons.filter(icon => !terminal[icon.name]?.[0]).map(icon => icon.name);
    if (missing.length)
        throw new Error(`terminal.json lacks the terminal text of ${missing.length} icons: ${missing.join(', ')}`);
    return icons.map(icon => {
        const [terminalText, , terminalEmoji] = terminal[icon.name];
        return { ...icon, terminalText, terminalEmoji };
    });
}

/** Splits icons into the `count` most popular, by `popularity` (`{ name: number }`, 0 for names it
 *  lacks), and the rest, each sorted by name. */
export function splitByPopularity(icons, popularity, count) {
    const byPopularity = sortByPopularity(icons, popularity);
    return [byPopularity.slice(0, count), byPopularity.slice(count)].map(part => part.sort(compareNames));
}

/** Gets the words that the manual's search finds an icon by, besides those of its name: the
 *  distinct words of its tags, in lowercase. */
export function getSearchWords(name, tags) {
    const nameWords = name.split('_');
    const words = tags.flatMap(tag => tag.toLowerCase().split(/[^\p{L}\p{N}]+/u));
    return [...new Set(words)].filter(word => word && !nameWords.includes(word));
}

/** Formats an icon as the text of an ES module whose default export is its IconData. It stays this
 *  minimal, since it is published as it is. */
export function formatModule(icon) {
    return `export default${formatObject(getIconData(icon))}\n`;
}

/** Gets the fields of an icon that its IconData has, in order. */
function getIconData({ terminalText, terminalEmoji, layers, viewBox }) {
    return { terminalText, terminalEmoji, layers, viewBox };
}

/** Writes the icon modules of a package (in the folder `packageName`) and its names.txt. */
function writePackage(packageName, icons) {
    const folder = `${packagesFolder}${packageName}/`;
    rmSync(folder + 'src/icons', { recursive: true, force: true });
    mkdirSync(folder + 'src/icons', { recursive: true });
    for (const icon of icons)
        writeFileSync(`${folder}src/icons/${icon.moduleName}.js`, formatModule(icon));
    writeFileSync(folder + 'names.txt', '# Material icon name, module name, source '
        + '(icons = Material Icons, symbols = Material Symbols)\n'
        + icons.map(icon => `${icon.name} ${icon.moduleName} ${icon.source}\n`).join(''));
}

/** Writes src/react/contracts/icons.ts of @loyc/hydral, which exports each icon as its module name. */
function writeCoreIcons(hydralFolder, icons) {
    const header = '// Generated by the repository loycnet/hydral-icons (its AGENTS.md says how): copies of Material icons\n'
        + "// (Apache License 2.0) that core's widgets draw, so that @loyc/hydral does not depend on the\n"
        + "// icon packages.\nimport type { IconData } from './contracts.js';\n\n";
    writeFileSync(hydralFolder + '/@loyc/hydral/src/react/contracts/icons.ts', header + icons.map(icon =>
        `export const ${icon.moduleName}: IconData = ${formatObject(getIconData(icon))};\n`).join(''));
}

/** Writes iconInfo.json of Hydral's manual, `{ moduleName: [name, stars, search words] }`: what its
 *  icon page knows about each icon that the published packages do not say. The icons keep their
 *  order, the most popular first, in which the page shows them. */
function writeManualIconInfo(hydralFolder, icons, terminal) {
    const tags = readJson('tags.json');
    const info = icons.map(({ name, moduleName }) =>
        [moduleName, [name.replaceAll('_', ' '), terminal[name][1], getSearchWords(name, tags[name] ?? []).join(' ')]]);
    writeFileSync(hydralFolder + '/manual/src/icons/iconInfo.json', formatJsonLines(info));
}

/** Writes tags.json, `{ name: tags }` for each icon name of the SVG packages that has tags, from
 *  Google's metadata files, joining the tags of icons that they list more than once. */
function writeTags(...files) {
    const metadata = Object.groupBy(files.flatMap(file => readMetadata(file)), icon => icon.name);
    const { iconNames, symbolNames } = listSvgs();
    const entries = [...iconNames, ...symbolNames].sort().flatMap(name => {
        const tags = [...new Set((metadata[name] ?? []).flatMap(icon => icon.tags))].sort();
        if (!tags.length)
            addNote('has no tags', name);
        return tags.length ? [[name, tags]] : [];
    });
    writeFileSync('tags.json', formatJsonLines(entries));
    console.log(`Wrote the tags of ${entries.length} icons`);
}

/** Writes popularity.json, `{ name: popularity }` for each icon name of the SVG packages, from
 *  Google's metadata files: the number of Material Symbols where it has the name, else that of
 *  Material Icons, scaled to the Symbols' numbers, which are about 5 times smaller for the same
 *  names. The Symbols' file also lists Material Icons, as entries that Material Symbols does not
 *  support (`unsupported_families`), which are skipped. */
function writePopularity(iconsFile, symbolsFile) {
    const icons = readPopularity(iconsFile, () => true);
    const symbols = readPopularity(symbolsFile,
                                   icon => !icon.unsupported_families.some(f => f.startsWith('Material Symbols')));
    const shared = [...symbols.keys()].filter(name => icons.has(name));
    const sum = map => shared.reduce((total, name) => total + map.get(name), 0);
    const iconsScale = sum(symbols) / sum(icons);
    const { iconNames, symbolNames } = listSvgs();
    const entries = [...iconNames, ...symbolNames].sort().flatMap(name => {
        const popularity = symbols.get(name)
            ?? (icons.has(name) ? Math.round(icons.get(name) * iconsScale) : undefined);
        if (popularity === undefined)
            addNote('in no metadata (so left out)', name);
        return popularity === undefined ? [] : [[name, popularity]];
    });
    writeFileSync('popularity.json', formatJsonLines(entries));
    console.log(`Wrote the popularity of ${entries.length} icons`);

    function readPopularity(file, isIncluded) {
        return new Map(readMetadata(file).filter(isIncluded).map(icon => [icon.name, icon.popularity]));
    }
}

/** Reads the icons in a metadata file of Google's, which starts with )]}' */
function readMetadata(file) {
    return JSON.parse(readFileSync(file, 'utf8').replace(/^\)\]\}'/, '')).icons;
}

/** Formats `[key, value]` pairs as a JSON object with a line for each */
function formatJsonLines(entries) {
    return `{\n${entries.map(([key, value]) => `  ${JSON.stringify(key)}: ${JSON.stringify(value)}`).join(',\n')}\n}\n`;
}

/** Lists the names of the SVG files of Material Icons and those of Material Symbols that Material
 *  Icons lacks (leaving out the filled variants). */
function listSvgs() {
    const iconsFolder = findPackageFolder('@material-design-icons/svg') + '/two-tone/';
    const symbolsFolder = findPackageFolder('@material-symbols/svg-400') + '/outlined/';
    const iconNames = listSvgNames(iconsFolder);
    const symbolNames = listSvgNames(symbolsFolder)
        .filter(name => !name.endsWith('-fill') && !iconNames.includes(name));
    return { iconsFolder, symbolsFolder, iconNames, symbolNames };
}

/** Reads an SVG file's shapes into layers: the shapes whose opacity is under .5 form a faint
 *  layer at the bottom, the others the main layer. */
function readIcon(folder, name) {
    const svg = readFileSync(`${folder}${name}.svg`, 'utf8');
    const faint = [], main = [], elementsById = {}, openElements = [];
    let viewBox;
    for (const [, slash, tag, attributeText, selfClosing] of svg.matchAll(/<(\/?)(\w+)([^>]*?)(\/?)>/g)) {
        if (slash) {
            openElements.pop();
        } else {
            const attributes = Object.fromEntries(attributeText.matchAll(/([\w:-]+)="([^"]*)"/g)
                .map(([, key, value]) => [key, value]));
            if (attributes.id)
                elementsById[attributes.id] = { tag, attributes };
            // A <use> draws the element it refers to
            const used = tag === 'use' && elementsById[(attributes.href ?? attributes['xlink:href']).slice(1)];
            const shape = used ? { tag: used.tag, attributes: { ...used.attributes, ...attributes } }
                : { tag, attributes };
            const { opacity: ownOpacity = 1, 'fill-opacity': fillOpacity = 1 } = shape.attributes;
            const opacity = (openElements.at(-1)?.opacity ?? 1) * ownOpacity * fillOpacity;
            const isDefinition = openElements.some(e => e.tag === 'defs' || e.tag === 'clipPath');
            const d = getPathData(shape);
            if (tag === 'svg') {
                viewBox = attributes.viewBox;
            } else if (d === undefined) {
                if (!['g', 'defs', 'clipPath'].includes(tag))
                    addNote(`skipped unknown element <${tag}>`, name);
            } else if (!isDefinition && shape.attributes.fill !== 'none') {
                if (attributes['clip-path']) {
                    // In the one icon that has it (medication_liquid), the clipped shape lies
                    // inside an unclipped shape of the same layer, so it adds nothing.
                    addNote('skipped a clipped shape', name);
                } else {
                    if (opacity !== 1 && opacity !== .3)
                        addNote(`opacity ${opacity} (${opacity < .5 ? 'faint' : 'main'} layer)`, name);
                    if (shape.attributes['fill-rule'] === 'evenodd')
                        addNote('fill-rule evenodd, filled as nonzero', name);
                    (opacity < .5 ? faint : main).push(d);
                }
            }
            if (!selfClosing)
                openElements.push({ tag, opacity });
        }
    }
    if (main.length === 0)
        throw new Error(`${name}.svg has no main layer`);
    const layers = [{ d: joinPaths(main) }];
    if (faint.length)
        layers.unshift({ d: joinPaths(faint), color: faintColor });
    return { layers, viewBox: viewBox === '0 0 24 24' ? undefined : viewBox };
}

/** Formats an object of strings and arrays of such objects as compact JavaScript */
function formatObject(object) {
    const fields = Object.entries(object).filter(([, value]) => value !== undefined).map(([key, value]) =>
        `${key}:${Array.isArray(value) ? `[${value.map(formatObject).join(',')}]` : JSON.stringify(value)}`);
    return `{${fields.join(',')}}`;
}

/** Converts a snake_case name to PascalCase, with the prefix 'Icon' if it would start with a
 *  digit: check_circle => CheckCircle, 3d_rotation => Icon3dRotation */
function getModuleName(name) {
    if (!/^[a-z0-9]+(_[a-z0-9]+)*$/.test(name))
        throw new Error(`Unexpected icon name: ${name}`);
    const pascalName = name.split('_').map(word => word[0].toUpperCase() + word.slice(1)).join('');
    return /^\d/.test(pascalName) ? 'Icon' + pascalName : pascalName;
}

/** Of icons whose module names are equal, ignoring case (as Windows and macOS do in file names),
 *  keeps the one whose name has the most underscores: add_chart (AddChart), not addchart. */
function dropIconsWithCollidingModuleNames(icons) {
    const iconsByKey = Object.groupBy(icons, icon => icon.moduleName.toLowerCase());
    return Object.values(iconsByKey).map(group => {
        const [kept, ...dropped] = group.sort((a, b) => b.name.split('_').length - a.name.split('_').length);
        for (const icon of dropped)
            addNote('dropped, as its module name collides with another', `${icon.name} (= ${kept.name})`);
        return kept;
    });
}

/** Gets the path data of a <path>, <circle> or <ellipse> element, or undefined for others */
function getPathData({ tag, attributes: a }) {
    if (tag === 'path')
        return a.d;
    if (tag === 'circle' || tag === 'ellipse') {
        const [cx, cy, rx, ry] = [a.cx, a.cy, a.rx ?? a.r, a.ry ?? a.r].map(Number);
        // Two half-ellipse arcs, starting at the left end
        return formatPath(['M', cx - rx, cy, 'a', rx, ry, 0, 1, 0, 2 * rx, 0, rx, ry, 0, 1, 0, -2 * rx, 0, 'z']);
    }
    return undefined;
}

/** Joins path data strings into one. A relative moveto (m) at the start of path data is
 *  absolute, so it becomes an M, followed by an l if line coordinates follow it. */
function joinPaths(paths) {
    const number = String.raw`-?(?:\d*\.)?\d+`;
    const firstMove = new RegExp(String.raw`^m\s*(${number})[\s,]*(${number})[\s,]*(?=([-.\d])?)`);
    return paths.map((d, i) => i === 0 ? d : d.replace(firstMove, (_, x, y, more) => `M${x} ${y}${more ? 'l' : ''}`))
        .join('');
}

/** Formats path commands and numbers compactly, as svgo does: M7 9a2 2 0 1 0 4 0 2 2 0 1 0-4 0z */
function formatPath(items) {
    const formatNumber = n => ' ' + String(+n.toFixed(3)).replace(/^(-?)0\./, '$1.');
    return items.map(item => typeof item === 'number' ? formatNumber(item) : item)
        .join('').replace(/([a-z]) /gi, '$1').replace(/ -/g, '-');
}

/** Gets the icons, the most popular first, and those that are equally popular by name */
function sortByPopularity(icons, popularity) {
    return icons.toSorted((a, b) => (popularity[b.name] ?? 0) - (popularity[a.name] ?? 0) || compareNames(a, b));
}

function compareNames(a, b) {
    return a.name < b.name ? -1 : a.name > b.name ? 1 : 0;
}

function listSvgNames(folder) {
    return readdirSync(folder).filter(file => file.endsWith('.svg')).map(file => file.slice(0, -4)).sort();
}

function findPackageFolder(packageName) {
    return dirname(createRequire(import.meta.url).resolve(`${packageName}/package.json`));
}

function readJson(path) {
    return JSON.parse(readFileSync(path, 'utf8'));
}

function addNote(note, name) {
    (notes[note] ??= []).push(name);
}
