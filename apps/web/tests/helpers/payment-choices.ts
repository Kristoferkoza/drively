import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * The stored values of a payments `TextChoices` enum, read from the backend source so a
 * mirrored list here cannot silently drift when a member is added.
 * Path literal against the runner cwd (`apps/web`).
 */
const choicesPy = readFileSync('../backend/apps/payments/choices.py', 'utf8');

export const paymentChoiceMembers = (enumName: string): string[] => {
    const start = choicesPy.indexOf(`class ${enumName}(models.TextChoices):\n`);
    assert.ok(start >= 0, `${enumName} not found in choices.py`);

    // A blank line ends the class body; the header itself is not indented, so
    // the member pattern skips it. Digits belong in both halves of a member:
    // `PRZELEWY24 = "PRZELEWY24"`.
    const [block = ''] = choicesPy.slice(start).split('\n\n');

    return [...block.matchAll(/^ {4}[A-Z0-9_]+ = "([A-Z0-9_]+)"/gm)].map(
        (match) => match[1] ?? '',
    );
};
