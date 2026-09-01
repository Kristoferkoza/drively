import { readFileSync, readdirSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

/**
 * The 44 px touch floor, pinned as source shape.
 *
 * A rendered assertion cannot carry it: NativeWind resolves the utility class
 * into a style at runtime, so a test that reads back a height would be checking
 * the mock rather than the rule. What regresses is somebody hand-writing a pill
 * that is comfortable to look at and too small to hit, and that is visible in
 * the source and nowhere else.
 *
 * This used to live beside `Chip`. The redesign replaced every chip with tabs
 * or a segmented control, so the component went; the rule it existed to protect
 * did not, and it was never about that one component anyway.
 */
const mobileRoot = join(__dirname, '..', '..', '..');
const PILL = 'rounded-full border';
const FLOOR = 'min-h-[44px]';

const sourceFiles = ['app', 'src'].flatMap((dir) =>
    readdirSync(join(mobileRoot, dir), {
        recursive: true,
        withFileTypes: true,
    })
        .filter(
            (entry) =>
                entry.isFile() &&
                entry.name.endsWith('.tsx') &&
                !entry.name.endsWith('.test.tsx'),
        )
        .map((entry) => join(entry.parentPath, entry.name)),
);

describe('the 44 px touch floor', () => {
    /**
     * `min-h-11` reads as 44 and measures 38.5.
     *
     * NativeWind resolves `rem` against a root size of 14 on native, so the
     * spacing-scale class (2.75rem) lands five and a half points under the
     * floor. Six touch targets used it and every review passed them, because
     * the name says forty-four. An arbitrary value carries the pixels through.
     */
    it('is never spelled with the rem-based spacing scale', () => {
        // Comments are stripped first: the files that explain this trap name the
        // class on purpose, and a guard that fails on its own documentation
        // teaches the next person to delete the documentation.
        const withoutComments = (source: string) =>
            source
                .replace(/\/\*[\s\S]*?\*\//g, '')
                .replace(/^\s*\/\/.*$/gm, '');

        const offenders = sourceFiles
            .filter((file) =>
                /min-[hw]-11\b/.test(
                    withoutComments(readFileSync(file, 'utf8')),
                ),
            )
            .map((file) => relative(mobileRoot, file).split(sep).join('/'));

        expect(offenders).toEqual([]);
    });

    it('is not undercut by a hand-written pill', () => {
        // What this guards is the floor, not the class. A pill written by hand
        // for a reason a primitive cannot serve (the slot grid needs one type
        // size and tabular figures) is fine as long as it carries the floor; a
        // guard that fails on a compliant one only teaches the next person to
        // spell the class differently.
        const offenders = sourceFiles
            .filter((file) => {
                const source = readFileSync(file, 'utf8');
                return source.includes(PILL) && !source.includes(FLOOR);
            })
            .map((file) => relative(mobileRoot, file).split(sep).join('/'));

        expect(offenders).toEqual([]);
    });
});
