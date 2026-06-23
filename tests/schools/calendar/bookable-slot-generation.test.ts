import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildNextBookableSlotDraft,
    calculateBookableSlotDraftEndTime,
    copyBookableSlotDraftToNextDay,
    countBookableSlotDraftsByDate,
    duplicateBookableSlotDraft,
    flattenBookableSlotGenerationPreview,
    getBookableSlotDraftAvailabilityRangesFromEvents,
    getBookableSlotGenerationBlockedRangeGroups,
    getGeneratedBookableSlotPreviewDayBadges,
    getGeneratedBookableSlotPreviewSummary,
    getBookableSlotDraftGapWarnings,
    isGeneratedBookableSlotPreviewDayMatchingAttentionFilter,
    groupBookableSlotDraftsByDate,
    isGeneratedBookableSlotPreviewDayRequiringAttention,
    rawBookableSlotGenerationPreviewSchema,
    sortBookableSlotDraftsChronologically,
    validateBookableSlotDrafts,
} from '@/app/(dashboard)/szkoly/[uuid]/_calendar/lib/bookable-slot-generation';

describe('bookable slot generation helpers', () => {
    it('parses and flattens generated preview days into editable drafts', () => {
        const preview = rawBookableSlotGenerationPreviewSchema.parse({
            instructorUuid: '11111111-1111-4111-8111-111111111111',
            dateFrom: '2026-07-06',
            dateTo: '2026-07-12',
            preferredDurationMinutes: 90,
            replaceExistingFreeSlots: false,
            existingSlotUuidsToDelete: [],
            days: [
                {
                    date: '2026-07-06',
                    weekday: 0,
                    slots: [
                        {
                            startTime: '08:00',
                            endTime: '09:30',
                            durationMinutes: 90,
                        },
                        {
                            startTime: '09 : 30',
                            endTime: '10:30',
                            durationMinutes: 60,
                        },
                    ],
                    diagnostics: {
                        message: 'Generator znalazł propozycje dla tego dnia.',
                        warnings: [],
                        availabilityRanges: [
                            {
                                startTime: '08:00',
                                endTime: '12:00',
                                durationMinutes: 240,
                            },
                        ],
                        remainingRanges: [
                            {
                                startTime: '08:00',
                                endTime: '12:00',
                                durationMinutes: 240,
                            },
                        ],
                        replacementRanges: [],
                        blockedRanges: [],
                    },
                },
            ],
        });

        assert.deepEqual(flattenBookableSlotGenerationPreview(preview), [
            {
                id: '2026-07-06-08:00-09:30-0',
                date: '2026-07-06',
                startTime: '08:00',
                endTime: '09:30',
                durationMinutes: '90',
            },
            {
                id: '2026-07-06-09:30-10:30-1',
                date: '2026-07-06',
                startTime: '09:30',
                endTime: '10:30',
                durationMinutes: '60',
            },
        ]);
    });

    it('builds the next manual draft after the last valid generated slot', () => {
        assert.deepEqual(
            buildNextBookableSlotDraft(
                [
                    {
                        id: 'one',
                        date: '2026-07-06',
                        startTime: '08:00',
                        endTime: '09:30',
                        durationMinutes: '90',
                    },
                    {
                        id: 'two',
                        date: '2026-07-06',
                        startTime: '09:30',
                        endTime: '11:00',
                        durationMinutes: '90',
                    },
                ],
                {
                    id: 'manual-one',
                    fallbackDate: '2026-07-07',
                    preferredDurationMinutes: '60',
                },
            ),
            {
                id: 'manual-one',
                date: '2026-07-06',
                startTime: '11:00',
                endTime: '12:00',
                durationMinutes: '60',
            },
        );
    });

    it('builds the first manual draft from the selected range start and preferred duration', () => {
        assert.deepEqual(
            buildNextBookableSlotDraft([], {
                id: 'manual-one',
                fallbackDate: '2026-07-07',
                preferredDurationMinutes: '120',
            }),
            {
                id: 'manual-one',
                date: '2026-07-07',
                startTime: '08:00',
                endTime: '10:00',
                durationMinutes: '120',
            },
        );
    });

    it('duplicates editable draft without changing date or time', () => {
        assert.deepEqual(
            duplicateBookableSlotDraft(
                {
                    id: 'source',
                    date: '2026-07-06',
                    startTime: '08:00',
                    endTime: '09:30',
                    durationMinutes: '90',
                },
                { id: 'copy-one' },
            ),
            {
                id: 'copy-one',
                date: '2026-07-06',
                startTime: '08:00',
                endTime: '09:30',
                durationMinutes: '90',
            },
        );
    });

    it('copies editable draft to the next day without changing time', () => {
        assert.deepEqual(
            copyBookableSlotDraftToNextDay(
                {
                    id: 'source',
                    date: '2026-07-06',
                    startTime: '08:00',
                    endTime: '09:30',
                    durationMinutes: '90',
                },
                { id: 'next-day-one' },
            ),
            {
                id: 'next-day-one',
                date: '2026-07-07',
                startTime: '08:00',
                endTime: '09:30',
                durationMinutes: '90',
            },
        );
    });

    it('copies editable draft to the next month when needed', () => {
        assert.equal(
            copyBookableSlotDraftToNextDay(
                {
                    id: 'source',
                    date: '2026-07-31',
                    startTime: '08:00',
                    endTime: '09:30',
                    durationMinutes: '90',
                },
                { id: 'next-day-one' },
            ).date,
            '2026-08-01',
        );
    });

    it('calculates draft end time from start time and selected duration', () => {
        assert.equal(
            calculateBookableSlotDraftEndTime('08:15', '90'),
            '09:45',
        );
        assert.equal(
            calculateBookableSlotDraftEndTime('08 : 15', 120),
            '10:15',
        );
    });

    it('does not calculate draft end time for invalid input', () => {
        assert.equal(calculateBookableSlotDraftEndTime('24:00', '90'), null);
        assert.equal(calculateBookableSlotDraftEndTime('23:30', '60'), null);
        assert.equal(calculateBookableSlotDraftEndTime('08:00', '45'), null);
    });

    it('counts editable drafts by day', () => {
        assert.deepEqual(
            countBookableSlotDraftsByDate([
                {
                    id: 'one',
                    date: '2026-07-06',
                    startTime: '08:00',
                    endTime: '09:00',
                    durationMinutes: '60',
                },
                {
                    id: 'two',
                    date: '2026-07-06',
                    startTime: '09:00',
                    endTime: '10:30',
                    durationMinutes: '90',
                },
                {
                    id: 'three',
                    date: '2026-07-07',
                    startTime: '12:00',
                    endTime: '14:00',
                    durationMinutes: '120',
                },
            ]),
            [
                { date: '2026-07-06', count: 2 },
                { date: '2026-07-07', count: 1 },
            ],
        );
    });

    it('sorts editable drafts chronologically', () => {
        assert.deepEqual(
            sortBookableSlotDraftsChronologically([
                {
                    id: 'late',
                    date: '2026-07-07',
                    startTime: '12:00',
                    endTime: '13:00',
                    durationMinutes: '60',
                },
                {
                    id: 'early',
                    date: '2026-07-06',
                    startTime: '08:00',
                    endTime: '09:30',
                    durationMinutes: '90',
                },
                {
                    id: 'middle',
                    date: '2026-07-06',
                    startTime: '09:30',
                    endTime: '11:00',
                    durationMinutes: '90',
                },
            ]).map((slot) => slot.id),
            ['early', 'middle', 'late'],
        );
    });

    it('groups editable drafts by date after chronological sorting', () => {
        assert.deepEqual(
            groupBookableSlotDraftsByDate([
                {
                    id: 'second-day',
                    date: '2026-07-07',
                    startTime: '08:00',
                    endTime: '09:00',
                    durationMinutes: '60',
                },
                {
                    id: 'first-day-late',
                    date: '2026-07-06',
                    startTime: '10:00',
                    endTime: '11:00',
                    durationMinutes: '60',
                },
                {
                    id: 'first-day-early',
                    date: '2026-07-06',
                    startTime: '08:00',
                    endTime: '09:00',
                    durationMinutes: '60',
                },
            ]).map((group) => ({
                date: group.date,
                slotIds: group.slots.map((slot) => slot.id),
            })),
            [
                {
                    date: '2026-07-06',
                    slotIds: ['first-day-early', 'first-day-late'],
                },
                { date: '2026-07-07', slotIds: ['second-day'] },
            ],
        );
    });

    it('warns about draft gaps inside instructor availability only', () => {
        assert.deepEqual(
            getBookableSlotDraftGapWarnings(
                [
                    {
                        id: 'one',
                        date: '2026-07-06',
                        startTime: '08:00',
                        endTime: '09:30',
                        durationMinutes: '90',
                    },
                    {
                        id: 'two',
                        date: '2026-07-06',
                        startTime: '10:00',
                        endTime: '11:00',
                        durationMinutes: '60',
                    },
                    {
                        id: 'other-day',
                        date: '2026-07-07',
                        startTime: '08:00',
                        endTime: '09:00',
                        durationMinutes: '60',
                    },
                ],
                [
                    {
                        date: '2026-07-06',
                        startTime: '08:00',
                        endTime: '12:00',
                    },
                ],
            ),
            [
                {
                    date: '2026-07-06',
                    startTime: '09:30',
                    endTime: '10:00',
                    durationMinutes: 30,
                    message:
                        '2026-07-06: przerwa 30 min w dostępności instruktora między 09:30 a 10:00.',
                },
            ],
        );
    });

    it('does not warn about gaps between separate instructor availability ranges', () => {
        assert.deepEqual(
            getBookableSlotDraftGapWarnings(
                [
                    {
                        id: 'morning',
                        date: '2026-07-14',
                        startTime: '07:00',
                        endTime: '11:00',
                        durationMinutes: '120',
                    },
                    {
                        id: 'afternoon',
                        date: '2026-07-14',
                        startTime: '13:00',
                        endTime: '15:00',
                        durationMinutes: '120',
                    },
                ],
                [
                    {
                        date: '2026-07-14',
                        startTime: '07:00',
                        endTime: '11:00',
                    },
                    {
                        date: '2026-07-14',
                        startTime: '13:00',
                        endTime: '17:00',
                    },
                ],
            ),
            [],
        );
    });

    it('marks preview days without slots or with diagnostics warnings as requiring attention', () => {
        const preview = rawBookableSlotGenerationPreviewSchema.parse({
            instructorUuid: '11111111-1111-4111-8111-111111111111',
            dateFrom: '2026-07-06',
            dateTo: '2026-07-08',
            preferredDurationMinutes: 90,
            replaceExistingFreeSlots: false,
            existingSlotUuidsToDelete: [],
            days: [
                {
                    date: '2026-07-06',
                    weekday: 0,
                    slots: [
                        {
                            startTime: '08:00',
                            endTime: '09:30',
                            durationMinutes: 90,
                        },
                    ],
                    diagnostics: {
                        message: 'Generator znalazł propozycje dla tego dnia.',
                        warnings: [],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [],
                    },
                },
                {
                    date: '2026-07-07',
                    weekday: 1,
                    slots: [],
                    diagnostics: {
                        message: 'Brak dostępności instruktora.',
                        warnings: [],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [],
                    },
                },
                {
                    date: '2026-07-08',
                    weekday: 2,
                    slots: [
                        {
                            startTime: '08:00',
                            endTime: '09:30',
                            durationMinutes: 90,
                        },
                    ],
                    diagnostics: {
                        message: 'Generator znalazł propozycje z ostrzeżeniem.',
                        warnings: [
                            {
                                code: 'too_short_remaining_range',
                                message: 'Pozostał zakres krótszy niż 60 minut.',
                            },
                        ],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [],
                    },
                },
            ],
        });

        assert.deepEqual(
            preview.days.map(
                isGeneratedBookableSlotPreviewDayRequiringAttention,
            ),
            [false, true, true],
        );
    });

    it('summarizes generated preview diagnostics', () => {
        const preview = rawBookableSlotGenerationPreviewSchema.parse({
            instructorUuid: '11111111-1111-4111-8111-111111111111',
            dateFrom: '2026-07-06',
            dateTo: '2026-07-08',
            preferredDurationMinutes: 90,
            replaceExistingFreeSlots: true,
            existingSlotUuidsToDelete: [
                '22222222-2222-4222-8222-222222222222',
                '33333333-3333-4333-8333-333333333333',
            ],
            days: [
                {
                    date: '2026-07-06',
                    weekday: 0,
                    slots: [
                        {
                            startTime: '08:00',
                            endTime: '09:30',
                            durationMinutes: 90,
                        },
                        {
                            startTime: '09:30',
                            endTime: '11:00',
                            durationMinutes: 90,
                        },
                    ],
                    diagnostics: {
                        message: 'Generator znalazł propozycje.',
                        warnings: [],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [],
                    },
                },
                {
                    date: '2026-07-07',
                    weekday: 1,
                    slots: [],
                    diagnostics: {
                        message: 'Brak dostępności instruktora.',
                        warnings: [],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [
                            {
                                uuid: '22222222-2222-4222-8222-222222222222',
                                label: 'Wolny slot: poranek',
                                description: 'Bezpieczny do zastąpienia.',
                                startTime: '08:00',
                                endTime: '09:00',
                                durationMinutes: 60,
                            },
                        ],
                        blockedRanges: [
                            {
                                source: 'existing_bookable_slot',
                                sourceLabel: 'Istniejący slot',
                                label: 'Istniejący slot',
                                description: 'Szczegóły blokady.',
                                startTime: '08:00',
                                endTime: '09:00',
                                durationMinutes: 60,
                            },
                        ],
                    },
                },
                {
                    date: '2026-07-08',
                    weekday: 2,
                    slots: [
                        {
                            startTime: '12:00',
                            endTime: '13:00',
                            durationMinutes: 60,
                        },
                    ],
                    diagnostics: {
                        message: 'Generator znalazł propozycje z ostrzeżeniem.',
                        warnings: [
                            {
                                code: 'too_short_remaining_range',
                                message: 'Pozostał zakres krótszy niż 60 minut.',
                            },
                        ],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [
                            {
                                source: 'scheduled_lesson',
                                sourceLabel: 'Lekcja',
                                label: 'Lekcja',
                                description: 'Szczegóły blokady.',
                                startTime: '09:00',
                                endTime: '10:30',
                                durationMinutes: 90,
                            },
                            {
                                source: 'instructor_unavailability',
                                sourceLabel: 'Niedostępność',
                                label: 'Niedostępność',
                                description: 'Szczegóły blokady.',
                                startTime: '10:30',
                                endTime: '11:00',
                                durationMinutes: 30,
                            },
                        ],
                    },
                },
            ],
        });

        assert.deepEqual(getGeneratedBookableSlotPreviewSummary(preview), {
            totalDayCount: 3,
            readyDayCount: 1,
            attentionDayCount: 2,
            noSlotDayCount: 1,
            warningDayCount: 1,
            blockedDayCount: 2,
            blockedRangeCount: 3,
            scheduledLessonBlockCount: 1,
            instructorUnavailabilityBlockCount: 1,
            existingBookableSlotBlockCount: 1,
            replacementSlotCount: 2,
            generatedSlotCount: 3,
        });
    });

    it('groups diagnostic blocked ranges by stable source order', () => {
        const blockedRanges = rawBookableSlotGenerationPreviewSchema.parse({
            instructorUuid: '11111111-1111-4111-8111-111111111111',
            dateFrom: '2026-07-06',
            dateTo: '2026-07-06',
            preferredDurationMinutes: 90,
            replaceExistingFreeSlots: false,
            existingSlotUuidsToDelete: [],
            days: [
                {
                    date: '2026-07-06',
                    weekday: 0,
                    slots: [],
                    diagnostics: {
                        message: 'Generator nie znalazł propozycji.',
                        warnings: [],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [
                            {
                                source: 'existing_bookable_slot',
                                sourceLabel: 'Istniejący slot',
                                label: 'Istniejący slot',
                                description: 'Szczegóły blokady.',
                                startTime: '12:00',
                                endTime: '13:00',
                                durationMinutes: 60,
                            },
                            {
                                source: 'scheduled_lesson',
                                sourceLabel: 'Lekcja',
                                label: 'Lekcja z kursantem',
                                description: 'Szczegóły blokady.',
                                startTime: '08:00',
                                endTime: '09:30',
                                durationMinutes: 90,
                            },
                            {
                                source: 'instructor_unavailability',
                                sourceLabel: 'Niedostępność',
                                label: 'Urlop',
                                description: 'Szczegóły blokady.',
                                startTime: '10:00',
                                endTime: '11:00',
                                durationMinutes: 60,
                            },
                            {
                                source: 'scheduled_lesson',
                                sourceLabel: 'Lekcja',
                                label: 'Lekcja z kursantem',
                                description: 'Szczegóły blokady.',
                                startTime: '14:00',
                                endTime: '15:30',
                                durationMinutes: 90,
                            },
                        ],
                    },
                },
            ],
        }).days[0].diagnostics.blockedRanges;

        assert.deepEqual(
            getBookableSlotGenerationBlockedRangeGroups(blockedRanges).map(
                (group) => ({
                    source: group.source,
                    sourceLabel: group.sourceLabel,
                    rangeCount: group.ranges.length,
                }),
            ),
            [
                {
                    source: 'scheduled_lesson',
                    sourceLabel: 'Lekcja',
                    rangeCount: 2,
                },
                {
                    source: 'instructor_unavailability',
                    sourceLabel: 'Niedostępność',
                    rangeCount: 1,
                },
                {
                    source: 'existing_bookable_slot',
                    sourceLabel: 'Istniejący slot',
                    rangeCount: 1,
                },
            ],
        );
    });

    it('builds preview day diagnostics badges from typed warning codes', () => {
        const preview = rawBookableSlotGenerationPreviewSchema.parse({
            instructorUuid: '11111111-1111-4111-8111-111111111111',
            dateFrom: '2026-07-06',
            dateTo: '2026-07-07',
            preferredDurationMinutes: 90,
            replaceExistingFreeSlots: true,
            existingSlotUuidsToDelete: [
                '22222222-2222-4222-8222-222222222222',
            ],
            days: [
                {
                    date: '2026-07-06',
                    weekday: 0,
                    slots: [],
                    diagnostics: {
                        message: 'Generator nie znalazł propozycji.',
                        warnings: [
                            {
                                code: 'no_availability',
                                message: 'Brak dostępności instruktora.',
                            },
                            {
                                code: 'fully_blocked',
                                message: 'Cała dostępność jest zablokowana.',
                            },
                            {
                                code: 'too_short_remaining_range',
                                message: 'Pozostał zakres krótszy niż 60 minut.',
                            },
                        ],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [
                            {
                                uuid: '22222222-2222-4222-8222-222222222222',
                                label: 'Wolny slot: poranek',
                                description: 'Bezpieczny do zastąpienia.',
                                startTime: '08:00',
                                endTime: '09:30',
                                durationMinutes: 90,
                            },
                        ],
                        blockedRanges: [
                            {
                                source: 'scheduled_lesson',
                                sourceLabel: 'Lekcja',
                                label: 'Lekcja',
                                description: 'Szczegóły blokady.',
                                startTime: '09:30',
                                endTime: '11:00',
                                durationMinutes: 90,
                            },
                            {
                                source: 'instructor_unavailability',
                                sourceLabel: 'Niedostępność',
                                label: 'Niedostępność',
                                description: 'Szczegóły blokady.',
                                startTime: '11:00',
                                endTime: '11:30',
                                durationMinutes: 30,
                            },
                            {
                                source: 'existing_bookable_slot',
                                sourceLabel: 'Istniejący slot',
                                label: 'Istniejący slot',
                                description: 'Szczegóły blokady.',
                                startTime: '12:00',
                                endTime: '13:00',
                                durationMinutes: 60,
                            },
                        ],
                    },
                },
            ],
        });

        assert.deepEqual(
            getGeneratedBookableSlotPreviewDayBadges(preview.days[0]),
            [
                { type: 'no_slots', count: 0, tone: 'danger' },
                { type: 'no_availability', count: 1, tone: 'danger' },
                { type: 'fully_blocked', count: 1, tone: 'danger' },
                {
                    type: 'too_short_remaining_range',
                    count: 1,
                    tone: 'warning',
                },
                {
                    type: 'blocked_scheduled_lesson',
                    count: 1,
                    tone: 'default',
                },
                {
                    type: 'blocked_instructor_unavailability',
                    count: 1,
                    tone: 'default',
                },
                {
                    type: 'blocked_existing_bookable_slot',
                    count: 1,
                    tone: 'default',
                },
                { type: 'replacement', count: 1, tone: 'default' },
            ],
        );
    });

    it('filters preview days by typed attention reasons', () => {
        const preview = rawBookableSlotGenerationPreviewSchema.parse({
            instructorUuid: '11111111-1111-4111-8111-111111111111',
            dateFrom: '2026-07-06',
            dateTo: '2026-07-08',
            preferredDurationMinutes: 90,
            replaceExistingFreeSlots: false,
            existingSlotUuidsToDelete: [],
            days: [
                {
                    date: '2026-07-06',
                    weekday: 0,
                    slots: [],
                    diagnostics: {
                        message: 'Brak dostępności instruktora.',
                        warnings: [
                            {
                                code: 'no_availability',
                                message: 'Brak dostępności instruktora.',
                            },
                        ],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [],
                    },
                },
                {
                    date: '2026-07-07',
                    weekday: 1,
                    slots: [
                        {
                            startTime: '08:00',
                            endTime: '09:30',
                            durationMinutes: 90,
                        },
                    ],
                    diagnostics: {
                        message: 'Generator znalazł propozycje.',
                        warnings: [],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [
                            {
                                source: 'scheduled_lesson',
                                sourceLabel: 'Lekcja',
                                label: 'Lekcja',
                                description: 'Szczegóły blokady.',
                                startTime: '10:00',
                                endTime: '11:30',
                                durationMinutes: 90,
                            },
                        ],
                    },
                },
                {
                    date: '2026-07-08',
                    weekday: 2,
                    slots: [
                        {
                            startTime: '08:00',
                            endTime: '09:30',
                            durationMinutes: 90,
                        },
                    ],
                    diagnostics: {
                        message: 'Pozostał za krótki zakres.',
                        warnings: [
                            {
                                code: 'too_short_remaining_range',
                                message: 'Pozostał zakres krótszy niż 60 minut.',
                            },
                        ],
                        availabilityRanges: [],
                        remainingRanges: [],
                        replacementRanges: [],
                        blockedRanges: [],
                    },
                },
            ],
        });

        assert.deepEqual(
            preview.days.map((day) =>
                isGeneratedBookableSlotPreviewDayMatchingAttentionFilter(
                    day,
                    'all',
                ),
            ),
            [true, false, true],
        );
        assert.deepEqual(
            preview.days.map((day) =>
                isGeneratedBookableSlotPreviewDayMatchingAttentionFilter(
                    day,
                    'no_slots',
                ),
            ),
            [true, false, false],
        );
        assert.deepEqual(
            preview.days.map((day) =>
                isGeneratedBookableSlotPreviewDayMatchingAttentionFilter(
                    day,
                    'blocked_scheduled_lesson',
                ),
            ),
            [false, true, false],
        );
        assert.deepEqual(
            preview.days.map((day) =>
                isGeneratedBookableSlotPreviewDayMatchingAttentionFilter(
                    day,
                    'too_short_remaining_range',
                ),
            ),
            [false, false, true],
        );
    });

    it('extracts instructor availability ranges from calendar events', () => {
        assert.deepEqual(
            getBookableSlotDraftAvailabilityRangesFromEvents(
                [
                    {
                        type: 'instructor_availability',
                        date: '2026-07-14',
                        startTime: '07:00',
                        endTime: '11:00',
                        instructorUuid:
                            '11111111-1111-4111-8111-111111111111',
                    },
                    {
                        type: 'bookable_slot',
                        date: '2026-07-14',
                        startTime: '08:00',
                        endTime: '09:00',
                        instructorUuid:
                            '11111111-1111-4111-8111-111111111111',
                    },
                    {
                        type: 'instructor_availability',
                        date: '2026-07-14',
                        startTime: '13:00',
                        endTime: '17:00',
                        instructorUuid:
                            '22222222-2222-4222-8222-222222222222',
                    },
                ],
                '11111111-1111-4111-8111-111111111111',
            ),
            [
                {
                    date: '2026-07-14',
                    startTime: '07:00',
                    endTime: '11:00',
                },
            ],
        );
    });

    it('accepts valid draft slots touching by boundary', () => {
        assert.deepEqual(
            validateBookableSlotDrafts([
                {
                    id: 'one',
                    date: '2026-07-06',
                    startTime: '08:00',
                    endTime: '09:30',
                    durationMinutes: '90',
                },
                {
                    id: 'two',
                    date: '2026-07-06',
                    startTime: '09:30',
                    endTime: '10:30',
                    durationMinutes: '60',
                },
            ]),
            { isValid: true, issues: [] },
        );
    });

    it('rejects overlapping draft slots on the same day', () => {
        const result = validateBookableSlotDrafts([
            {
                id: 'one',
                date: '2026-07-06',
                startTime: '08:00',
                endTime: '09:30',
                durationMinutes: '90',
            },
            {
                id: 'two',
                date: '2026-07-06',
                startTime: '09:00',
                endTime: '10:00',
                durationMinutes: '60',
            },
        ]);

        assert.equal(result.isValid, false);
        assert.deepEqual(result.issues, [
            {
                slotId: 'two',
                message:
                    'Slot 2026-07-06, 09:00-10:00 nachodzi na slot 2026-07-06, 08:00-09:30.',
            },
        ]);
    });

    it('rejects mismatched range and selected duration', () => {
        const result = validateBookableSlotDrafts([
            {
                id: 'one',
                date: '2026-07-06',
                startTime: '08 : 00',
                endTime: '09:30',
                durationMinutes: '60',
            },
        ]);

        assert.equal(result.isValid, false);
        assert.deepEqual(result.issues, [
            {
                slotId: 'one',
                message:
                    'Slot 2026-07-06, 08 : 00-09:30 trwa 90 min, ale wybrana długość to 60 min.',
            },
        ]);
    });

    it('rejects invalid dates and time ranges', () => {
        const result = validateBookableSlotDrafts([
            {
                id: 'one',
                date: '2026-13-99',
                startTime: '10:00',
                endTime: '09:00',
                durationMinutes: '60',
            },
            {
                id: 'two',
                date: '2026-06-23',
                startTime: '10:00',
                endTime: '09:00',
                durationMinutes: '60',
            },
        ]);

        assert.equal(result.isValid, false);
        assert.deepEqual(result.issues, [
            {
                slotId: 'one',
                message: 'Slot 2026-13-99, 10:00-09:00 ma niepoprawną datę.',
            },
            {
                slotId: 'two',
                message:
                    'Slot 2026-06-23, 10:00-09:00 musi kończyć się po godzinie rozpoczęcia.',
            },
        ]);
    });
});
