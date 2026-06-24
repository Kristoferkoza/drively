import type { KeyboardEvent } from 'react';

export const scheduleCalendarKeyboardScopeSelector =
    '[data-schedule-calendar-keyboard-scope="true"]';

export const scheduleCalendarKeyboardItemSelector =
    '[data-schedule-calendar-keyboard-item="true"]';

export const scheduleCalendarKeyboardFocusTargetSelector =
    '[data-schedule-calendar-keyboard-focus-target="true"]';

export type ScheduleCalendarKeyboardDirection =
    | 'up'
    | 'down'
    | 'left'
    | 'right'
    | 'first'
    | 'last';

export interface ScheduleCalendarKeyboardItemDescriptor {
    date: string;
    startMinutes: number;
}

const keyboardDirectionByKey: Partial<
    Record<string, ScheduleCalendarKeyboardDirection>
> = {
    ArrowUp: 'up',
    ArrowDown: 'down',
    ArrowLeft: 'left',
    ArrowRight: 'right',
    Home: 'first',
    End: 'last',
};

const compareByTimeThenIndex = (
    a: ScheduleCalendarKeyboardItemDescriptor & { index: number },
    b: ScheduleCalendarKeyboardItemDescriptor & { index: number },
): number => {
    if (a.startMinutes !== b.startMinutes) {
        return a.startMinutes - b.startMinutes;
    }

    return a.index - b.index;
};

const compareByDateThenTime = (
    a: ScheduleCalendarKeyboardItemDescriptor & { index: number },
    b: ScheduleCalendarKeyboardItemDescriptor & { index: number },
): number => {
    if (a.date !== b.date) return a.date.localeCompare(b.date);

    return compareByTimeThenIndex(a, b);
};

const compareByDistanceThenTime = (
    startMinutes: number,
    a: ScheduleCalendarKeyboardItemDescriptor & { index: number },
    b: ScheduleCalendarKeyboardItemDescriptor & { index: number },
): number => {
    const aDistance = Math.abs(a.startMinutes - startMinutes);
    const bDistance = Math.abs(b.startMinutes - startMinutes);

    if (aDistance !== bDistance) return aDistance - bDistance;

    return compareByTimeThenIndex(a, b);
};

const getItemsWithIndex = (
    items: readonly ScheduleCalendarKeyboardItemDescriptor[],
) =>
    items.map((item, index) => ({
        ...item,
        index,
    }));

const getDistinctDates = (
    items: readonly ScheduleCalendarKeyboardItemDescriptor[],
): string[] => Array.from(new Set(items.map((item) => item.date))).sort();

const getKeyboardItemDescriptors = (
    items: readonly HTMLElement[],
): ScheduleCalendarKeyboardItemDescriptor[] =>
    items
        .map((item) => ({
            date: item.dataset.scheduleCalendarDate ?? '',
            startMinutes: Number(item.dataset.scheduleCalendarStartMinutes),
        }))
        .filter(
            (item) => item.date.length > 0 && Number.isFinite(item.startMinutes),
        );

const focusKeyboardItem = (item: HTMLElement) => {
    const focusTarget = item.matches(scheduleCalendarKeyboardFocusTargetSelector)
        ? item
        : item.querySelector<HTMLElement>(
              scheduleCalendarKeyboardFocusTargetSelector,
          );

    const elementToFocus = focusTarget ?? item;

    elementToFocus.focus({ preventScroll: true });
    elementToFocus.scrollIntoView({ block: 'nearest', inline: 'nearest' });
};

/**
 * Resolves the next focus target for keyboard navigation inside a timeline.
 *
 * Arrow up/down stay in the same day and move by time. Arrow left/right move to
 * the closest time in the previous or next visible day. Home/End jump to the
 * first or last focusable item in the current day. When there is no active item,
 * navigation starts at the first or last available item in date order.
 */
export const getScheduleCalendarKeyboardTargetIndex = (
    items: readonly ScheduleCalendarKeyboardItemDescriptor[],
    currentIndex: number,
    direction: ScheduleCalendarKeyboardDirection,
): number | undefined => {
    if (items.length === 0) return undefined;

    const indexedItems = getItemsWithIndex(items);
    const currentItem = indexedItems[currentIndex];

    if (!currentItem) {
        if (direction === 'last') {
            return [...indexedItems].sort(compareByDateThenTime).at(-1)?.index;
        }

        return [...indexedItems].sort(compareByDateThenTime)[0]?.index;
    }

    const sameDayItems = indexedItems.filter(
        (item) => item.date === currentItem.date,
    );

    switch (direction) {
        case 'up':
            return sameDayItems
                .filter((item) => item.startMinutes < currentItem.startMinutes)
                .sort(compareByTimeThenIndex)
                .at(-1)?.index;
        case 'down':
            return sameDayItems
                .filter((item) => item.startMinutes > currentItem.startMinutes)
                .sort(compareByTimeThenIndex)[0]?.index;
        case 'first':
            return [...sameDayItems].sort(compareByTimeThenIndex)[0]?.index;
        case 'last':
            return [...sameDayItems].sort(compareByTimeThenIndex).at(-1)?.index;
        case 'left':
        case 'right': {
            const dates = getDistinctDates(items);
            const currentDateIndex = dates.indexOf(currentItem.date);
            const targetDate =
                direction === 'left'
                    ? dates[currentDateIndex - 1]
                    : dates[currentDateIndex + 1];

            if (!targetDate) return undefined;

            return indexedItems
                .filter((item) => item.date === targetDate)
                .sort((a, b) =>
                    compareByDistanceThenTime(
                        currentItem.startMinutes,
                        a,
                        b,
                    ),
                )[0]?.index;
        }
    }
};

/** Handles arrow-key focus movement from a calendar event or empty-slot trigger. */
export const handleScheduleCalendarKeyboardNavigation = <
    TElement extends HTMLElement,
>(
    event: KeyboardEvent<TElement>,
) => {
    const direction = keyboardDirectionByKey[event.key];
    if (!direction) return;

    const keyboardScope = event.currentTarget.closest<HTMLElement>(
        scheduleCalendarKeyboardScopeSelector,
    );
    if (!keyboardScope) return;

    const items = Array.from(
        keyboardScope.querySelectorAll<HTMLElement>(
            scheduleCalendarKeyboardItemSelector,
        ),
    );
    const descriptors = getKeyboardItemDescriptors(items);

    if (items.length !== descriptors.length) return;

    const currentItem = event.currentTarget.closest<HTMLElement>(
        scheduleCalendarKeyboardItemSelector,
    );
    const currentIndex = currentItem ? items.indexOf(currentItem) : -1;
    const targetIndex = getScheduleCalendarKeyboardTargetIndex(
        descriptors,
        currentIndex,
        direction,
    );

    if (targetIndex === undefined) return;

    event.preventDefault();
    focusKeyboardItem(items[targetIndex]);
};
