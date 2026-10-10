import type { ChangeEvent, FocusEvent, KeyboardEvent, MouseEvent } from 'react';
import { useCallback, useId, useRef, useState } from 'react';

import type { TimeInputProps } from './TimeInput';
import {
    changeTimeByMinutes,
    describeUnreadTime,
    formatTimeForDisplay,
    getSafeMinuteStep,
    getTypedTimeDraft,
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
    // What the field showed on entry, until the first keystroke replaces it.
    const [untouchedDraft, setUntouchedDraft] = useState<string | null>(null);
    const [draftError, setDraftError] = useState<string | null>(null);
    // A click focuses on mousedown and the mouseup after it would clear the
    // selection made on focus, so that one mouseup is held back.
    const keepFocusSelectionRef = useRef(false);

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

    // A draft lives only while the field has focus; a value set from the picker
    // shows through the prop, so a later form reset is not hidden by a stale draft.
    const commitValue = (nextValue: string) => {
        onChange?.(buildChangeEvent(nextValue, inputNodeRef.current));
        const shown =
            document.activeElement === inputNodeRef.current
                ? formatTimeForDisplay(nextValue)
                : null;
        setDraftValue(shown);
        setUntouchedDraft(shown);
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

    // A typed time is committed when the field is left or Enter pressed, so a
    // half-typed "9" never becomes 09:00 mid-word; what does not parse is said.
    const settleDraft = () => {
        if (draftValue === null || draftValue === untouchedDraft) return;

        const nextValue = parseKeyboardTime(draftValue);

        if (nextValue === null) {
            setDraftError(describeUnreadTime(draftValue, safeValue));
            return;
        }

        commitTimeChange(nextValue);
    };

    // The draft belongs to the focused field and blur settles it, so closing
    // the picker leaves it alone.
    const handleOpenChange = (nextIsOpen: boolean) => {
        setIsOpen(canEdit && nextIsOpen);
    };

    // Focus alone does not open the picker: a field focused by a failed
    // validation would cover its own message, and a phone has no Escape.
    const handleInputFocus = (event: FocusEvent<HTMLInputElement>) => {
        onFocus?.(event);

        if (!canEdit) return;

        const shown = formatTimeForDisplay(safeValue);
        setDraftValue(shown);
        setUntouchedDraft(shown);
        setDraftError(null);
        event.currentTarget.select();
        keepFocusSelectionRef.current = true;
    };

    const handleInputMouseUp = (event: MouseEvent<HTMLInputElement>) => {
        if (!keepFocusSelectionRef.current) return;

        keepFocusSelectionRef.current = false;
        event.preventDefault();
    };

    const handleInputClick = (event: MouseEvent<HTMLInputElement>) => {
        onClick?.(event);

        if (canEdit) {
            setIsOpen(true);
        }
    };

    const handleInputChange = (event: ChangeEvent<HTMLInputElement>) => {
        setDraftValue(getTypedTimeDraft(untouchedDraft, event.target.value));
        setUntouchedDraft(null);
        setDraftError(null);
    };

    const handleInputBlur = (event: FocusEvent<HTMLInputElement>) => {
        settleDraft();
        onBlur?.(event);
        setDraftValue(null);
        setUntouchedDraft(null);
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
            settleDraft();
            setIsOpen(true);
            return;
        }

        if (event.key === 'Escape') {
            setIsOpen(false);
            setDraftValue(null);
            setDraftError(null);
        }
    };

    return {
        canEdit,
        displayValue,
        draftError,
        handleHourChange: (nextHour: number) => changePart('hour', nextHour),
        handleHourStep: (direction: 1 | -1) =>
            stepByMinutes(direction * HOUR_STEP_IN_MINUTES),
        handleInputBlur,
        handleInputChange,
        handleInputClick,
        handleInputFocus,
        handleInputKeyDown,
        handleInputMouseUp,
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
