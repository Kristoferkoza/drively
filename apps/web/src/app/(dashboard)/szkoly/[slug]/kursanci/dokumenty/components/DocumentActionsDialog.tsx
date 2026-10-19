'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';

import { FilePen } from 'lucide-react';

import { EntityFormDialog } from '@/components/entity';
import {
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';
import type { CourseDocument } from '@/lib/course-readiness/schemas';

import { updateSchoolCourseDocument } from '../lib/actions';
import { documentStatusOptions } from '../lib/constants';
import { schoolCourseDocumentUpdateSchema } from '../lib/schemas';

interface DocumentActionsDialogProps {
    schoolSlug: string;
    document: CourseDocument;
    description: string;
}

// The form used to live inside the handling cell, so every row of a 201-row
// table carried a select, two inputs and two buttons, and the column ran 448px
// wide. The row now states the document; handling has a dialog.
export const DocumentActionsDialog = ({
    schoolSlug,
    document,
    description,
}: DocumentActionsDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            documentUuid: document.uuid,
            status: document.status,
            documentNumber: document.documentNumber,
            note: document.note,
            expectedUpdatedAt: document.updatedAt.toISOString(),
        }),
        [document, schoolSlug],
    );
    const formState = useDialogForm({
        action: updateSchoolCourseDocument,
        schema: schoolCourseDocumentUpdateSchema,
        defaultFormValues,
        open,
        setOpen,
        onSuccess: () => router.refresh(),
    });
    const { form } = formState;

    return (
        <EntityFormDialog
            isEditing
            trigger={
                <Button variant="outline" size="sm" icon={FilePen}>
                    Zmień status
                </Button>
            }
            title={document.typeLabel}
            description={description}
            submitLabel="Zapisz"
            formState={formState}
        >
            <SingleSelectFormField
                control={form.control}
                name="status"
                label="Status dokumentu"
                options={documentStatusOptions}
                showClearOption={false}
            />
            <InputFormField
                control={form.control}
                name="documentNumber"
                label="Numer dokumentu"
                placeholder="Numer dokumentu"
            />
            <TextareaFormField
                control={form.control}
                name="note"
                label="Notatka dla kursanta"
                placeholder="Na przykład co poprawić"
                textareaClassName="min-h-24 resize-y"
            />
        </EntityFormDialog>
    );
};
