import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

/**
 * The stored values of a `TextChoices` enum in the payments app, read from the
 * backend source rather than retyped.
 *
 * Every list on this side that mirrors one of those enums drifts the moment
 * somebody adds a member, and the two ways that drift has already shown up
 * were both silent until a user hit them: a status map fell back to a wrong
 * label, and a product list failed validation as a whole and took the pricing
 * page down with it.
 *
 * Path literal against the runner cwd (`apps/web`).
 */
const choicesPy = readFileSync('../backend/apps/payments/choices.py', 'utf8');

export const paymentChoiceMembers = (enumName: string): string[] => {
    const start = choicesPy.indexOf(`class ${enumName}(models.TextChoices):\n`);
    assert.ok(start >= 0, `${enumName} not found in choices.py`);

    // A blank line ends the class body; the header itself is not indented, so
    // the member pattern skips it. Digits belong in both halves of a member:
    // `PRZELEWY24 = "PRZELEWY24"`.
    const block = choicesPy.slice(start).split('\n\n')[0];

    return [...block.matchAll(/^ {4}[A-Z0-9_]+ = "([A-Z0-9_]+)"/gm)].map(
        (match) => match[1],
    );
};
