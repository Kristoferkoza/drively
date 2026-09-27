import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { describe, it } from 'node:test';

/**
 * A hand-assembled control plus label carries its own touch height, as the shared form
 * fields put `max-sm:min-h-11` on the label; the 16px box cannot grow without overlapping
 * its neighbour. Fix: render through the shared field, or put the height on the label.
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
 * Text search over a whole file: one height class passes a file of two pairs, a class
 * anywhere counts, and only these three components are known.
 * ponytail: all three want a JSX parser, worth adding the day one lets a broken pair through.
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
