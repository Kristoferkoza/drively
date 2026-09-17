import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { rawCourseReadinessSchema } from '@/lib/course-readiness/schemas';
import {
    getReadinessItemStatusLabel,
    getReadinessItemStatusVariant,
} from '@/lib/status/readiness';

// QA-DESIGN-042: the "Obecność na zajęciach teoretycznych" item used to read
// "Niewymagane" whenever the school had recorded zero theory classes, the
// same label a genuinely inapplicable requirement (e.g. guardian consent for
// an adult learner) gets elsewhere on the same checklist. NO_DATA is the
// third state that separates "the school has not recorded anything yet"
// from "this does not apply here".

const buildReadinessPayload = (theoryAttendanceStatus: string) => ({
    status: 'IN_PROGRESS',
    badgeLabel: 'W trakcie',
    theoryExamReady: false,
    practicalExamReady: false,
    guardianConsentRequired: false,
    psychologicalCertificateRequired: false,
    pkkNumber: '',
    notes: '',
    updatedAt: null,
    items: [
        {
            key: 'theoryAttendance',
            label: 'Obecność na zajęciach teoretycznych',
            description:
                'Szkoła nie odnotowała jeszcze obecności na zajęciach teoretycznych.',
            status: theoryAttendanceStatus,
            required: false,
            automatic: true,
        },
    ],
    documents: [],
    manual: {
        pkkNumber: '',
        pkkCompleted: false,
        pkkDownloadedAt: null,
        pkkReturnedAt: null,
        medicalCertificateCompleted: false,
        medicalCertificateValidUntil: null,
        guardianConsentCompleted: false,
        psychologicalCertificateCompleted: false,
        theoryCompleted: false,
        theoryPassedInWord: false,
        firstAidCompleted: false,
        internalExamRequired: false,
        internalTheoryExamPassed: false,
        internalPracticalExamPassed: false,
    },
});

describe('course readiness item status accepts the NO_DATA state', () => {
    it('parses NO_DATA as a valid item status', () => {
        const parsed = rawCourseReadinessSchema.safeParse(
            buildReadinessPayload('NO_DATA'),
        );

        assert.equal(parsed.success, true);
        if (!parsed.success) return;
        assert.equal(parsed.data.items[0].status, 'NO_DATA');
    });

    it('still rejects a status value outside the closed enum', () => {
        const parsed = rawCourseReadinessSchema.safeParse(
            buildReadinessPayload('SOMETHING_ELSE'),
        );

        assert.equal(parsed.success, false);
    });
});

describe('NO_DATA reads distinctly from a genuine NOT_REQUIRED', () => {
    it('gives NO_DATA its own label instead of reusing "Niewymagane"', () => {
        assert.equal(
            getReadinessItemStatusLabel('NO_DATA'),
            'Brak danych ze szkoły',
        );
        assert.notEqual(
            getReadinessItemStatusLabel('NO_DATA'),
            getReadinessItemStatusLabel('NOT_REQUIRED'),
        );
    });

    it('gives NO_DATA a different badge tone than NOT_REQUIRED', () => {
        assert.notEqual(
            getReadinessItemStatusVariant('NO_DATA'),
            getReadinessItemStatusVariant('NOT_REQUIRED'),
        );
    });
});

describe('ReadinessStatusIcon renders a distinct glyph for NO_DATA', () => {
    const iconSource = readFileSync(
        'src/components/course-readiness/readiness-card/ReadinessStatusIcon.tsx',
        'utf8',
    );

    it('has a dedicated NO_DATA branch, not a fallthrough to NOT_REQUIRED or MISSING', () => {
        const match = iconSource.match(
            /case 'NO_DATA':([\s\S]*?)(?=\n\s*(?:case |default:))/,
        );

        assert.ok(match, "expected a `case 'NO_DATA'` branch");
        const [, branchBody] = match;
        // In a switch a fallthrough is a case with no return of its own.
        assert.match(branchBody, /return/);
        // The dashed-circle glyph belongs to NOT_REQUIRED and the X-circle to
        // MISSING; NO_DATA must render neither, that is the whole point of a
        // third state.
        assert.doesNotMatch(branchBody, /CircleDashed|XCircle/);
        assert.match(branchBody, /HelpCircle/);
    });
});
