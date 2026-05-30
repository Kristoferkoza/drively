'use client';

import { SingleSelect, type SingleSelectBaseProps } from '../single-select';
import type { SelectOption } from '../types';

export interface BoolSelectProps extends Omit<
    SingleSelectBaseProps,
    'value' | 'onValueChange' | 'options'
> {
    value: boolean | null;
    onValueChange: (value: boolean | null) => void;
    optionLabels?: { true: string; false: string };
}

export const BoolSelect = ({
    value,
    onValueChange,
    optionLabels = { true: 'Tak', false: 'Nie' },
    ...props
}: BoolSelectProps) => {
    const options: SelectOption[] = [
        { value: 'true', label: optionLabels.true },
        { value: 'false', label: optionLabels.false },
    ];

    return (
        <SingleSelect
            options={options}
            value={value === null ? '' : String(value)}
            onValueChange={(value: string) =>
                onValueChange(value === '' ? null : value === 'true')
            }
            {...props}
        />
    );
};
