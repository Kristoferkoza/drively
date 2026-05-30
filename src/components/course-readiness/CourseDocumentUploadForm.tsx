'use client';

import { useActionState, useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Upload } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';

import type { FormState } from '@/types/formState';

const INITIAL_STATE: FormState = { success: false };
const ACCEPTED_DOCUMENT_TYPES = '.pdf,.jpg,.jpeg,.png,.webp';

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
    const [state, formAction, pending] = useActionState(
        uploadAction,
        INITIAL_STATE,
    );
    const inputId = `document-file-${documentUuid}`;

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

    return (
        <form
            action={formAction}
            className={compact ? 'space-y-2' : 'space-y-3'}
        >
            <input type="hidden" name="documentUuid" value={documentUuid} />
            <div
                className={
                    compact
                        ? 'grid gap-2'
                        : 'grid gap-2 sm:grid-cols-[1fr_auto]'
                }
            >
                <div className="space-y-1">
                    <label htmlFor={inputId} className="sr-only">
                        Plik dokumentu
                    </label>
                    <Input
                        id={inputId}
                        type="file"
                        name="file"
                        accept={ACCEPTED_DOCUMENT_TYPES}
                        disabled={disabled || pending}
                        required
                    />
                </div>
                <Button type="submit" size="sm" disabled={disabled || pending}>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Upload className="size-4" aria-hidden="true" />
                    )}
                    Prześlij
                </Button>
            </div>
            {!compact ? (
                <p className="text-muted-foreground text-xs">
                    Obsługiwane formaty: PDF, JPG, PNG i WEBP, maksymalnie 10
                    MB.
                </p>
            ) : null}
        </form>
    );
};
