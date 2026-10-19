import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    canAddCalendarEntry,
    getCalendarEntryDialogDescription,
    getCalendarInstructorName,
    getCalendarInstructorPreferredLessonDuration,
    getLessonSchedulingOptionsForCalendarInstructor,
    getSchoolWorkingHoursHref,
    hasCalendarLessonProposalOptions,
} from '@/app/(dashboard)/szkoly/[slug]/calendar/components/calendar-instructor-context';
import type { SchoolCalendarInstructor } from '@/app/(dashboard)/szkoly/[slug]/lib/schemas/calendar';
import type { LessonSchedulingOptions } from '@/lib/lesson/schemas';

const instructorUuid = '00000000-0000-4000-8000-000000000001';
const otherInstructorUuid = '00000000-0000-4000-8000-000000000002';

const instructors: SchoolCalendarInstructor[] = [
    {
        uuid: instructorUuid,
        name: 'Adam Instruktor',
        email: 'adam@example.com',
        categories: ['B'],
        preferredLessonDurationMinutes: 120,
        isCurrentUser: true,
        canManageSlots: true,
    },
    {
        uuid: otherInstructorUuid,
        name: 'Ewa Instruktor',
        email: 'ewa@example.com',
        categories: ['B'],
        preferredLessonDurationMinutes: 60,
        isCurrentUser: false,
        canManageSlots: false,
    },
];

const options: LessonSchedulingOptions = {
    students: [
        {
            uuid: '00000000-0000-4000-8000-000000000101',
            name: 'Jan Kursant',
            email: 'jan@example.com',
            category: 'B',
            startedAt: new Date('2026-01-10'),
            overdueInstallmentAmount: 0,
            accountActivated: true,
        },
    ],
    drivingHourBalances: [],
    instructors: instructors.map((instructor) => ({
        uuid: instructor.uuid,
        name: instructor.name,
        email: instructor.email,
        categories: ['B'],
    })),
    vehicles: [
        {
            uuid: '00000000-0000-4000-8000-000000000201',
            name: 'Toyota Yaris',
            category: 'B',
            inspectionValidUntil: null,
            inspectionExpired: false,
            insuranceValidUntil: null,
            insuranceExpired: false,
        },
    ],
};

describe('calendar instructor context', () => {
    it('returns the selected calendar instructor name', () => {
        assert.equal(
            getCalendarInstructorName(instructors, otherInstructorUuid),
            'Ewa Instruktor',
        );
    });

    it('returns the selected instructor preferred lesson duration', () => {
        assert.equal(
            getCalendarInstructorPreferredLessonDuration(
                instructors,
                otherInstructorUuid,
            ),
            '60',
        );
    });

    it('falls back to the default generator duration without instructor context', () => {
        assert.equal(
            getCalendarInstructorPreferredLessonDuration(instructors),
            '90',
        );
    });

    it('locks lesson scheduling options to the calendar instructor', () => {
        const lockedOptions = getLessonSchedulingOptionsForCalendarInstructor(
            options,
            instructorUuid,
        );

        assert.equal(lockedOptions?.instructors.length, 1);
        assert.equal(lockedOptions?.instructors[0]?.uuid, instructorUuid);
    });

    it('keeps lesson scheduling options unchanged without selected instructor', () => {
        assert.equal(
            getLessonSchedulingOptionsForCalendarInstructor(options),
            options,
        );
    });

    it('requires an instructor after locking proposal options', () => {
        const lockedOptions = getLessonSchedulingOptionsForCalendarInstructor(
            options,
            '00000000-0000-4000-8000-000000000099',
        );

        assert.equal(hasCalendarLessonProposalOptions(lockedOptions), false);
    });

    it('offers nothing to add without the slot permission or a proposal to make', () => {
        assert.equal(
            canAddCalendarEntry({
                canManageBookableSlots: false,
                lessonSchedulingOptions: null,
                selectedInstructorUuid: instructorUuid,
            }),
            false,
        );
        assert.equal(
            canAddCalendarEntry({
                canManageBookableSlots: false,
                lessonSchedulingOptions: { ...options, vehicles: [] },
                selectedInstructorUuid: instructorUuid,
            }),
            false,
        );
    });

    it('offers adding with the slot permission or a proposal to make', () => {
        assert.equal(
            canAddCalendarEntry({
                canManageBookableSlots: true,
                lessonSchedulingOptions: null,
            }),
            true,
        );
        assert.equal(
            canAddCalendarEntry({
                canManageBookableSlots: false,
                lessonSchedulingOptions: options,
                selectedInstructorUuid: instructorUuid,
            }),
            true,
        );
    });
});

describe('getSchoolWorkingHoursHref', () => {
    const schoolEntry = {
        type: 'availability_segment',
        instructorUuid: null,
    } as const;

    it('links a school entry to the working hours for a manager', () => {
        assert.equal(
            getSchoolWorkingHoursHref(schoolEntry, {
                schoolSlug: 'osk-testowa',
                canManageSchoolAvailability: true,
            }),
            '/szkoly/osk-testowa/szkola/godziny-pracy',
        );
    });

    it('offers no link without availability management', () => {
        assert.equal(
            getSchoolWorkingHoursHref(schoolEntry, {
                schoolSlug: 'osk-testowa',
                canManageSchoolAvailability: false,
            }),
            null,
        );
    });

    it('leaves lesson and instructor entries without the link', () => {
        const access = {
            schoolSlug: 'osk-testowa',
            canManageSchoolAvailability: true,
        };

        assert.equal(
            getSchoolWorkingHoursHref(
                { type: 'lesson', instructorUuid },
                access,
            ),
            null,
        );
        assert.equal(
            getSchoolWorkingHoursHref(
                { type: 'availability_segment', instructorUuid },
                access,
            ),
            null,
        );
    });
});

describe('the add-entry dialog description', () => {
    it('offers both choices when slots and proposals are open', () => {
        const text = getCalendarEntryDialogDescription({
            canManageBookableSlots: true,
            canProposeLesson: true,
        });
        assert.match(text, /wolny termin/);
        assert.match(text, /propozycj/);
    });

    it('names only the slot when no proposal can be made', () => {
        const text = getCalendarEntryDialogDescription({
            canManageBookableSlots: true,
            canProposeLesson: false,
        });
        assert.match(text, /wolny termin/);
        assert.doesNotMatch(text, /propozycj/);
    });

    it('names only the proposal without the slot permission', () => {
        const text = getCalendarEntryDialogDescription({
            canManageBookableSlots: false,
            canProposeLesson: true,
        });
        assert.match(text, /propozycj/);
        assert.doesNotMatch(text, /wolny termin/);
    });
});
