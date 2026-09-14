import { Plus, Save } from 'lucide-react';
import type { UseFieldArrayAppend } from 'react-hook-form';

import { Button } from '@/components/ui/button';

import type { AvailabilityDateExceptionsFormInput } from '../../../../lib/schemas/availability';
import { createEmptyException } from './date-exception-helpers';

interface AvailabilityDateExceptionsActionsProps {
    pending: boolean;
    onAppend: UseFieldArrayAppend<
        AvailabilityDateExceptionsFormInput,
        'exceptions'
    >;
    addLabel: string;
    saveButtonLabel: string;
}

export const AvailabilityDateExceptionsActions = ({
    pending,
    onAppend,
    addLabel,
    saveButtonLabel,
}: AvailabilityDateExceptionsActionsProps) => (
    <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-center sm:justify-between">
        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
            <Button
                type="button"
                variant="outline"
                icon={Plus}
                className="w-full sm:w-auto"
                onClick={() => onAppend(createEmptyException())}
            >
                {addLabel}
            </Button>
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
