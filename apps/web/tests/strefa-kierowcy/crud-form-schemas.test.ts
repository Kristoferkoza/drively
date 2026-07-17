import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    jobAlertFormSchema,
    legalUpdateSubscriptionFormSchema,
    reminderFormSchema,
} from '@/app/(dashboard)/strefa-kierowcy/lib/schemas';

const getIssuePaths = (error: { issues: { path: PropertyKey[] }[] }) =>
    error.issues.map((issue) => issue.path.join('.'));

describe('reminderFormSchema', () => {
    const validInput = {
        title: 'OC samochodu',
        reminderType: 'OC_INSURANCE',
        dueDate: '2026-08-01',
        notifyDaysBefore: '7',
        repeatIntervalMonths: '',
        note: '  Sprawdzić ofertę  ',
    };

    it('parses valid form data (number coercion, note trimming)', () => {
        const result = reminderFormSchema.safeParse(validInput);

        assert.equal(result.success, true);
        assert.deepEqual(result.data, {
            title: 'OC samochodu',
            reminderType: 'OC_INSURANCE',
            dueDate: '2026-08-01',
            notifyDaysBefore: 7,
            repeatIntervalMonths: null,
            note: 'Sprawdzić ofertę',
        });
    });

    it('maps an empty repeat interval to null and a selected one to a number', () => {
        const result = reminderFormSchema.safeParse({
            ...validInput,
            repeatIntervalMonths: '12',
        });

        assert.equal(result.success, true);
        assert.equal(result.data?.repeatIntervalMonths, 12);
    });

    it('requires a title', () => {
        const result = reminderFormSchema.safeParse({
            ...validInput,
            title: '   ',
        });

        assert.equal(result.success, false);
        assert.ok(getIssuePaths(result.error).includes('title'));
    });

    it('requires a due date and rejects an invalid date', () => {
        const missing = reminderFormSchema.safeParse({
            ...validInput,
            dueDate: '',
        });
        const invalid = reminderFormSchema.safeParse({
            ...validInput,
            dueDate: '2026-13-01',
        });

        assert.equal(missing.success, false);
        assert.equal(invalid.success, false);
        assert.ok(getIssuePaths(missing.error).includes('dueDate'));
        assert.ok(getIssuePaths(invalid.error).includes('dueDate'));
    });

    it('enforces the notify-days-before range (0-60)', () => {
        const tooMany = reminderFormSchema.safeParse({
            ...validInput,
            notifyDaysBefore: '61',
        });
        const zero = reminderFormSchema.safeParse({
            ...validInput,
            notifyDaysBefore: '0',
        });

        assert.equal(tooMany.success, false);
        assert.equal(zero.success, true);
    });
});

describe('jobAlertFormSchema', () => {
    const validInput = {
        name: 'Kat. B w Warszawie',
        city: 'Warszawa',
        licenseCategory: '',
        jobOfferType: '',
        jobContractType: '',
        jobWorkMode: '',
        jobExperienceLevel: '',
    };

    it('parses an alert with a name and at least one condition', () => {
        const result = jobAlertFormSchema.safeParse(validInput);

        assert.equal(result.success, true);
        assert.equal(result.data?.city, 'Warszawa');
    });

    it('rejects an alert without any condition (like the backend)', () => {
        const result = jobAlertFormSchema.safeParse({
            ...validInput,
            city: '',
        });

        assert.equal(result.success, false);
        assert.ok(getIssuePaths(result.error).includes('city'));
    });

    it('requires a name and rejects an unknown job type', () => {
        const noName = jobAlertFormSchema.safeParse({
            ...validInput,
            name: '',
        });
        const badType = jobAlertFormSchema.safeParse({
            ...validInput,
            jobOfferType: 'NOT_A_TYPE',
        });

        assert.equal(noName.success, false);
        assert.equal(badType.success, false);
    });
});

describe('legalUpdateSubscriptionFormSchema', () => {
    const validInput = {
        name: 'Ważne zmiany dla kat. B',
        city: '',
        licenseCategory: 'B',
        legalScope: '',
        legalImpactLevel: '',
        importantOnly: false,
    };

    it('parses a notification with at least one condition', () => {
        const result = legalUpdateSubscriptionFormSchema.safeParse(validInput);

        assert.equal(result.success, true);
    });

    it('treats importantOnly as a sufficient condition', () => {
        const result = legalUpdateSubscriptionFormSchema.safeParse({
            ...validInput,
            licenseCategory: '',
            importantOnly: true,
        });

        assert.equal(result.success, true);
    });

    it('rejects a notification without any condition', () => {
        const result = legalUpdateSubscriptionFormSchema.safeParse({
            ...validInput,
            licenseCategory: '',
            importantOnly: false,
        });

        assert.equal(result.success, false);
        assert.ok(getIssuePaths(result.error).includes('city'));
    });
});
