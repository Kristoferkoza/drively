import type { ChangeEvent, FocusEvent, KeyboardEvent, MouseEvent } from 'react';
import { useCallback, useId, useRef, useState } from 'react';

import type { TimeInputProps } from './TimeInput';
import {
    changeTimeByMinutes,
    formatTimeForDisplay,
    getSafeMinuteStep,
    parseKeyboardTime,
    parseTimeToMinutes,
    setRef,
    setTimePart,
} from './time-input-utils';

type UseTimeInputProps = Pick<
    TimeInputProps,
    | 'disabled'
    | 'id'
    | 'max'
    | 'min'
    | 'minuteStep'
    | 'onBlur'
    | 'onChange'
    | 'onClick'
    | 'onFocus'
    | 'onKeyDown'
    | 'readOnly'
    | 'ref'
    | 'value'
>;

const MINUTES_IN_HOUR = 60;
const HOUR_STEP_IN_MINUTES = MINUTES_IN_HOUR;

const getFallbackTimeParts = (minMinutes: number | null) => {
    const fallbackMinutes = minMinutes ?? 0;

    return {
        hour: Math.floor(fallbackMinutes / MINUTES_IN_HOUR),
        minute: fallbackMinutes % MINUTES_IN_HOUR,
    };
};

const getTimeParts = (value: string | undefined | null) => {
    const totalMinutes = parseTimeToMinutes(value);

    if (totalMinutes === null) return null;

    return {
        hours: Math.floor(totalMinutes / MINUTES_IN_HOUR),
        minutes: totalMinutes % MINUTES_IN_HOUR,
        totalMinutes,
    };
};

const buildChangeEvent = (
    value: string,
    input: HTMLInputElement | null,
): ChangeEvent<HTMLInputElement> => {
    const target = {
        name: input?.name ?? '',
        value,
    } as EventTarget & HTMLInputElement;

    return {
        target,
        currentTarget: target,
    } as ChangeEvent<HTMLInputElement>;
};

export const useTimeInput = ({
    id,
    value,
    onChange,
    minuteStep,
    min,
    max,
    disabled,
    readOnly,
    ref,
    onBlur,
    onFocus,
    onKeyDown,
    onClick,
}: UseTimeInputProps) => {
    const uniqueId = useId();
    const inputId = id ?? uniqueId;
    const popoverId = `${inputId}-time-input-popover`;
    const inputNodeRef = useRef<HTMLInputElement | null>(null);
    const [isOpen, setIsOpen] = useState(false);
    const [draftValue, setDraftValue] = useState<string | null>(null);

    const safeValue = typeof value === 'string' ? value : '';
    const safeMinuteStep = getSafeMinuteStep(minuteStep);
    const minMinutes = parseTimeToMinutes(
        typeof min === 'string' ? min : undefined,
    );
    const maxMinutes = parseTimeToMinutes(
        typeof max === 'string' ? max : undefined,
    );
    const parsedValue = getTimeParts(safeValue);
    const canEdit = !disabled && !readOnly;
    const displayValue = draftValue ?? formatTimeForDisplay(safeValue);
    const fallbackTimeParts = getFallbackTimeParts(minMinutes);
    const hourValue = parsedValue?.hours ?? fallbackTimeParts.hour;
    const minuteValue = parsedValue?.minutes ?? fallbackTimeParts.minute;

    const handleRef = useCallback(
        (node: HTMLInputElement | null) => {
            inputNodeRef.current = node;
            setRef(ref, node);
        },
        [ref],
    );

    const commitValue = (nextValue: string) => {
        onChange?.(buildChangeEvent(nextValue, inputNodeRef.current));
        setDraftValue(formatTimeForDisplay(nextValue));
    };

    const commitTimeChange = (nextValue: string) => {
        if (!canEdit) return;

        commitValue(
            nextValue
                ? changeTimeByMinutes({
                      value: nextValue,
                      deltaMinutes: 0,
                      minMinutes,
                      maxMinutes,
                  })
                : '',
        );
    };

    const stepByMinutes = (deltaMinutes: number) => {
        commitTimeChange(
            changeTimeByMinutes({
                value: safeValue,
                deltaMinutes,
                minMinutes,
                maxMinutes,
            }),
        );
    };

    const changePart = (part: 'hour' | 'minute', nextPartValue: number) => {
        commitTimeChange(
            setTimePart({
                value: safeValue,
                part,
                nextPartValue,
                minMinutes,
                maxMinutes,
            }),
        );
    };

    const handleOpenChange = (nextIsOpen: boolean) => {
        const shouldOpen = canEdit && nextIsOpen;

        setIsOpen(shouldOpen);

        if (!shouldOpen) {
            setDraftValue(null);
        }
    };

    const handleInputFocus = (event: FocusEvent<HTMLInputElement>) => {
        onFocus?.(event);

        if (!canEdit) return;

        setDraftValue(formatTimeForDisplay(safeValue));
        setIsOpen(true);
    };

    const handleInputClick = (event: MouseEvent<HTMLInputElement>) => {
        onClick?.(event);

        if (canEdit) {
            setIsOpen(true);
        }
    };

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        const nextDraftValue = event.target.value;
        const nextValue = parseKeyboardTime(nextDraftValue);

        setDraftValue(nextDraftValue);

        if (nextValue === null) return;

        commitTimeChange(nextValue);
    };

    const handleInputBlur = (event: FocusEvent<HTMLInputElement>) => {
        onBlur?.(event);
        setDraftValue(null);
    };

    const handleInputKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        onKeyDown?.(event);

        if (event.defaultPrevented || !canEdit) return;

        if (event.key === 'ArrowUp') {
            event.preventDefault();
            stepByMinutes(safeMinuteStep);
            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            stepByMinutes(-safeMinuteStep);
            return;
        }

        if (event.key === 'PageUp') {
            event.preventDefault();
            stepByMinutes(HOUR_STEP_IN_MINUTES);
            return;
        }

        if (event.key === 'PageDown') {
            event.preventDefault();
            stepByMinutes(-HOUR_STEP_IN_MINUTES);
            return;
        }

        if (event.key === 'Enter') {
            event.preventDefault();
            setIsOpen(true);
            return;
        }

        if (event.key === 'Escape') {
            setIsOpen(false);
            setDraftValue(null);
        }
    };

    return {
        canEdit,
        displayValue,
        handleHourChange: (nextHour: number) => changePart('hour', nextHour),
        handleHourStep: (direction: 1 | -1) =>
            stepByMinutes(direction * HOUR_STEP_IN_MINUTES),
        handleInputBlur,
        handleInputChange,
        handleInputClick,
        handleInputFocus,
        handleInputKeyDown,
        handleMinuteChange: (nextMinutes: number) =>
            changePart('minute', nextMinutes),
        handleMinuteStep: (direction: 1 | -1) =>
            stepByMinutes(direction * safeMinuteStep),
        handleOpenChange,
        handleRef,
        hourValue,
        inputId,
        isOpen,
        minuteValue,
        popoverId,
        safeMinuteStep,
    };
};
