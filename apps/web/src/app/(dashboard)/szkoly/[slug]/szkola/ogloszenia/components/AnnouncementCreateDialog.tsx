'use client';

import { useState } from 'react';

import { Plus } from 'lucide-react';
import { useWatch } from 'react-hook-form';

import { EntityFormDialog } from '@/components/entity';
import {
    CheckboxFormField,
    DatePickerFormField,
    InputFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import { useDialogForm } from '@/hooks/use-dialog-form';

import { createAnnouncement } from '../lib/actions';
import { createAnnouncementSchema } from '../lib/schemas';

const getTrimmedLength = (value: unknown) =>
    typeof value === 'string' ? value.trim().length : 0;

export const AnnouncementCreateDialog = ({
    schoolSlug,
}: {
    schoolSlug: string;
}) => {
    const [open, setOpen] = useState(false);
    const formState = useDialogForm({
        action: createAnnouncement,
        schema: createAnnouncementSchema,
        defaultFormValues: {
            schoolSlug,
            title: '',
            content: '',
            pinned: false,
            deadline: '',
        },
        open,
        setOpen,
    });
    const { form } = formState;

    const title = useWatch({ control: form.control, name: 'title' });
    const content = useWatch({ control: form.control, name: 'content' });

    return (
        <EntityFormDialog
            trigger={
                <Button size="sm" icon={Plus}>
                    Nowe
                </Button>
            }
            title="Dodaj ogłoszenie"
            description="Przekaż informację kursantom i pracownikom szkoły"
            submitLabel="Dodaj ogłoszenie"
            formState={formState}
            contentClassName="sm:max-w-lg"
        >
            <input type="hidden" {...form.register('schoolSlug')} />

            <InputFormField
                control={form.control}
                name="title"
                label="Tytuł"
                placeholder="Tytuł ogłoszenia..."
                description={`${getTrimmedLength(title)} / min. 10 - max. 150 znaków`}
            />

            <TextareaFormField
                control={form.control}
                name="content"
                label="Treść"
                placeholder="Treść ogłoszenia..."
                className="gap-2"
                description={`${getTrimmedLength(content)} / min. 10 - max. 1000 znaków`}
                textareaClassName="max-h-[40vh]"
            />

            <DatePickerFormField
                control={form.control}
                name="deadline"
                label="Data publikacji"
                placeholder="Wybierz datę"
                description="Opcjonalnie ustaw dzień publikacji ogłoszenia."
            />

            <CheckboxFormField
                control={form.control}
                name="pinned"
                label="Przypnij ogłoszenie"
                description="Przypięte ogłoszenie będzie widoczne wyżej na liście."
                className="items-center justify-between"
                contentClassName="flex-1"
                checkboxClassName="mt-0"
            />
        </EntityFormDialog>
    );
};
