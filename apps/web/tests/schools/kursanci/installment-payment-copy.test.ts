import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { getRecordPaymentCopy } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/installment-payment-copy';
import { formatMoney } from '@/lib/formatters/money';

// Literal path relative to the runner's cwd (`apps/web`).
const cardSource = readFileSync(
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentInstallmentsCard.tsx',
    'utf8',
);

describe('recording an instalment payment', () => {
    it('names the amount and the instalment before it is saved', () => {
        const copy = getRecordPaymentCopy({
            amount: 100000,
            dueOn: new Date(2026, 9, 15),
            note: 'Druga rata',
        });

        assert.equal(copy.title, `Odnotować wpłatę ${formatMoney(100000)}?`);
        assert.match(
            copy.description,
            /Rata „Druga rata” z terminem 15\.10\.2026/,
        );
        assert.match(copy.description, /można ją cofnąć/);
    });

    it('names an instalment without a note by its due date', () => {
        const copy = getRecordPaymentCopy({
            amount: 50000,
            dueOn: new Date(2026, 10, 1),
            note: '',
        });

        assert.match(copy.description, /^Rata z terminem 01\.11\.2026/);
    });

    it('asks first instead of saving from a bare form', () => {
        assert.match(
            cardSource,
            /const RECORD_INSTALLMENT_PAYMENT: InstallmentActionConfig = \{\s*action: markStudentInstallmentPaid,/,
        );
        // The one form every instalment action renders submits only from its confirmation.
        assert.equal(cardSource.match(/<form\s/g)?.length, 1);
        assert.match(
            cardSource,
            /<form id=\{formId\} action=\{formAction\}>[\s\S]*?<ConfirmDialog\b[\s\S]*?form=\{formId\}/,
        );
    });

    it('paints undoing and deleting an instalment red, and recording a payment not', () => {
        const variantOf = (name: string) => {
            const start = cardSource.indexOf(
                `const ${name}: InstallmentActionConfig = {`,
            );
            return start < 0
                ? undefined
                : /^[^}]*?variant: '(\w+)'/.exec(cardSource.slice(start))?.[1];
        };

        assert.equal(variantOf('UNMARK_INSTALLMENT_PAYMENT'), 'destructive');
        assert.equal(variantOf('DELETE_INSTALLMENT'), 'destructive');
        assert.equal(variantOf('RECORD_INSTALLMENT_PAYMENT'), 'default');
    });
});
