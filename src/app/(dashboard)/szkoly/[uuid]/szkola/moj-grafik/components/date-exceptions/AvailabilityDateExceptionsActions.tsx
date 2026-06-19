import { Plus, Save } from 'lucide-react';
import type { UseFieldArrayAppend } from 'react-hook-form';

import { Button } from '@/components/ui/button';
import { Spinner } from '@/components/ui/spinner';

import type { AvailabilityDateExceptionsFormInput } from '../../../../lib/availability-schemas';
import type { EditableAvailabilityDateException } from './dateExceptionHelpers';

interface AvailabilityDateExceptionsActionsProps {
    pending: boolean;
    onAppend: UseFieldArrayAppend<
        AvailabilityDateExceptionsFormInput,
        'exceptions'
    >;
    createRow: () => EditableAvailabilityDateException;
}

export const AvailabilityDateExceptionsActions = ({
    pending,
    onAppend,
    createRow,
}: AvailabilityDateExceptionsActionsProps) => (
    <div className="flex flex-col gap-2 sm:flex-row sm:justify-between">
        <Button
            type="button"
            variant="outline"
            className="w-full sm:w-auto"
            onClick={() => onAppend(createRow())}
        >
            <Plus className="size-4" aria-hidden="true" />
            Dodaj wyjątek
        </Button>

        <Button type="submit" className="w-full sm:w-auto" disabled={pending}>
            {pending ? (
                <Spinner />
            ) : (
                <Save className="size-4 shrink-0" aria-hidden="true" />
            )}
            Zapisz wyjątki
        </Button>
    </div>
);
