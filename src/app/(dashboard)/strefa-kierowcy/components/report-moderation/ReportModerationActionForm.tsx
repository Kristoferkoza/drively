'use client';

import { useEffect } from 'react';

import { Archive, RotateCcw } from 'lucide-react';
import { toast } from 'sonner';

import { TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';

import { resolveDriverZoneReports } from '../../lib/actions';
import {
    reportModerationFormSchema,
    type DriverZoneModerationAction,
    type ReportModerationFormState,
} from '../../lib/schemas';

interface ReportModerationActionFormProps {
    postUuid: string;
    action: DriverZoneModerationAction;
    label: string;
    description: string;
    variant: 'default' | 'destructive';
}

const ReportActionIcon = ({
    action,
    className,
}: {
    action: DriverZoneModerationAction;
    className?: string;
}) => {
    if (action === 'RESTORE') {
        return <RotateCcw className={className} aria-hidden="true" />;
    }

    return <Archive className={className} aria-hidden="true" />;
};

const getDefaultFormValues = (action: DriverZoneModerationAction) => ({
    action,
    note: '',
});

export const ReportModerationActionForm = ({
    postUuid,
    action,
    label,
    description,
    variant,
}: ReportModerationActionFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: async (
                previousState: ReportModerationFormState,
                formData: FormData,
            ) => {
                const result = await resolveDriverZoneReports(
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
            schema: reportModerationFormSchema,
            defaultFormValues: getDefaultFormValues(action),
        });

    useFormStateToast(state, { showSuccessToast: false });

    useEffect(() => {
        if (!state.success) return;
        form.reset(getDefaultFormValues(action));
    }, [action, form, state]);

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, { note: 'note' });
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

                <TextareaFormField
                    control={form.control}
                    name="note"
                    label="Notatka moderatora"
                    maxLength={500}
                    rows={3}
                    placeholder="Dodaj krótkie uzasadnienie decyzji."
                />

                <Button
                    type="submit"
                    variant={variant}
                    size="sm"
                    className="w-full sm:w-auto"
                    disabled={pending}
                >
                    {pending ? (
                        <Spinner />
                    ) : (
                        <ReportActionIcon
                            action={action}
                            className="size-4 shrink-0"
                        />
                    )}
                    {label}
                </Button>
            </form>
        </Form>
    );
};
