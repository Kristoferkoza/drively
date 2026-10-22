import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    getExtraAvailabilityErrorMessage,
    resolveExtraAvailabilityExceptions,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/dodatkowa-dostepnosc/components/extra-availability-editor-helpers';
import type { AvailabilityChangePreview } from '@/lib/availability';

const requestedException = {
    date: '2026-09-01',
    from: '08:00',
    to: '16:00',
    isAvailable: true,
    note: 'Dodatkowy termin',
};

const buildPreview = (
    overlaps: AvailabilityChangePreview['extraAvailabilityOverlaps'],
): AvailabilityChangePreview => ({
    hasLessonConflicts: false,
    conflictingLessonsCount: 0,
    conflictingLessons: [],
    extraAvailabilityOverlaps: overlaps,
});

const resolve = (preview: AvailabilityChangePreview) =>
    resolveExtraAvailabilityExceptions({
        preview,
        date: '2026-09-01',
        from: '08:00',
        to: '16:00',
        note: 'Dodatkowy termin',
        requestedException,
    });

describe('extra availability split', () => {
    it('keeps the requested range when the preview reports no overlap', () => {
        const { exceptions, overlapPreview } = resolve(buildPreview([]));

        assert.equal(overlapPreview, undefined);
        assert.deepEqual(exceptions, [requestedException]);
    });

    it('takes the split from the preview instead of computing it', () => {
        const { exceptions } = resolve(
            buildPreview([
                {
                    date: '2026-09-01',
                    requestedRange: { from: '08:00', to: '16:00' },
                    overlappingWeeklyRanges: [{ from: '10:00', to: '13:00' }],
                    suggestedRanges: [
                        { from: '08:00', to: '10:00' },
                        { from: '13:00', to: '16:00' },
                    ],
                    isFullyCovered: false,
                },
            ]),
        );

        assert.deepEqual(
            exceptions.map(({ from, to }) => ({ from, to })),
            [
                { from: '08:00', to: '10:00' },
                { from: '13:00', to: '16:00' },
            ],
        );
        assert.ok(exceptions.every((exception) => exception.isAvailable));
    });

    it('creates nothing when the preview covers the whole range', () => {
        const { exceptions } = resolve(
            buildPreview([
                {
                    date: '2026-09-01',
                    requestedRange: { from: '08:00', to: '16:00' },
                    overlappingWeeklyRanges: [{ from: '08:00', to: '16:00' }],
                    suggestedRanges: [],
                    isFullyCovered: true,
                },
            ]),
        );

        assert.deepEqual(exceptions, []);
    });

    it('ignores an overlap reported for another range', () => {
        const { exceptions, overlapPreview } = resolve(
            buildPreview([
                {
                    date: '2026-09-01',
                    requestedRange: { from: '17:00', to: '19:00' },
                    overlappingWeeklyRanges: [{ from: '17:00', to: '18:00' }],
                    suggestedRanges: [{ from: '18:00', to: '19:00' }],
                    isFullyCovered: false,
                },
            ]),
        );

        assert.equal(overlapPreview, undefined);
        assert.deepEqual(exceptions, [requestedException]);
    });
});

describe('the preview refusal the extra availability editor shows', () => {
    it('recognises an overlap by its code, whatever the wording', () => {
        assert.equal(
            getExtraAvailabilityErrorMessage({
                message: 'Wyjątki dostępności z dnia 01.09.2026 kolidują.',
                codes: ['availability_overlap'],
            }),
            'Wybrany termin pokrywa się z istniejącym wpisem. Zmień godziny albo usuń wcześniejszy wpis z listy.',
        );
    });

    it('passes any other refusal through, even one that mentions overlapping', () => {
        assert.equal(
            getExtraAvailabilityErrorMessage({
                message: 'Termin nachodzi na inny.',
                codes: ['invalid_range'],
            }),
            'Termin nachodzi na inny.',
        );
    });
});
