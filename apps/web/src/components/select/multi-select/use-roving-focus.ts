'use client';

import { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';

interface RovingFocusItem {
    value: string;
    disabled?: boolean;
}

interface UseRovingFocusProps<T extends RovingFocusItem> {
    items: T[];
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSelect?: (item: T) => void;
}

export const useRovingFocus = <T extends RovingFocusItem>({
    items,
    open,
    onOpenChange,
    onSelect,
}: UseRovingFocusProps<T>) => {
    const itemRefsMap = useRef(new Map<number, HTMLElement | null>());

    // Get indices of all enabled items
    const enabledIndices = useMemo(
        () =>
            items
                .map((item, idx) => (!item.disabled ? idx : null))
                .filter((idx): idx is number => idx !== null),
        [items],
    );

    const focusScopeKey = `${open ? 'open' : 'closed'}:${enabledIndices.join(
        ',',
    )}`;
    const [focusedState, setFocusedState] = useState({
        scopeKey: focusScopeKey,
        index: open ? (enabledIndices[0] ?? -1) : -1,
    });
    const focusedIndex =
        focusedState.scopeKey === focusScopeKey
            ? focusedState.index
            : open
              ? (enabledIndices[0] ?? -1)
              : -1;
    const setFocusedIndex = useCallback(
        (index: number) => {
            setFocusedState({ scopeKey: focusScopeKey, index });
        },
        [focusScopeKey],
    );

    // Focus element when index changes
    useLayoutEffect(() => {
        if (focusedIndex >= 0 && focusedIndex < itemRefsMap.current.size) {
            itemRefsMap.current.get(focusedIndex)?.focus();
        }
    }, [focusedIndex]);

    const handleContainerKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (!open) return;

            if (e.key === 'Tab') {
                e.preventDefault();
                return;
            }

            const [firstEnabled] = enabledIndices;
            if (firstEnabled === undefined) return;
            const currentEnabledIndex = enabledIndices.indexOf(focusedIndex);
            const lastEnabledIndex = enabledIndices.length - 1;

            switch (e.key) {
                case 'ArrowDown':
                    e.preventDefault();

                    if (focusedIndex === -1) {
                        // Move to first
                        setFocusedIndex(firstEnabled);
                    } else if (currentEnabledIndex < lastEnabledIndex) {
                        // Move to next
                        const next = enabledIndices[currentEnabledIndex + 1];
                        if (next !== undefined) setFocusedIndex(next);
                    }
                    break;

                case 'ArrowUp':
                    e.preventDefault();

                    if (focusedIndex === -1) {
                        // Move to first
                        setFocusedIndex(firstEnabled);
                    } else if (currentEnabledIndex > 0) {
                        // Move to prev
                        const prev = enabledIndices[currentEnabledIndex - 1];
                        if (prev !== undefined) setFocusedIndex(prev);
                    }
                    break;

                case 'Home':
                    e.preventDefault();
                    setFocusedIndex(firstEnabled);
                    break;

                case 'End':
                    e.preventDefault();
                    const last = enabledIndices.at(lastEnabledIndex);
                    if (last !== undefined) setFocusedIndex(last);
                    break;

                case ' ':
                case 'Enter':
                    e.preventDefault();
                    if (focusedIndex >= 0 && focusedIndex < items.length) {
                        const item = items.at(focusedIndex);
                        if (item && !item.disabled) {
                            onSelect?.(item);
                        }
                    }
                    break;
            }
        },
        [open, focusedIndex, enabledIndices, items, onSelect, setFocusedIndex],
    );

    const handleTriggerKeyDown = useCallback(
        (e: React.KeyboardEvent) => {
            if (open) return;

            if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
                e.preventDefault();
                onOpenChange(true);
            }
        },
        [open, onOpenChange],
    );

    const focusElement = useCallback(
        (el: HTMLElement) => {
            const idx = el.dataset.index;
            if (idx) setFocusedIndex(Number(idx));
        },
        [setFocusedIndex],
    );

    const handleItemMouseEnter: React.MouseEventHandler<HTMLButtonElement> =
        useCallback((e) => focusElement(e.currentTarget), [focusElement]);

    const handleItemFocus: React.FocusEventHandler<HTMLButtonElement> =
        useCallback((e) => focusElement(e.currentTarget), [focusElement]);

    const getContainerProps = useCallback(
        () => ({ onKeyDown: handleContainerKeyDown }),
        [handleContainerKeyDown],
    );

    const getTriggerProps = useCallback(
        () => ({ onKeyDown: handleTriggerKeyDown }),
        [handleTriggerKeyDown],
    );

    const getItemProps = useCallback(
        (index: number) => ({
            ref: (el: HTMLElement | null) => {
                itemRefsMap.current.set(index, el);
            },
            tabIndex: focusedIndex === index ? 0 : -1,
            onMouseEnter: handleItemMouseEnter,
            onFocus: handleItemFocus,
            'data-index': index,
        }),
        [focusedIndex, handleItemMouseEnter, handleItemFocus],
    );

    return {
        getContainerProps,
        getTriggerProps,
        getItemProps,
    };
};
