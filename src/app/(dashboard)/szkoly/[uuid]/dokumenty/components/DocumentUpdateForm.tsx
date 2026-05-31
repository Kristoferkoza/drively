'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';
import { toast } from 'sonner';

import {
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { updateSchoolCourseDocument } from '../lib/actions';
import { documentStatusOptions } from '../lib/constants';
import {
    schoolCourseDocumentUpdateSchema,
    type SchoolCourseDocument,
} from '../lib/schemas';

interface DocumentUpdateFormProps {
    schoolUuid: string;
    document: SchoolCourseDocument;
}

export const DocumentUpdateForm = ({
    schoolUuid,
    document,
}: DocumentUpdateFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolCourseDocument,
            schema: schoolCourseDocumentUpdateSchema,
            defaultFormValues: {
                schoolUuid,
                documentUuid: document.uuid,
                status: document.status,
                documentNumber: document.documentNumber,
                note: document.note,
            },
        });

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
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={handleSubmit}
                className="grid gap-2 xl:grid-cols-[10rem_10rem_1fr_auto]"
                noValidate
            >
                <input
                    type="hidden"
                    value={schoolUuid}
                    {...form.register('schoolUuid')}
                />
                <input
                    type="hidden"
                    value={document.uuid}
                    {...form.register('documentUuid')}
                />
                <SingleSelectFormField
                    control={form.control}
                    name="status"
                    label="Status dokumentu"
                    showLabel={false}
                    options={documentStatusOptions}
                    showClearOption={false}
                />
                <InputFormField
                    control={form.control}
                    name="documentNumber"
                    label="Numer dokumentu"
                    showLabel={false}
                    placeholder="Numer dokumentu"
                />
                <TextareaFormField
                    control={form.control}
                    name="note"
                    label="Notatka dla szkoły"
                    showLabel={false}
                    placeholder="Notatka dla szkoły"
                    textareaClassName="min-h-10 resize-y xl:min-h-10"
                />
                <Button type="submit" size="sm" disabled={pending}>
                    {pending ? (
                        <Spinner />
                    ) : (
                        <Save className="size-4" aria-hidden="true" />
                    )}
                    Zapisz
                </Button>
            </form>
        </Form>
    );
};
