import { SingleSelect } from '@/components/select';

import { cn } from '@/lib/cn';

import type { DriverZoneFilterOption } from '../../lib/schemas';
import type { DriverZoneFilterSetter } from './types';

interface DriverZoneFilterSelectProps {
    label: string;
    placeholder: string;
    options: readonly DriverZoneFilterOption[];
    value: string;
    onValueChange: DriverZoneFilterSetter;
    showClearOption?: boolean;
    variant?: 'inline' | 'sheet';
    containerClassName?: string;
}

export const DriverZoneFilterSelect = ({
    label,
    placeholder,
    options,
    value,
    onValueChange,
    showClearOption,
    variant = 'sheet',
    containerClassName,
}: DriverZoneFilterSelectProps) => {
    const isInline = variant === 'inline';

    return (
        <SingleSelect
            label={label}
            placeholder={placeholder}
            showLabel={!isInline}
            options={options}
            value={value}
            onValueChange={onValueChange}
            showClearOption={showClearOption}
            containerClassName={cn(
                isInline ? 'min-w-0 flex-1' : 'w-full',
                containerClassName,
            )}
            triggerClassName={isInline ? 'min-w-0 overflow-hidden' : undefined}
        />
    );
};
