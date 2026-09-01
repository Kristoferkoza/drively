import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, it } from 'node:test';

import {
    getScheduleCalendarEventAccentClassName,
    getScheduleCalendarEventClassName,
    getScheduleCalendarEventCollisionIndicatorClassName,
    getScheduleCalendarEventCollisionStyle,
    getScheduleCalendarEventPlacementClassName,
} from '@/components/schedule-calendar/styles';
import type { ScheduleCalendarEvent } from '@/components/schedule-calendar/types';

const makeEvent = (
    overrides: Partial<ScheduleCalendarEvent>,
): ScheduleCalendarEvent => ({
    uuid: 'event-1',
    type: 'instructor_availability',
    date: '2026-07-06',
    startsAt: new Date('2026-07-06T08:00:00.000Z'),
    startTime: '08:00',
    endTime: '16:00',
    title: 'Grafik instruktora',
    tone: 'secondary',
    visualRole: 'event',
    ...overrides,
});

describe('schedule calendar styles', () => {
    it('uses quiet background colors for background overlays', () => {
        const className = getScheduleCalendarEventClassName(
            makeEvent({ visualRole: 'background-overlay' }),
        );

        assert.match(className, /bg-secondary\/10/);
        assert.doesNotMatch(className, /bg-navy-700/);
    });

    it('keeps availability backgrounds wider than concrete events', () => {
        const backgroundClassName = getScheduleCalendarEventPlacementClassName(
            makeEvent({ visualRole: 'background' }),
        );
        const overlayClassName = getScheduleCalendarEventPlacementClassName(
            makeEvent({ visualRole: 'background-overlay' }),
        );
        const foregroundClassName = getScheduleCalendarEventPlacementClassName(
            makeEvent({ visualRole: 'event' }),
        );

        assert.match(backgroundClassName, /left-0/);
        assert.match(backgroundClassName, /right-0/);
        assert.match(overlayClassName, /left-1/);
        assert.match(overlayClassName, /right-1/);
        assert.match(foregroundClassName, /left-2\.5/);
        assert.match(foregroundClassName, /right-2\.5/);
    });

    it('uses the foreground placement for legacy events without a visual role', () => {
        const className = getScheduleCalendarEventPlacementClassName(
            makeEvent({ visualRole: undefined }),
        );

        assert.match(className, /left-2\.5/);
        assert.match(className, /right-2\.5/);
    });

    it('keeps event kind chips visible at every width', () => {
        // `md:hidden 2xl:inline-flex` used to blank the label between 768 and
        // 1536 px, so on an ordinary laptop the kind of entry was carried by
        // colour alone (WCAG 2.2 SC 1.4.1).
        //
        // The rule used to live in a helper that took a mode and ignored it.
        // The class now sits in the component, so the guard reads the source:
        // there is nothing left to call.
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- Reads one file under `src`, joined from a literal, never from input.
        const source = readFileSync(
            join(
                process.cwd(),
                'src/components/schedule-calendar/components/ScheduleCalendarEventDisclosure.tsx',
            ),
            'utf8',
        );
        const kindLabelClasses = source.match(
            /'text-xxs inline-flex min-w-0 items-center opacity-70'/,
        );

        assert.ok(
            kindLabelClasses,
            'the kind label lost its unconditional inline-flex',
        );
        assert.doesNotMatch(source, /md:hidden/);
    });

    it('returns inline placement for colliding event columns', () => {
        const firstColumnStyle = getScheduleCalendarEventCollisionStyle({
            columnIndex: 0,
            columnCount: 2,
        });
        const secondColumnStyle = getScheduleCalendarEventCollisionStyle({
            columnIndex: 1,
            columnCount: 2,
        });

        assert.deepEqual(firstColumnStyle, {
            left: 'calc(0% + 0.375rem)',
            right: 'auto',
            width: 'calc(50% - 0.5rem)',
        });
        assert.deepEqual(secondColumnStyle, {
            left: 'calc(50% + 0.375rem)',
            right: 'auto',
            width: 'calc(50% - 0.5rem)',
        });
        assert.equal(
            getScheduleCalendarEventCollisionStyle({
                columnIndex: 0,
                columnCount: 1,
            }),
            undefined,
        );
    });

    it('carries the tone on the left border, not on an inset bar', () => {
        // An inset `::before` bar needed padding to clear it, so it cost a strip
        // of an already narrow column to draw the line the border draws anyway.
        const className = getScheduleCalendarEventAccentClassName(
            makeEvent({ tone: 'primary' }),
        );

        assert.match(className, /border-l-blue-600/);
        assert.doesNotMatch(className, /before:/);
    });

    it('returns compact collision indicator classes for crowded cards', () => {
        const className = getScheduleCalendarEventCollisionIndicatorClassName(
            makeEvent({ tone: 'primary' }),
        );

        assert.match(className, /bg-black\/25/);
        assert.match(className, /text-white/);
    });

    it('keeps the sticky day header opaque', () => {
        // The header used to read
        // `cn('bg-card ...', isSelected && 'bg-blue-600/10')`. twMerge treats
        // two bg-* utilities as a conflict and keeps only the last one, so the
        // selected column's header lost its background entirely and events
        // scrolled visibly through it. One ternary keeps the two backgrounds
        // mutually exclusive, so neither can drop the other.
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- Reads one file under `src`, joined from a literal, never from input.
        const source = readFileSync(
            join(
                process.cwd(),
                'src/components/schedule-calendar/components/ScheduleCalendarDayColumn.tsx',
            ),
            'utf8',
        );
        const normalized = source.replace(/\s+/g, ' ');

        assert.match(
            normalized,
            /isSelected \? 'bg-surface-selected border-blue-600\/20' : 'bg-card'/,
        );

        // The class only paints if the token exists: the Tailwind namespace is
        // zeroed, so an unknown name silently means no background at all.
        // eslint-disable-next-line security/detect-non-literal-fs-filename -- Reads one file under `src`, joined from a literal, never from input.
        const theme = readFileSync(
            join(process.cwd(), 'src/app/globals.css'),
            'utf8',
        );

        assert.match(theme, /--color-surface-selected:/);
    });
});
