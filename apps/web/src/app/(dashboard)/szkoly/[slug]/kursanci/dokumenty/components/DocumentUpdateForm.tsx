'use client';

import { useRouter } from 'next/navigation';

import { Save } from 'lucide-react';

import {
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import type { CourseDocument } from '@/lib/course-readiness/schemas';

import { updateSchoolCourseDocument } from '../lib/actions';
import { documentStatusOptions } from '../lib/constants';
import { schoolCourseDocumentUpdateSchema } from '../lib/schemas';

interface DocumentUpdateFormProps {
    schoolSlug: string;
    document: CourseDocument;
}

export const DocumentUpdateForm = ({
    schoolSlug,
    document,
}: DocumentUpdateFormProps) => {
    const router = useRouter();
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: updateSchoolCourseDocument,
            schema: schoolCourseDocumentUpdateSchema,
            defaultFormValues: {
                schoolSlug,
                documentUuid: document.uuid,
                status: document.status,
                documentNumber: document.documentNumber,
                note: document.note,
            },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            router.refresh();
        },
    });

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="grid gap-2 xl:grid-cols-[10rem_10rem_1fr_auto]"
                noValidate
            >
                <input
                    type="hidden"
                    value={schoolSlug}
                    {...form.register('schoolSlug')}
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
                    label="Notatka dla kursanta"
                    showLabel={false}
                    placeholder="Notatka dla kursanta (np. co poprawić)"
                    textareaClassName="min-h-10 resize-y xl:min-h-10"
                />
                <Button type="submit" size="sm" icon={Save} loading={pending}>
                    Zapisz
                </Button>
            </form>
        </Form>
    );
};
