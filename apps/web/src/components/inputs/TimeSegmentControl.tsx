import { cn } from '@/lib/cn';

import { TimeSegmentButton } from './TimeSegmentButton';
import { segmentFocusClassName } from './segment-focus';
import type { TimeSegmentStepDirection } from './use-time-segment-control';
import { useTimeSegmentControl } from './use-time-segment-control';

interface TimeSegmentControlProps {
    label: string;
    value: number;
    min: number;
    max: number;
    disabled?: boolean;
    incrementLabel: string;
    decrementLabel: string;
    onChange: (value: number) => void;
    onStep: (direction: TimeSegmentStepDirection) => void;
}

export const TimeSegmentControl = ({
    label,
    value,
    min,
    max,
    disabled,
    incrementLabel,
    decrementLabel,
    onChange,
    onStep,
}: TimeSegmentControlProps) => {
    const {
        handleBlur,
        handleChange,
        handleDecrementClick,
        handleFocus,
        handleIncrementClick,
        handleKeyDown,
        inputValue,
    } = useTimeSegmentControl({
        max,
        min,
        onChange,
        onStep,
        value,
    });

    return (
        <div className="flex flex-col items-center">
            <TimeSegmentButton
                ariaLabel={incrementLabel}
                disabled={disabled}
                placement="top"
                onClick={handleIncrementClick}
            />

            <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                role="spinbutton"
                aria-label={label}
                aria-valuemin={min}
                aria-valuemax={max}
                aria-valuenow={value}
                value={inputValue}
                disabled={disabled}
                onFocus={handleFocus}
                onChange={handleChange}
                onKeyDown={handleKeyDown}
                onBlur={handleBlur}
                className={cn(
                    'my-0.5 h-8 w-10 rounded-md bg-transparent px-0 text-center tabular-nums transition-colors outline-none',
                    segmentFocusClassName,
                    'disabled:pointer-events-none disabled:opacity-50',
                )}
            />

            <TimeSegmentButton
                ariaLabel={decrementLabel}
                disabled={disabled}
                placement="bottom"
                onClick={handleDecrementClick}
            />
        </div>
    );
};
