import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

// Literal paths relative to the runner's cwd (`apps/web`).
const keyboardSource = readFileSync(
    'src/components/schedule-calendar/keyboard.ts',
    'utf8',
);
const timelineSource = readFileSync(
    'src/components/schedule-calendar/components/ScheduleCalendarTimeline.tsx',
    'utf8',
);
const mobileDaySource = readFileSync(
    'src/components/schedule-calendar/components/ScheduleCalendarMobileDayView.tsx',
    'utf8',
);
const desktopWeekSource = readFileSync(
    'src/components/schedule-calendar/components/ScheduleCalendarDesktopWeekView.tsx',
    'utf8',
);
const disclosureSource = readFileSync(
    'src/components/schedule-calendar/components/ScheduleCalendarEventDisclosure.tsx',
    'utf8',
);
const calendarSource = readFileSync(
    'src/components/schedule-calendar/ScheduleCalendar.tsx',
    'utf8',
);

describe('schedule calendar create shortcut', () => {
    it('is offered only by a view with an add action', () => {
        for (const view of [mobileDaySource, desktopWeekSource]) {
            assert.match(
                view,
                /canCreate=\{Boolean\(renderEmptySlotAction\)\}/,
            );
        }
    });

    it('is neither shown nor announced without one', () => {
        assert.match(timelineSource, /\{canCreate && \(\s*<span/);
        assert.match(
            timelineSource,
            /canCreate\s*\?\s*scheduleCalendarCreateShortcutAriaKey\s*:\s*undefined/,
        );
        assert.match(timelineSource, /\{canCreate &&\s*'Po przejściu fokusem/);
        assert.match(
            disclosureSource,
            /canCreate\s*\?\s*scheduleCalendarCreateShortcutAriaKey\s*:\s*undefined/,
        );
    });

    it('is not handled without one, so Alt+N stays with the browser', () => {
        const handler = keyboardSource.slice(
            keyboardSource.indexOf(
                'export const handleScheduleCalendarCreateShortcut',
            ),
        );
        const guard = handler.indexOf('scheduleCalendarCanCreate !== ');
        const preventDefault = handler.indexOf('event.preventDefault()');

        assert.ok(guard > 0 && guard < preventDefault);
        assert.match(
            timelineSource,
            /data-schedule-calendar-can-create=\{canCreate\}/,
        );
    });
});

describe('schedule calendar with every type hidden', () => {
    it('keeps the grid in place: the legend row and the space under the day timeline say it', () => {
        const legendAt = calendarSource.indexOf('<ScheduleCalendarLegend');
        const dayViewAt = calendarSource.indexOf(
            '<ScheduleCalendarMobileDayView',
        );
        const betweenLegendAndGrid = calendarSource.slice(
            calendarSource.indexOf('/>', legendAt),
            dayViewAt,
        );

        assert.ok(legendAt > 0 && dayViewAt > legendAt);
        assert.doesNotMatch(betweenLegendAndGrid, /<[A-Z]/);
        assert.ok(
            mobileDaySource.indexOf('</ScheduleCalendarTimeline>') <
                mobileDaySource.indexOf('Wpisy są ukryte przez legendę'),
        );
    });
});
