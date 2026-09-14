'use client';

import { useRouter } from 'next/navigation';

import { Upload } from 'lucide-react';

import { FileFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import { courseDocumentUploadSchema } from '@/lib/course-readiness/schemas';
import type { FormState } from '@/types/form-state';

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

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset({ documentUuid });
            router.refresh();
        },
    });

    return (
        <Form {...form}>
            <form
                method="post"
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
                        icon={Upload}
                        loading={pending}
                        disabled={disabled}
                    >
                        Prześlij
                    </Button>
                </div>
            </form>
        </Form>
    );
};
