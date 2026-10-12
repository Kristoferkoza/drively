import { startTransition, useActionState, useState } from 'react';
import { useRouter } from 'next/navigation';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type { AvailabilityChangePreview } from '@/lib/availability';
import type { FormState } from '@/types/form-state';

import type { EditableAvailabilityDateException } from './date-exception-helpers';
import {
    buildDateExceptionsFormData,
    removeDateExceptionsByUuid,
    type PlannedDateExceptionSummary,
} from './date-exception-planning';
import {
    buildDeleteFormData,
    getDeleteLabel,
} from './planned-date-exception-labels';

export const usePlannedDateExceptionsDelete = ({
    schoolSlug,
    deleteAction,
    previewAction,
    allDateExceptions,
    singleDeleteLabel,
    rangeDeleteLabel,
}: Pick<
    PlannedDateExceptionsListProps,
    | 'schoolSlug'
    | 'deleteAction'
    | 'previewAction'
    | 'allDateExceptions'
    | 'singleDeleteLabel'
    | 'rangeDeleteLabel'
>) => {
    const router = useRouter();
    const [state, formAction, pending] = useActionState(
        deleteAction ?? (() => initialState),
        initialState,
    );
    const [previewPendingKey, setPreviewPendingKey] = useState<string | null>(
        null,
    );
    const [previewError, setPreviewError] = useState<string | null>(null);
    const [deleteConfirmation, setDeleteConfirmation] =
        useState<DeleteConfirmation | null>(null);
    const canDelete = Boolean(deleteAction && schoolSlug);
    const shouldPreviewDelete = Boolean(
        previewAction && schoolSlug && allDateExceptions,
    );

    useFormStateToast(state, {
        onSuccess: () => {
            setDeleteConfirmation(null);
            router.refresh();
        },
    });

    const prepareDelete = async (
        exception: PlannedDateExceptionSummary,
        key: string,
    ) => {
        if (!schoolSlug || !previewAction || !allDateExceptions) return;

        setPreviewError(null);
        setPreviewPendingKey(key);

        const previewResult = await previewAction(
            buildDateExceptionsFormData(
                schoolSlug,
                removeDateExceptionsByUuid(allDateExceptions, exception.uuids),
            ),
        );

        setPreviewPendingKey(null);

        if (!previewResult.success) {
            setPreviewError(previewResult.message);
            return;
        }

        setDeleteConfirmation({
            exception,
            label: getDeleteLabel({
                exception,
                singleDeleteLabel,
                rangeDeleteLabel,
            }),
            preview: previewResult.preview,
        });
    };

    const confirmDelete = () => {
        if (!schoolSlug || !deleteConfirmation) return;

        const formData = buildDeleteFormData(
            schoolSlug,
            deleteConfirmation.exception.uuids,
        );

        startTransition(() => {
            formAction(formData);
        });
    };

    return {
        formAction,
        pending,
        previewPendingKey,
        previewError,
        deleteConfirmation,
        setDeleteConfirmation,
        canDelete,
        shouldPreviewDelete,
        prepareDelete,
        confirmDelete,
    };
};

type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<
    | { success: true; preview: AvailabilityChangePreview }
    | { success: false; message: string }
>;

export interface PlannedDateExceptionsListProps {
    title: string;
    description?: string;
    emptyMessage: string;
    exceptions: PlannedDateExceptionSummary[];
    badgeLabel: string;
    schoolSlug: string;
    /** Without it a blocking lesson is the office's to move, and the dialog says so. */
    canManageLessons: boolean;
    deleteAction?: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction?: AvailabilityPreviewAction;
    allDateExceptions?: EditableAvailabilityDateException[];
    summaryLabel?: (itemsCount: number) => string;
    singleDeleteLabel?: string;
    rangeDeleteLabel?: (daysCount: number) => string;
}

interface DeleteConfirmation {
    exception: PlannedDateExceptionSummary;
    label: string;
    preview: AvailabilityChangePreview;
}

const initialState: FormState = {
    success: false,
};
