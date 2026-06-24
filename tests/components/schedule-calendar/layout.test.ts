import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getScheduleCalendarEventCollisionLayouts } from '@/components/schedule-calendar/layout';
import type { ScheduleCalendarEvent } from '@/components/schedule-calendar/types';

const makeEvent = (
    uuid: string,
    startTime: string,
    endTime: string,
    overrides: Partial<ScheduleCalendarEvent> = {},
): ScheduleCalendarEvent => ({
    uuid,
    type: 'lesson',
    date: '2026-07-06',
    startsAt: new Date(`2026-07-06T${startTime}:00.000Z`),
    startTime,
    endTime,
    title: uuid,
    tone: 'primary',
    visualRole: 'event',
    ...overrides,
});

const getLayoutByUuid = (
    layouts: ReturnType<typeof getScheduleCalendarEventCollisionLayouts>,
    uuid: string,
) => {
    const layout = layouts.find((candidate) => candidate.event.uuid === uuid);

    assert.ok(layout);

    return layout;
};

describe('schedule calendar collision layout', () => {
    it('keeps back-to-back events full width', () => {
        const layouts = getScheduleCalendarEventCollisionLayouts([
            makeEvent('first', '08:00', '09:00'),
            makeEvent('second', '09:00', '10:00'),
        ]);

        assert.equal(getLayoutByUuid(layouts, 'first').columnCount, 1);
        assert.equal(getLayoutByUuid(layouts, 'second').columnCount, 1);
    });

    it('splits overlapping foreground events into columns', () => {
        const layouts = getScheduleCalendarEventCollisionLayouts([
            makeEvent('first', '08:00', '10:00'),
            makeEvent('second', '08:30', '09:30'),
        ]);

        assert.deepEqual(
            layouts.map((layout) => ({
                uuid: layout.event.uuid,
                columnIndex: layout.columnIndex,
                columnCount: layout.columnCount,
                isColliding: layout.isColliding,
            })),
            [
                {
                    uuid: 'first',
                    columnIndex: 0,
                    columnCount: 2,
                    isColliding: true,
                },
                {
                    uuid: 'second',
                    columnIndex: 1,
                    columnCount: 2,
                    isColliding: true,
                },
            ],
        );
    });

    it('reuses collision columns when events do not overlap inside one group', () => {
        const layouts = getScheduleCalendarEventCollisionLayouts([
            makeEvent('long', '08:00', '11:00'),
            makeEvent('early', '08:30', '09:00'),
            makeEvent('late', '09:00', '10:00'),
        ]);

        assert.equal(getLayoutByUuid(layouts, 'long').columnIndex, 0);
        assert.equal(getLayoutByUuid(layouts, 'early').columnIndex, 1);
        assert.equal(getLayoutByUuid(layouts, 'late').columnIndex, 1);
        assert.equal(getLayoutByUuid(layouts, 'late').columnCount, 2);
    });

    it('does not split availability background layers', () => {
        const layouts = getScheduleCalendarEventCollisionLayouts([
            makeEvent('background', '08:00', '16:00', {
                visualRole: 'background',
            }),
            makeEvent('lesson', '09:00', '10:00'),
        ]);

        assert.equal(getLayoutByUuid(layouts, 'background').columnCount, 1);
        assert.equal(getLayoutByUuid(layouts, 'lesson').columnCount, 1);
    });
});
