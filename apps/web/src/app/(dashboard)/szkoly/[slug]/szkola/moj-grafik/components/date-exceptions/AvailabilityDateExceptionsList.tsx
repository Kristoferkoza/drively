'use client';

import { useState } from 'react';

import type { FieldArrayWithId, UseFormReturn } from 'react-hook-form';

import type { AvailabilityDateExceptionsFormInput } from '../../../../lib/availability-schemas';
import {
    AvailabilityDateExceptionRow,
    type AvailabilityDateExceptionRowLabels,
} from './AvailabilityDateExceptionRow';

interface AvailabilityDateExceptionsListProps {
    form: UseFormReturn<AvailabilityDateExceptionsFormInput>;
    fields: FieldArrayWithId<
        AvailabilityDateExceptionsFormInput,
        'exceptions',
        'id'
    >[];
    emptyMessage: string;
    rowLabels: AvailabilityDateExceptionRowLabels;
    onRemove: (index: number) => void;
}

export const AvailabilityDateExceptionsList = ({
    form,
    fields,
    emptyMessage,
    rowLabels,
    onRemove,
}: AvailabilityDateExceptionsListProps) => {
    // One row open at a time, keyed by the field array id rather than the index
    // so removing an entry does not silently open its neighbour. A freshly
    // appended row opens itself: an empty entry with no date is the one case
    // where the collapsed line has nothing to say.
    const [openId, setOpenId] = useState<string | null>(null);

    return (
        <div className="space-y-2">
            {fields.length === 0 && (
                <div className="text-muted-foreground rounded-md border border-dashed p-4 text-sm">
                    {emptyMessage}
                </div>
            )}

            {fields.map((field, index) => (
                <AvailabilityDateExceptionRow
                    key={field.id}
                    form={form}
                    index={index}
                    labels={rowLabels}
                    onRemove={onRemove}
                    isOpen={openId === field.id}
                    onToggleOpen={() =>
                        setOpenId(openId === field.id ? null : field.id)
                    }
                />
            ))}
        </div>
    );
};
