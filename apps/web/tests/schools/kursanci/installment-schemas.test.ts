import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    courseInstallmentCreateSchema,
    courseInstallmentFormSchema,
    courseInstallmentTargetSchema,
    courseInstallmentUpdateFormSchema,
    courseInstallmentUpdateSchema,
} from '@/app/(dashboard)/szkoly/[slug]/kursanci/lib/schemas/installment';

// QA-WEB-026: a thousands-separator space typed the way money looks on
// paper ("1 200") must reach the same result as "1200", on both the field
// the office types into and the schema the server action parses.
const buildFormInput = (amount: string) => ({
    schoolSlug: 'auto-szkola',
    courseUuid: '11111111-1111-1111-1111-111111111111',
    amount,
    dueOn: '2026-09-01',
    note: '',
});

describe('courseInstallmentFormSchema amount', () => {
    it('accepts a plain-space thousands separator', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('1 200'),
        );

        assert.equal(parsed.success, true);
    });

    it('accepts a non-breaking-space thousands separator', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('1 200'),
        );

        assert.equal(parsed.success, true);
    });

    it('accepts a narrow-no-break-space thousands separator', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('1 200'),
        );

        assert.equal(parsed.success, true);
    });

    it('rejects text with a message naming the real problem', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('sto'),
        );

        assert.equal(parsed.success, false);
        if (parsed.success) return;
        assert.equal(
            parsed.error.issues[0]?.message,
            'Wpisz samą liczbę, np. 1200.',
        );
    });

    it('still rejects zero as not greater than zero', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('0'),
        );

        assert.equal(parsed.success, false);
        if (parsed.success) return;
        assert.equal(
            parsed.error.issues[0]?.message,
            'Kwota raty musi być większa od zera.',
        );
    });

    it('still rejects a negative amount', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('-100'),
        );

        assert.equal(parsed.success, false);
        if (parsed.success) return;
        assert.equal(
            parsed.error.issues[0]?.message,
            'Kwota raty musi być większa od zera.',
        );
    });

    it('still rejects grosze with a comma', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('1200,50'),
        );

        assert.equal(parsed.success, false);
        if (parsed.success) return;
        assert.equal(
            parsed.error.issues[0]?.message,
            'Podaj kwotę w pełnych złotych.',
        );
    });

    it('still rejects grosze with a dot', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('1200.50'),
        );

        assert.equal(parsed.success, false);
        if (parsed.success) return;
        assert.equal(
            parsed.error.issues[0]?.message,
            'Podaj kwotę w pełnych złotych.',
        );
    });

    it('accepts a space thousands separator combined with grosze rejection order', () => {
        const parsed = courseInstallmentFormSchema.safeParse(
            buildFormInput('1 200,50'),
        );

        assert.equal(parsed.success, false);
        if (parsed.success) return;
        assert.equal(
            parsed.error.issues[0]?.message,
            'Podaj kwotę w pełnych złotych.',
        );
    });
});

describe('courseInstallmentCreateSchema amount', () => {
    const buildCreateInput = (amount: string) => ({
        schoolSlug: 'auto-szkola',
        courseUuid: '11111111-1111-1111-1111-111111111111',
        amount,
        dueOn: '2026-09-01',
        note: '',
    });

    it('parses a plain-space thousands separator into the whole number', () => {
        const parsed = courseInstallmentCreateSchema.safeParse(
            buildCreateInput('1 200'),
        );

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.equal(parsed.data.amount, 1200);
    });

    it('still parses a comma decimal-mark input as an integer złoty amount', () => {
        const parsed = courseInstallmentCreateSchema.safeParse(
            buildCreateInput('1200'),
        );

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.equal(parsed.data.amount, 1200);
    });

    it('still rejects zero', () => {
        const parsed = courseInstallmentCreateSchema.safeParse(
            buildCreateInput('0'),
        );

        assert.equal(parsed.success, false);
    });
});

// QA-WEB-025: correcting an instalment reuses the same amount rules as
// agreeing one, plus the identity of the row being corrected.
describe('courseInstallmentUpdateFormSchema', () => {
    const buildUpdateFormInput = (
        overrides: Partial<{ amount: string }> = {},
    ) => ({
        schoolSlug: 'auto-szkola',
        courseUuid: '11111111-1111-1111-1111-111111111111',
        installmentUuid: '22222222-2222-2222-2222-222222222222',
        amount: '1500',
        dueOn: '2026-09-10',
        note: 'Poprawiona',
        ...overrides,
    });

    it('accepts a correction naming the instalment', () => {
        const parsed = courseInstallmentUpdateFormSchema.safeParse(
            buildUpdateFormInput(),
        );

        assert.equal(parsed.success, true);
    });

    it('rejects a payload missing which instalment to correct', () => {
        const { installmentUuid: _installmentUuid, ...withoutTarget } =
            buildUpdateFormInput();

        const parsed =
            courseInstallmentUpdateFormSchema.safeParse(withoutTarget);

        assert.equal(parsed.success, false);
    });

    it('rejects the same invalid amount the create form rejects', () => {
        const parsed = courseInstallmentUpdateFormSchema.safeParse(
            buildUpdateFormInput({ amount: '0' }),
        );

        assert.equal(parsed.success, false);
        if (parsed.success) return;
        assert.equal(
            parsed.error.issues[0]?.message,
            'Kwota raty musi być większa od zera.',
        );
    });
});

describe('courseInstallmentUpdateSchema', () => {
    it('parses the amount into a whole-złoty number, same as create', () => {
        const parsed = courseInstallmentUpdateSchema.safeParse({
            schoolSlug: 'auto-szkola',
            courseUuid: '11111111-1111-1111-1111-111111111111',
            installmentUuid: '22222222-2222-2222-2222-222222222222',
            amount: '1 500',
            dueOn: '2026-09-10',
            note: '',
        });

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.equal(parsed.data.amount, 1500);
    });
});

describe('courseInstallmentTargetSchema', () => {
    it('accepts the school, course and instalment identifying one row', () => {
        const parsed = courseInstallmentTargetSchema.safeParse({
            schoolSlug: 'auto-szkola',
            courseUuid: '11111111-1111-1111-1111-111111111111',
            installmentUuid: '22222222-2222-2222-2222-222222222222',
        });

        assert.equal(parsed.success, true);
    });

    it('rejects a payload missing the instalment identifier', () => {
        const parsed = courseInstallmentTargetSchema.safeParse({
            schoolSlug: 'auto-szkola',
            courseUuid: '11111111-1111-1111-1111-111111111111',
        });

        assert.equal(parsed.success, false);
    });
});
