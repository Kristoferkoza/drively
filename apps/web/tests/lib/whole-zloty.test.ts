import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { courseOfferFormSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/cennik/lib/schemas';
import { schoolServiceFormSchema } from '@/app/(dashboard)/szkoly/[slug]/finanse/uslugi/lib/schemas';
import { studentEnrollmentCreateFormSchema } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/enrollment';
import { courseInstallmentFormSchema } from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/installment';
import { WHOLE_ZLOTY_MESSAGE, parseAmountInput } from '@/lib/whole-zloty';

const firstMessage = (
    result: { error?: { issues: { path: PropertyKey[]; message: string }[] } },
    field: string,
) => result.error?.issues.find((issue) => issue.path[0] === field)?.message;

const AMOUNT_FORMS = {
    enrolment: (amount: string) =>
        firstMessage(
            studentEnrollmentCreateFormSchema.safeParse({ totalPrice: amount }),
            'totalPrice',
        ),
    instalment: (amount: string) =>
        firstMessage(
            courseInstallmentFormSchema.safeParse({ amount }),
            'amount',
        ),
    offer: (amount: string) =>
        firstMessage(
            courseOfferFormSchema.safeParse({ basePrice: amount }),
            'basePrice',
        ),
    service: (amount: string) =>
        firstMessage(
            schoolServiceFormSchema.safeParse({ standalonePrice: amount }),
            'standalonePrice',
        ),
};

// Literal paths relative to the runner's cwd (`apps/web`).
const FIELD_FILES = [
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentEnrollmentDialog.tsx',
    'src/app/(dashboard)/szkoly/[slug]/kursanci/components/StudentInstallmentDialog.tsx',
    'src/app/(dashboard)/szkoly/[slug]/finanse/cennik/components/CourseOfferBaseFields.tsx',
    'src/app/(dashboard)/szkoly/[slug]/finanse/cennik/components/CourseOfferVariantForm.tsx',
    'src/app/(dashboard)/szkoly/[slug]/finanse/uslugi/components/service-dialog/ServiceFormFields.tsx',
];

describe('amount fields in whole złote', () => {
    for (const [form, messageFor] of Object.entries(AMOUNT_FORMS)) {
        it(`gives the whole-zloty sentence for groszy in the ${form} form`, () => {
            assert.equal(messageFor('1 000,5'), WHOLE_ZLOTY_MESSAGE);
            assert.equal(messageFor('1500,50'), WHOLE_ZLOTY_MESSAGE);
        });

        it(`accepts thousands separated by any space in the ${form} form`, () => {
            for (const amount of ['3 300', '3 300', '3 300']) {
                assert.equal(messageFor(amount), undefined, amount);
            }
        });
    }

    it('reads a typed amount as the number it means', () => {
        assert.equal(parseAmountInput('1 200'), 1200);
        assert.equal(parseAmountInput('1500,50'), 1500.5);
        assert.ok(Number.isNaN(parseAmountInput('sto')));
    });

    it('keeps an empty offer price refused and an empty service price free', () => {
        assert.equal(AMOUNT_FORMS.offer(''), 'Podaj cenę większą od 0 zł.');
        assert.equal(AMOUNT_FORMS.service(''), undefined);
    });

    it('labels every price field in złote and every hour field in hours', () => {
        const labels = FIELD_FILES.flatMap((file) =>
            [
                ...readFileSync(file, 'utf8').matchAll(
                    /(?:label|priceLabel)="([^"]*)"/g,
                ),
            ].map((match) => match[1] ?? ''),
        );
        const prices = labels.filter((label) =>
            /^(Cena|Kwota|Uzgodniona cena)/.test(label),
        );
        const hours = labels.filter((label) =>
            /^(Teoria|Praktyka)/.test(label),
        );

        assert.equal(prices.length, 7);
        assert.equal(hours.length, 4);
        for (const label of prices) assert.match(label, /\(zł\)$/);
        for (const label of hours) assert.match(label, /\(godz\.\)$/);
    });
});
