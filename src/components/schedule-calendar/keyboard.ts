import type { KeyboardEvent } from 'react';

export const scheduleCalendarKeyboardScopeSelector =
    '[data-schedule-calendar-keyboard-scope="true"]';

export const scheduleCalendarKeyboardItemSelector =
    '[data-schedule-calendar-keyboard-item="true"]';

export const scheduleCalendarKeyboardFocusTargetSelector =
    '[data-schedule-calendar-keyboard-focus-target="true"]';

export const scheduleCalendarCreateShortcutItemSelector =
    '[data-schedule-calendar-create-shortcut-item="true"]';

export const scheduleCalendarCreateShortcutTargetSelector =
    '[data-schedule-calendar-create-shortcut-target="true"]';

export const scheduleCalendarCreateShortcutAriaKey = 'Alt+N';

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

const getKeyboardDirection = (
    key: string,
): ScheduleCalendarKeyboardDirection | undefined => {
    switch (key) {
        case 'ArrowUp':
            return 'up';
        case 'ArrowDown':
            return 'down';
        case 'ArrowLeft':
            return 'left';
        case 'ArrowRight':
            return 'right';
        case 'Home':
            return 'first';
        case 'End':
            return 'last';
        default:
            return undefined;
    }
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

const getKeyboardEventTarget = <TElement extends HTMLElement>(
    event: KeyboardEvent<TElement>,
): HTMLElement => {
    return event.target instanceof HTMLElement
        ? event.target
        : event.currentTarget;
};

const getKeyboardScope = <TElement extends HTMLElement>(
    event: KeyboardEvent<TElement>,
): HTMLElement | null => {
    const eventTarget = getKeyboardEventTarget(event);

    return (
        eventTarget.closest<HTMLElement>(scheduleCalendarKeyboardScopeSelector) ??
        event.currentTarget.closest<HTMLElement>(
            scheduleCalendarKeyboardScopeSelector,
        )
    );
};

const getKeyboardReferenceDescriptor = (
    element: HTMLElement | null,
): ScheduleCalendarKeyboardItemDescriptor | undefined => {
    if (!element) return undefined;

    return getKeyboardItemDescriptors([element]).at(0);
};

const getDefaultCreateShortcutReference = (
    keyboardScope: HTMLElement,
): ScheduleCalendarKeyboardItemDescriptor | undefined => {
    const {
        scheduleCalendarShortcutDate: date,
        scheduleCalendarShortcutStartMinutes,
    } = keyboardScope.dataset;
    const startMinutes = Number(scheduleCalendarShortcutStartMinutes);

    if (!date || !Number.isFinite(startMinutes)) return undefined;

    return { date, startMinutes };
};

const isCreateShortcutKey = <TElement extends HTMLElement>(
    event: KeyboardEvent<TElement>,
): boolean => {
    return (
        event.key.toLowerCase() === 'n' &&
        !event.ctrlKey &&
        event.altKey &&
        !event.metaKey &&
        !event.shiftKey
    );
};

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
 * Resolves the next create target for Alt+N.
 *
 * The shortcut prefers the next free slot in the same day at or after the
 * reference time. If that is not available, it falls forward through later days
 * before finally falling back to the closest earlier slot. This lets keyboard
 * users press Alt+N from the timeline shell or a focused event without tabbing
 * through every half-hour plus button.
 */
export const getScheduleCalendarCreateShortcutTargetIndex = (
    slots: readonly ScheduleCalendarKeyboardItemDescriptor[],
    reference?: ScheduleCalendarKeyboardItemDescriptor,
): number | undefined => {
    if (slots.length === 0) return undefined;

    const indexedSlots = getItemsWithIndex(slots).sort(compareByDateThenTime);
    if (!reference) return indexedSlots.at(0)?.index;

    const sameDayFutureSlot = indexedSlots
        .filter(
            (slot) =>
                slot.date === reference.date &&
                slot.startMinutes >= reference.startMinutes,
        )
        .sort(compareByTimeThenIndex)
        .at(0);
    if (sameDayFutureSlot) return sameDayFutureSlot.index;

    const laterSlot = indexedSlots.find((slot) => slot.date > reference.date);
    if (laterSlot) return laterSlot.index;

    const sameDayPastSlot = indexedSlots
        .filter(
            (slot) =>
                slot.date === reference.date &&
                slot.startMinutes < reference.startMinutes,
        )
        .sort(compareByTimeThenIndex)
        .at(-1);
    if (sameDayPastSlot) return sameDayPastSlot.index;

    return indexedSlots
        .filter((slot) => slot.date < reference.date)
        .sort(compareByDateThenTime)
        .at(-1)?.index;
};

/** Opens the nearest empty-slot action from a keyboard shortcut context. */
export const openScheduleCalendarCreateShortcut = (
    keyboardScope: HTMLElement,
    referenceElement?: HTMLElement | null,
): boolean => {
    const shortcutItems = Array.from(
        keyboardScope.querySelectorAll<HTMLElement>(
            scheduleCalendarCreateShortcutItemSelector,
        ),
    );
    const descriptors = getKeyboardItemDescriptors(shortcutItems);

    if (shortcutItems.length !== descriptors.length) return false;

    const activeReferenceElement =
        referenceElement?.closest<HTMLElement>(
            scheduleCalendarKeyboardItemSelector,
        ) ??
        referenceElement?.closest<HTMLElement>(
            scheduleCalendarCreateShortcutItemSelector,
        );
    const reference =
        getKeyboardReferenceDescriptor(activeReferenceElement ?? null) ??
        getDefaultCreateShortcutReference(keyboardScope);
    const targetIndex = getScheduleCalendarCreateShortcutTargetIndex(
        descriptors,
        reference,
    );

    if (targetIndex === undefined) return false;

    const shortcutTarget = shortcutItems
        .at(targetIndex)
        ?.querySelector<HTMLElement>(
            scheduleCalendarCreateShortcutTargetSelector,
        );
    if (!shortcutTarget) return false;

    shortcutTarget.click();

    return true;
};

/** Opens the nearest empty-slot action when a calendar element receives Alt+N. */
export const handleScheduleCalendarCreateShortcut = <
    TElement extends HTMLElement,
>(
    event: KeyboardEvent<TElement>,
): boolean => {
    if (event.defaultPrevented || !isCreateShortcutKey(event)) return false;

    const keyboardScope = getKeyboardScope(event);
    if (!keyboardScope) return false;

    event.preventDefault();

    openScheduleCalendarCreateShortcut(
        keyboardScope,
        getKeyboardEventTarget(event),
    );

    return true;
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
    const currentItem =
        currentIndex >= 0 ? indexedItems.at(currentIndex) : undefined;

    if (!currentItem) {
        if (direction === 'last') {
            return [...indexedItems].sort(compareByDateThenTime).at(-1)?.index;
        }

        return [...indexedItems].sort(compareByDateThenTime).at(0)?.index;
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
                .sort(compareByTimeThenIndex)
                .at(0)?.index;
        case 'first':
            return [...sameDayItems].sort(compareByTimeThenIndex).at(0)?.index;
        case 'last':
            return [...sameDayItems].sort(compareByTimeThenIndex).at(-1)?.index;
        case 'left':
        case 'right': {
            const dates = getDistinctDates(items);
            const currentDateIndex = dates.indexOf(currentItem.date);
            const targetDateIndex =
                direction === 'left'
                    ? currentDateIndex - 1
                    : currentDateIndex + 1;
            if (targetDateIndex < 0 || targetDateIndex >= dates.length) {
                return undefined;
            }

            const targetDate = dates.at(targetDateIndex);
            if (!targetDate) return undefined;

            return indexedItems
                .filter((item) => item.date === targetDate)
                .sort((a, b) =>
                    compareByDistanceThenTime(
                        currentItem.startMinutes,
                        a,
                        b,
                    ),
                )
                .at(0)?.index;
        }
    }
};

/** Handles arrow-key focus movement from a calendar event or the timeline shell. */
export const handleScheduleCalendarKeyboardNavigation = <
    TElement extends HTMLElement,
>(
    event: KeyboardEvent<TElement>,
) => {
    if (event.defaultPrevented) return;

    const direction = getKeyboardDirection(event.key);
    if (!direction) return;

    const keyboardScope = getKeyboardScope(event);
    if (!keyboardScope) return;

    const items = Array.from(
        keyboardScope.querySelectorAll<HTMLElement>(
            scheduleCalendarKeyboardItemSelector,
        ),
    );
    const descriptors = getKeyboardItemDescriptors(items);

    if (items.length !== descriptors.length) return;

    const eventTarget = getKeyboardEventTarget(event);
    const currentItem = eventTarget.closest<HTMLElement>(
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
    const targetItem = items.at(targetIndex);
    if (!targetItem) return;

    focusKeyboardItem(targetItem);
};
