import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    formatCancellationPolicyLine,
    formatCourseTitle,
} from '@/app/(dashboard)/moje-kursy/lib/utils';

// Literal paths relative to the runner's cwd (`apps/web`).
const reserveSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/calendar/StudentSlotReserveAction.tsx',
    'utf8',
);
const proposalSource = readFileSync(
    'src/app/(dashboard)/moje-kursy/components/ProposalResponseForm.tsx',
    'utf8',
);

describe('the learner booking and confirmation dialogs', () => {
    it('name the learner calendar and what is forfeited after the school deadline', () => {
        for (const source of [reserveSource, proposalSource]) {
            assert.match(source, /Twojego kalendarza/);
            assert.match(source, /godziny tej jazdy przepadają/);
            assert.doesNotMatch(source, /twojego kalendarza|twoją odpowiedź/);
        }
        // The reserve dialog states the school's hours from the calendar payload.
        assert.match(
            reserveSource,
            /formatCancellationPolicyLine\(policyHours\)/,
        );
    });

    it('states the cancellation window in hours, or up to the start', () => {
        assert.equal(
            formatCancellationPolicyLine(24),
            'Możesz odwołać lub przełożyć jazdę najpóźniej 24 godz. przed startem.',
        );
        assert.equal(
            formatCancellationPolicyLine(0),
            'Możesz odwołać lub przełożyć jazdę do jej startu.',
        );
    });
});

describe('the course title', () => {
    it('does not lead with "Kurs" when the offer is named "Kurs B programowy"', () => {
        assert.equal(
            formatCourseTitle({
                category: 'B',
                courseLabel: 'Kurs B programowy',
            }),
            'Kat. B - Kurs B programowy',
        );
    });
});
