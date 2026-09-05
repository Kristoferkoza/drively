import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * A hand-assembled control plus label must carry its own touch height.
 *
 * `CheckboxFormField` and `SwitchFormField` put `max-sm:min-h-11` on the label,
 * which is the real target: `htmlFor` already makes the label toggle the box,
 * and the box itself is 16px and cannot grow without overlapping the neighbour
 * 12px below it. A pair written out by hand inherits none of that. Eleven of
 * them were sitting at 20px until this guard existed, and every one of them
 * read fine in review, because the missing thing is a class that is not there.
 *
 * The way out is one of two, and the failure message names both: render the
 * pair through the shared form field, or write the height on the label.
 */
const CONTROL = /<(Checkbox|Switch|Radio)\b/;

// `max-sm:size-11` is the second accepted form: a lone icon standing far from
// other targets grows itself instead of leaning on a label (`StarRatingInput`).
const TOUCH_HEIGHT = /max-sm:(min-h-11|size-11)/;

const EXEMPT: Record<string, string> = {
    'src/app/(dashboard)/teoria/egzamin-probny/components/ExamAnswerOption.tsx':
        'The Radio is absolutely positioned over the whole answer card (inset-0 size-full), so the control is the target and the card sets its size.',
};

const toRelative = (file: string): string => file.split(path.sep).join('/');

const sourceFiles = (): string[] =>
    readdirSync('src', { recursive: true, withFileTypes: true })
        .filter((entry) => entry.isFile() && entry.name.endsWith('.tsx'))
        .map((entry) => toRelative(path.join(entry.parentPath, entry.name)));

/**
 * Text search over a whole file, so three things get past it on purpose.
 *
 * A file holding two pairs passes on one height class. The class only has to
 * appear somewhere in the file, not on the label that `htmlFor` points at, so
 * a leftover in a comment or on an unrelated element counts. And only these
 * three component names are known: a fourth small control, or one re-exported
 * under another name, walks straight through. A native `input type="checkbox"`
 * does not, `no-restricted-syntax` in `eslint.config.mjs` already bans it.
 *
 * ponytail: all three want a JSX parser, and the parser is worth adding the
 * day one of them actually lets a broken pair through. Measured on 2026-09-05
 * (QA-19): sixteen files hold a control, and the only one with more controls
 * than height classes is `StaffAccessCard` (four to three), whose fourth is a
 * `<Switch checked disabled />` shown as a read-only fact, not a target. So
 * nothing has slipped through yet, and the scan stays.
 */
const lacksTouchHeight = (source: string): boolean =>
    CONTROL.test(source) && !TOUCH_HEIGHT.test(source);

describe('hand-assembled control and label pairs', () => {
    it('always carry a touch height a thumb can hit', () => {
        const offenders = sourceFiles()
            .filter((file) => !(file in EXEMPT))
            // eslint-disable-next-line security/detect-non-literal-fs-filename -- The path comes from `sourceFiles` above, not from input.
            .filter((file) => lacksTouchHeight(readFileSync(file, 'utf8')));

        assert.deepEqual(
            offenders,
            [],
            'Render the pair through CheckboxFormField or SwitchFormField, or put max-sm:min-h-11 on the label that htmlFor points at.',
        );
    });

    it('reads the control name and either accepted height class', () => {
        assert.equal(lacksTouchHeight('<Checkbox id="a" />'), true);
        assert.equal(
            lacksTouchHeight(
                '<Checkbox id="a" /><Label className="max-sm:min-h-11">',
            ),
            false,
        );
        // A lone icon may grow itself instead of leaning on a label.
        assert.equal(
            lacksTouchHeight('<Radio className="max-sm:size-11" />'),
            false,
        );
        // A wrapper whose name merely starts with a control name is not one.
        assert.equal(
            lacksTouchHeight('<CheckboxFilterOption checked={checked} />'),
            false,
        );
        assert.equal(lacksTouchHeight('<RadioGroup value={value}>'), false);
    });
});
