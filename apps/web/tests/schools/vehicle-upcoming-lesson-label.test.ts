import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import { formatUpcomingLessonLabel } from '@/app/(dashboard)/szkoly/[slug]/pojazdy/lib/upcoming-lesson-label';
import { formatHourMinute } from '@/lib/formatters/date';

describe('formatUpcomingLessonLabel', () => {
    it('shows the lesson hours without seconds, like every other lesson list', () => {
        assert.equal(
            formatUpcomingLessonLabel({
                uuid: 'lesson',
                date: new Date('2026-10-05T12:00:00Z'),
                startTime: '10:00:00',
                endTime: '11:30:00',
                studentName: 'Anna Kowalska',
            }),
            '05.10.2026, 10:00-11:30 (Anna Kowalska)',
        );
    });
});

describe('formatHourMinute', () => {
    it('drops the seconds the API sends and keeps a value that has none', () => {
        assert.equal(formatHourMinute('07:05:00'), '07:05');
        assert.equal(formatHourMinute('07:05'), '07:05');
    });
});

describe('the deactivation dialog heading of that list', () => {
    it('agrees in number with a single lesson', () => {
        // Literal path relative to the runner's cwd (`apps/web`).
        const dialog = readFileSync(
            'src/app/(dashboard)/szkoly/[slug]/pojazdy/components/DeactivateVehicleButton.tsx',
            'utf8',
        );

        assert.match(
            dialog,
            /one: `jest zaplanowana \$\{scheduledLessonsCount\} jazda\. Przypisz do niej`/,
        );
    });
});
