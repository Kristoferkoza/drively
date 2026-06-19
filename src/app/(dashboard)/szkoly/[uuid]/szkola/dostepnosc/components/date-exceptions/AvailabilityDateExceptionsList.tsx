import type { FieldArrayWithId, UseFormReturn } from 'react-hook-form';

import type { AvailabilityDateExceptionsFormInput } from '../../../../lib/availability-schemas';
import { AvailabilityDateExceptionRow } from './AvailabilityDateExceptionRow';

interface AvailabilityDateExceptionsListProps {
    form: UseFormReturn<AvailabilityDateExceptionsFormInput>;
    fields: FieldArrayWithId<
        AvailabilityDateExceptionsFormInput,
        'exceptions',
        'id'
    >[];
    emptyMessage: string;
    onRemove: (index: number) => void;
}

export const AvailabilityDateExceptionsList = ({
    form,
    fields,
    emptyMessage,
    onRemove,
}: AvailabilityDateExceptionsListProps) => (
    <div className="space-y-3">
        {fields.length === 0 && (
            <div className="text-muted-foreground rounded-xl border border-dashed p-4 text-sm">
                {emptyMessage}
            </div>
        )}

        {fields.map((field, index) => (
            <AvailabilityDateExceptionRow
                key={field.id}
                form={form}
                index={index}
                onRemove={onRemove}
            />
        ))}
    </div>
);
