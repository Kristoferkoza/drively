import { Plus, Save } from 'lucide-react';
import type { UseFieldArrayAppend } from 'react-hook-form';

import { Button } from '@/components/ui/button';

import type { AvailabilityDateExceptionsFormInput } from '../../../../lib/availability-schemas';
import { createDateExceptionByPreset } from './dateExceptionHelpers';
import type { AvailabilityDateExceptionPresetKind } from './dateExceptionHelpers';

export interface AvailabilityDateExceptionPreset {
    label: string;
    preset: AvailabilityDateExceptionPresetKind;
}

interface AvailabilityDateExceptionsActionsProps {
    pending: boolean;
    onAppend: UseFieldArrayAppend<
        AvailabilityDateExceptionsFormInput,
        'exceptions'
    >;
    addPresets: AvailabilityDateExceptionPreset[];
    saveButtonLabel: string;
}

export const AvailabilityDateExceptionsActions = ({
    pending,
    onAppend,
    addPresets,
    saveButtonLabel,
}: AvailabilityDateExceptionsActionsProps) => (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            {addPresets.map((preset) => (
                <Button
                    key={preset.label}
                    type="button"
                    variant="outline"
                    icon={Plus}
                    className="w-full sm:w-auto"
                    onClick={() =>
                        onAppend(createDateExceptionByPreset(preset.preset))
                    }
                >
                    {preset.label}
                </Button>
            ))}
        </div>

        <Button
            type="submit"
            className="w-full sm:w-auto"
            icon={Save}
            loading={pending}
        >
            {saveButtonLabel}
        </Button>
    </div>
);
