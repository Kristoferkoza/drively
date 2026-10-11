import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal paths relative to the runner's cwd (`apps/web`).
const cardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentCoursePaymentsCard.tsx',
    'utf8',
);
const schemaSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas.ts',
    'utf8',
);
const mobileScreenSource = readFileSync(
    '../mobile/src/features/students/StudentPaperworkGroups.tsx',
    'utf8',
);

const WITHHELD = 'Płatności online widzi osoba z dostępem do finansów szkoły.';

describe('student payments card', () => {
    it('reads a withheld ledger as null, not as an empty one', () => {
        assert.match(
            schemaSource,
            /payments: z\.array\(studentPaymentDetailSchema\)\.nullable\(\)/,
        );
    });

    it('tells a reader without finance access who sees the amounts, in the words the app uses', () => {
        assert.match(
            cardSource,
            new RegExp(`payments === null \\? \\([\\s\\S]*?${WITHHELD}`),
        );
        assert.ok(mobileScreenSource.includes(WITHHELD));
    });

    it('keeps "no payment" for a course nobody has paid for yet', () => {
        const unpaidBranch = cardSource.slice(
            cardSource.indexOf('payments.length > 0'),
        );
        assert.match(
            unpaidBranch,
            /nie wpłynęła jeszcze żadna płatność online/,
        );
        assert.doesNotMatch(unpaidBranch, /dostępem do finansów/);
    });
});
