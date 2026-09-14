import type { ChangeEvent, KeyboardEvent } from 'react';
import { useState } from 'react';

import { padTimePart } from './time-input-utils';

export type TimeSegmentStepDirection = 1 | -1;

interface UseTimeSegmentControlProps {
    value: number;
    min: number;
    max: number;
    onChange: (value: number) => void;
    onStep: (direction: TimeSegmentStepDirection) => void;
}

const integerRegex = /^\d{0,2}$/;

export const useTimeSegmentControl = ({
    value,
    min,
    max,
    onChange,
    onStep,
}: UseTimeSegmentControlProps) => {
    const [draftValue, setDraftValue] = useState<string | null>(null);
    const inputValue = draftValue ?? padTimePart(value);

    const handleStep = (direction: TimeSegmentStepDirection) => {
        setDraftValue(null);
        onStep(direction);
    };

    const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
        const nextValue = event.target.value;
        if (!integerRegex.test(nextValue)) return;

        setDraftValue(nextValue);

        if (!nextValue) return;

        const numericValue = Number(nextValue);

        if (numericValue < min || numericValue > max) return;

        onChange(numericValue);
    };

    const handleKeyDown = (event: KeyboardEvent<HTMLInputElement>) => {
        if (event.key === 'ArrowUp') {
            event.preventDefault();
            handleStep(1);
            return;
        }

        if (event.key === 'ArrowDown') {
            event.preventDefault();
            handleStep(-1);
            return;
        }

        if (event.key === 'Home') {
            event.preventDefault();
            setDraftValue(null);
            onChange(min);
            return;
        }

        if (event.key === 'End') {
            event.preventDefault();
            setDraftValue(null);
            onChange(max);
        }
    };

    return {
        handleChange,
        handleDecrementClick: () => handleStep(-1),
        handleFocus: () => setDraftValue(String(value)),
        handleIncrementClick: () => handleStep(1),
        handleKeyDown,
        handleBlur: () => setDraftValue(null),
        inputValue,
    };
};
