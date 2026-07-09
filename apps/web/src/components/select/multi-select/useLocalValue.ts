'use client';

import { useCallback, useState } from 'react';

import { useAsRef } from '@/hooks/use-as-ref';

export const useLocalValue = (
    value: string[],
    onValueChange?: (v: string[]) => void,
) => {
    const [open, setOpen] = useState(false);
    const [localValue, setLocalValue] = useState(value);

    const localValueRef = useAsRef(localValue);

    const handleOpenChange = useCallback(
        (nextOpen: boolean) => {
            setOpen(nextOpen);

            if (nextOpen) {
                setLocalValue(value);
            } else {
                const current = localValueRef.current;
                const changed =
                    current.length !== value.length ||
                    current.some((v) => !value.includes(v));

                if (changed) {
                    onValueChange?.(current);
                }
            }
        },
        [localValueRef, onValueChange, value],
    );

    return {
        open,
        value: open ? localValue : value,
        setLocalValue,
        handleOpenChange,
    };
};
