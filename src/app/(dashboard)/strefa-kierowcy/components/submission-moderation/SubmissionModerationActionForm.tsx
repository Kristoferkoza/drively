'use client';

import { useEffect } from 'react';

import {
    ArchiveX,
    CheckCircle2,
    PencilLine,
    type LucideIcon,
} from 'lucide-react';
import { toast } from 'sonner';

import {
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';

import { resolveDriverZoneSubmission } from '../../lib/actions';
import {
    submissionModerationFormSchema,
    type DriverZoneSubmissionModerationAction,
    type DriverZoneSubmissionRejectionReason,
    type SubmissionModerationFormState,
} from '../../lib/schemas';

interface SubmissionModerationActionFormProps {
    postUuid: string;
    action: DriverZoneSubmissionModerationAction;
    label: string;
    description: string;
    variant: 'default' | 'destructive' | 'outline';
}

const getSubmissionActionIcon = (
    action: DriverZoneSubmissionModerationAction,
): LucideIcon => {
    if (action === 'PUBLISH') return CheckCircle2;
    if (action === 'REQUEST_CHANGES') return PencilLine;

    return ArchiveX;
};

const REJECTION_REASON_OPTIONS: Array<{
    value: DriverZoneSubmissionRejectionReason;
    label: string;
}> = [
    { value: 'SPAM', label: 'Spam' },
    { value: 'LOW_QUALITY', label: 'Niska jakość' },
    { value: 'WRONG_CATEGORY', label: 'Błędna kategoria' },
    { value: 'UNCLEAR_OFFER', label: 'Niejasna oferta' },
    { value: 'RULES_VIOLATION', label: 'Naruszenie regulaminu' },
    { value: 'MISSING_AUTHOR_DATA', label: 'Brak danych autora' },
    { value: 'OTHER', label: 'Inny powód' },
];

const getDefaultFormValues = (
    action: DriverZoneSubmissionModerationAction,
) => ({
    action,
    rejectionReason: '' as const,
    note: '',
});

export const SubmissionModerationActionForm = ({
    postUuid,
    action,
    label,
    description,
    variant,
}: SubmissionModerationActionFormProps) => {
    const Icon = getSubmissionActionIcon(action);

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: async (
                previousState: SubmissionModerationFormState,
                formData: FormData,
            ) => {
                const result = await resolveDriverZoneSubmission(
                    postUuid,
                    previousState,
                    formData,
                );

                // Po udanej decyzji karta znika z kolejki (revalidate) i ten
                // komponent odmontowuje sie zanim efekt useFormStateToast
                // zdazy wystartowac - toast sukcesu pokazujemy od razu.
                if (result.success && result.message) {
                    toast.success(result.message);
                }

                return result;
            },
            schema: submissionModerationFormSchema,
            defaultFormValues: getDefaultFormValues(action),
        });

    useFormStateToast(state, { showSuccessToast: false });

    useEffect(() => {
        if (!state.success) return;
        form.reset(getDefaultFormValues(action));
    }, [action, form, state]);

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            rejectionReason: 'rejectionReason',
            note: 'note',
        });
    }, [form, state]);

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-3 rounded-lg border p-4"
                noValidate
            >
                <div className="space-y-1">
                    <p className="text-sm font-bold">{label}</p>
                    <p className="text-muted-foreground text-sm">
                        {description}
                    </p>
                </div>

                {action === 'REJECT' && (
                    <SingleSelectFormField
                        control={form.control}
                        name="rejectionReason"
                        label="Powód odrzucenia"
                        placeholder="Wybierz powód"
                        options={REJECTION_REASON_OPTIONS}
                        showClearOption={false}
                    />
                )}

                <TextareaFormField
                    control={form.control}
                    name="note"
                    label="Notatka moderatora"
                    maxLength={500}
                    rows={3}
                    placeholder={
                        action === 'REQUEST_CHANGES'
                            ? 'Wypisz konkretnie, co autor powinien poprawić.'
                            : 'Dodaj krótkie uzasadnienie decyzji.'
                    }
                />

                <Button
                    type="submit"
                    variant={variant}
                    size="sm"
                    disabled={pending}
                >
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Icon className="size-4 shrink-0" aria-hidden="true" />
                    )}
                    {label}
                </Button>
            </form>
        </Form>
    );
};
