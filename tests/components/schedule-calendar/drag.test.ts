import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import {
    SCHEDULE_CALENDAR_MIN_DURATION_MINUTES,
    SCHEDULE_CALENDAR_PX_PER_MINUTE,
    SCHEDULE_CALENDAR_SNAP_MINUTES,
    buildMoveDraft,
    buildResizeDraft,
    isScheduleCalendarEventEditable,
    pixelsToMinutes,
    snapMinutes,
} from '../../../src/components/schedule-calendar/drag';
import type { ScheduleCalendarEvent } from '../../../src/components/schedule-calendar/types';

const baseEvent: ScheduleCalendarEvent = {
    uuid: 'l1',
    type: 'lesson',
    date: '2026-07-01',
    startsAt: new Date('2026-07-01T09:00:00'),
    startTime: '09:00',
    endTime: '10:00',
    title: 'Jan Kowalski',
    tone: 'primary',
    status: 'scheduled',
    manageable: true,
};

test('constants are 30 / 30 / 1.2', () => {
    assert.equal(SCHEDULE_CALENDAR_SNAP_MINUTES, 30);
    assert.equal(SCHEDULE_CALENDAR_MIN_DURATION_MINUTES, 30);
    assert.equal(SCHEDULE_CALENDAR_PX_PER_MINUTE, 1.2);
});

test('pixelsToMinutes converts using px-per-minute', () => {
    assert.equal(pixelsToMinutes(72), 60); // one hour row
    assert.equal(pixelsToMinutes(-36), -30);
});

test('snapMinutes rounds to the nearest 30', () => {
    assert.equal(snapMinutes(44), 30);
    assert.equal(snapMinutes(46), 60);
    assert.equal(snapMinutes(-46), -60);
});

test('isScheduleCalendarEventEditable: manageable scheduled/proposed only', () => {
    assert.equal(isScheduleCalendarEventEditable(baseEvent), true);
    assert.equal(
        isScheduleCalendarEventEditable({ ...baseEvent, status: 'proposed' }),
        true,
    );
    assert.equal(
        isScheduleCalendarEventEditable({ ...baseEvent, status: 'completed' }),
        false,
    );
    assert.equal(
        isScheduleCalendarEventEditable({ ...baseEvent, manageable: false }),
        false,
    );
});

test('buildMoveDraft shifts both ends by snapped delta, clamped to the day', () => {
    const draft = buildMoveDraft(baseEvent, 90);
    // 90px / 1.2 = 75min → snap to nearest 30 = 90min shift
    assert.equal(draft.mode, 'move');
    assert.equal(draft.newStartTime, '10:30');
    assert.equal(draft.newEndTime, '11:30');
});

test('buildMoveDraft clamps so the end never reaches 24:00 (backend rejects it)', () => {
    const lateEvent = {
        ...baseEvent,
        startTime: '23:00',
        endTime: '23:30',
    };
    const draft = buildMoveDraft(lateEvent, 360); // huge positive delta would overflow
    assert.equal(draft.newStartTime, '23:00');
    assert.equal(draft.newEndTime, '23:30');
});

test('buildResizeDraft end-edge enforces 30min minimum', () => {
    const draft = buildResizeDraft(baseEvent, 'end', -120); // shrink past start
    assert.equal(draft.mode, 'resize');
    assert.equal(draft.newStartTime, '09:00');
    assert.equal(draft.newEndTime, '09:30');
});

test('buildResizeDraft start-edge enforces 30min minimum', () => {
    const draft = buildResizeDraft(baseEvent, 'start', 120); // drag start down past end
    assert.equal(draft.newStartTime, '09:30');
    assert.equal(draft.newEndTime, '10:00');
});

test('buildResizeDraft end-edge never emits 24:00 with huge delta', () => {
    const draft = buildResizeDraft(baseEvent, 'end', 100000); // enormous downward delta
    assert.equal(draft.newEndTime, '23:30');
    assert.notEqual(draft.newEndTime, '24:00');
});

test('buildMoveDraft with huge positive delta on late event never emits 24:00', () => {
    const lateEvent = {
        ...baseEvent,
        startTime: '22:30',
        endTime: '23:00',
    };
    const draft = buildMoveDraft(lateEvent, 100000); // enormous positive delta
    assert.notEqual(draft.newEndTime, '24:00');
    assert.equal(draft.newEndTime, '23:30');
});
