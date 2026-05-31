'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Upload } from 'lucide-react';
import { toast } from 'sonner';

import { FileFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { courseDocumentUploadSchema } from '@/lib/course-readiness/schemas';
import type { FormState } from '@/types/formState';

const ACCEPTED_DOCUMENT_TYPES = '.pdf,.jpg,.jpeg,.png,.webp';
const DOCUMENT_UPLOAD_DESCRIPTION =
    'Obsługiwane formaty: PDF, JPG, PNG i WEBP, maksymalnie 10 MB.';

interface CourseDocumentUploadFormProps {
    documentUuid: string;
    uploadAction: (prev: FormState, formData: FormData) => Promise<FormState>;
    disabled?: boolean;
    compact?: boolean;
}

export const CourseDocumentUploadForm = ({
    documentUuid,
    uploadAction,
    disabled = false,
    compact = false,
}: CourseDocumentUploadFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: uploadAction,
            schema: courseDocumentUploadSchema,
            defaultFormValues: {
                documentUuid,
            },
        });

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            form.reset({ documentUuid });
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [documentUuid, form, router, state.message, state.success]);

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className={compact ? 'space-y-2' : 'space-y-3'}
                noValidate
            >
                <input
                    type="hidden"
                    value={documentUuid}
                    {...form.register('documentUuid')}
                />
                <div
                    className={
                        compact
                            ? 'grid gap-2'
                            : 'grid gap-2 sm:grid-cols-[1fr_auto]'
                    }
                >
                    <FileFormField
                        control={form.control}
                        name="file"
                        label="Plik dokumentu"
                        showLabel={false}
                        accept={ACCEPTED_DOCUMENT_TYPES}
                        disabled={disabled || pending}
                        description={
                            compact ? null : DOCUMENT_UPLOAD_DESCRIPTION
                        }
                    />
                    <Button
                        type="submit"
                        size="sm"
                        disabled={disabled || pending}
                    >
                        {pending ? (
                            <Spinner />
                        ) : (
                            <Upload className="size-4" aria-hidden="true" />
                        )}
                        Prześlij
                    </Button>
                </div>
            </form>
        </Form>
    );
};
