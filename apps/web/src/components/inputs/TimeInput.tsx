'use client';

import type { ComponentProps } from 'react';

import { ClockIcon } from 'lucide-react';

import { Input } from '@/components/ui/input';
import {
    Popover,
    PopoverAnchor,
    PopoverContent,
} from '@/components/ui/popover';

import { cn } from '@/lib/cn';

import { TimeSegmentControl } from './TimeSegmentControl';
import { useTimeInput } from './use-time-input';

export type TimeInputProps = ComponentProps<'input'> & {
    minuteStep?: number;
    popoverClassName?: string;
};

export const TimeInput = ({
    id,
    value,
    onChange,
    minuteStep,
    step,
    min,
    max,
    popoverClassName,
    className,
    ref,
    disabled,
    readOnly,
    onBlur,
    onFocus,
    onKeyDown,
    onClick,
    'aria-invalid': ariaInvalid,
    ...props
}: TimeInputProps) => {
    const nativeStep = Number(step);
    const selectedMinuteStep =
        minuteStep ??
        (Number.isFinite(nativeStep) && nativeStep > 0
            ? Math.max(1, Math.floor(nativeStep / 60))
            : 15);
    const {
        canEdit,
        displayValue,
        draftError,
        handleHourChange,
        handleHourStep,
        handleInputBlur,
        handleInputChange,
        handleInputClick,
        handleInputFocus,
        handleInputKeyDown,
        handleInputMouseUp,
        handleMinuteChange,
        handleMinuteStep,
        handleOpenChange,
        handleRef,
        hourValue,
        inputId,
        isOpen,
        minuteValue,
        popoverId,
        safeMinuteStep,
    } = useTimeInput({
        disabled,
        id,
        max,
        min,
        minuteStep: selectedMinuteStep,
        onBlur,
        onChange,
        onClick,
        onFocus,
        onKeyDown,
        readOnly,
        ref,
        value,
    });
    const errorId = `${inputId}-time-error`;

    return (
        <Popover open={isOpen} onOpenChange={handleOpenChange}>
            <PopoverAnchor asChild>
                <div className="relative w-full">
                    <Input
                        {...props}
                        id={inputId}
                        ref={handleRef}
                        type="text"
                        value={displayValue}
                        onFocus={handleInputFocus}
                        onClick={handleInputClick}
                        onChange={handleInputChange}
                        onBlur={handleInputBlur}
                        onKeyDown={handleInputKeyDown}
                        onMouseUp={handleInputMouseUp}
                        inputMode="numeric"
                        pattern="[0-9:]*"
                        placeholder="--:--"
                        autoComplete="off"
                        disabled={disabled}
                        readOnly={readOnly}
                        aria-invalid={ariaInvalid || Boolean(draftError)}
                        aria-describedby={
                            [
                                props['aria-describedby'],
                                draftError ? errorId : undefined,
                            ]
                                .filter(Boolean)
                                .join(' ') || undefined
                        }
                        // ARIA 1.2 "combobox with dialog popup" pattern:
                        // aria-expanded is not allowed on a plain
                        // input[type=text] (axe: aria-allowed-attr, critical).
                        role="combobox"
                        aria-haspopup="dialog"
                        aria-expanded={isOpen}
                        aria-controls={isOpen ? popoverId : undefined}
                        className={cn(
                            'pr-11 text-left tabular-nums',
                            canEdit && 'cursor-pointer',
                            className,
                        )}
                    />
                    <ClockIcon
                        className="text-muted-foreground pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2"
                        aria-hidden="true"
                    />
                </div>
            </PopoverAnchor>

            {draftError && (
                <p id={errorId} className="text-destructive mt-1 text-xs">
                    {draftError}
                </p>
            )}

            <PopoverContent
                id={popoverId}
                role="dialog"
                aria-label="Wybór godziny"
                sideOffset={8}
                onOpenAutoFocus={(event) => event.preventDefault()}
                className={cn('w-fit px-3 py-4 shadow-lg', popoverClassName)}
            >
                {/* The ring marks the value as a whole, as the date field's does. */}
                <div className="has-[input:focus]:focus-ring flex items-center justify-center gap-2 rounded-md">
                    <TimeSegmentControl
                        label="Godzina"
                        value={hourValue}
                        min={0}
                        max={23}
                        disabled={!canEdit}
                        incrementLabel="Zwiększ godzinę o 1"
                        decrementLabel="Zmniejsz godzinę o 1"
                        onChange={handleHourChange}
                        onStep={handleHourStep}
                    />

                    <span
                        className="text-muted-foreground text-lg font-bold"
                        aria-hidden="true"
                    >
                        :
                    </span>

                    <TimeSegmentControl
                        label="Minuty"
                        value={minuteValue}
                        min={0}
                        max={59}
                        disabled={!canEdit}
                        incrementLabel={`Zwiększ minuty o ${safeMinuteStep}`}
                        decrementLabel={`Zmniejsz minuty o ${safeMinuteStep}`}
                        onChange={handleMinuteChange}
                        onStep={handleMinuteStep}
                    />
                </div>
            </PopoverContent>
        </Popover>
    );
};
