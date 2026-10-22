import {
    startTransition,
    useActionState,
    useMemo,
    useRef,
    useState,
} from 'react';
import { useRouter } from 'next/navigation';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import type {
    AvailabilityDateException,
    AvailabilityPreviewResult,
} from '@/lib/availability';
import type { FormState } from '@/types/form-state';

import type { EditableAvailabilityDateException } from './date-exception-helpers';
import {
    buildDateExceptionsFormData,
    mergeDateExceptions,
    normalizeEditableDateExceptions,
} from './date-exception-planning';

export type AvailabilityPreviewAction = (
    formData: FormData,
) => Promise<AvailabilityPreviewResult>;

type AvailabilityPreviewRefusal = Extract<
    AvailabilityPreviewResult,
    { success: false }
>;

const initialState: FormState = {
    success: false,
};

// The hidden form carries only what the reader confirmed, so the save cannot
// send exceptions the preview did not show.
export const useDateExceptionPreview = <TConfirmation>({
    schoolSlug,
    exceptions,
    createAction,
    previewAction,
    describeRefusal = ({ message }) => message,
    onSaved,
}: {
    schoolSlug: string;
    exceptions: AvailabilityDateException[];
    createAction: (state: FormState, formData: FormData) => Promise<FormState>;
    previewAction: AvailabilityPreviewAction;
    describeRefusal?: (refusal: AvailabilityPreviewRefusal) => string;
    onSaved: () => void;
}) => {
    const router = useRouter();
    const formRef = useRef<HTMLFormElement>(null);
    const [state, formAction, pending] = useActionState(
        createAction,
        initialState,
    );
    const [error, setError] = useState<string | null>(null);
    const [confirmation, setConfirmation] = useState<TConfirmation | null>(
        null,
    );
    const [previewPending, setPreviewPending] = useState(false);
    const [pendingCreateExceptions, setPendingCreateExceptions] = useState<
        EditableAvailabilityDateException[] | null
    >(null);

    const normalizedExceptions = useMemo(
        () => normalizeEditableDateExceptions(exceptions),
        [exceptions],
    );

    const closeConfirmation = () => {
        setConfirmation(null);
        setPendingCreateExceptions(null);
    };

    useFormStateToast(state, {
        onSuccess: () => {
            setError(null);
            closeConfirmation();
            onSaved();
            router.refresh();
        },
    });

    /** Null when the backend refused, with the refusal already in `error`. */
    const runPreview = async (added: EditableAvailabilityDateException[]) => {
        setPreviewPending(true);
        const result = await previewAction(
            buildDateExceptionsFormData(
                schoolSlug,
                mergeDateExceptions(normalizedExceptions, added),
            ),
        );
        setPreviewPending(false);

        if (result.success) return result.preview;
        setError(describeRefusal(result));
        return null;
    };

    const openConfirmation = (
        nextConfirmation: TConfirmation,
        exceptionsToCreate: EditableAvailabilityDateException[],
    ) => {
        setPendingCreateExceptions(exceptionsToCreate);
        setConfirmation(nextConfirmation);
    };

    const handleConfirm = () => {
        if (!formRef.current || !pendingCreateExceptions?.length) return;

        startTransition(() => {
            formAction(new FormData(formRef.current!));
        });
    };

    return {
        formRef,
        pending,
        normalizedExceptions,
        error,
        setError,
        confirmation,
        previewPending,
        hiddenExceptions: pendingCreateExceptions ?? [],
        runPreview,
        openConfirmation,
        handleConfirm,
        closeConfirmation,
    };
};
