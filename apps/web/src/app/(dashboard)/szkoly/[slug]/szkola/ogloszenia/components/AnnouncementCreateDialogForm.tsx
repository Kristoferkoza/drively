'use client';

import { useWatch } from 'react-hook-form';

import {
    CheckboxFormField,
    DatePickerFormField,
    InputFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { createAnnouncement } from '../lib/actions';
import { createAnnouncementSchema } from '../lib/schemas';

interface AnnouncementCreateDialogFormProps {
    schoolSlug: string;
    setOpen: (open: boolean) => void;
}

const getTrimmedLength = (value: unknown) =>
    typeof value === 'string' ? value.trim().length : 0;

export const AnnouncementCreateDialogForm = ({
    schoolSlug,
    setOpen,
}: AnnouncementCreateDialogFormProps) => {
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createAnnouncement,
            schema: createAnnouncementSchema,
            defaultFormValues: {
                schoolSlug,
                title: '',
                content: '',
                pinned: false,
                deadline: '',
            },
        });

    const title = useWatch({ control: form.control, name: 'title' });
    const content = useWatch({ control: form.control, name: 'content' });
    const closeDialogOnSuccess = useCloseDialogOnSuccess({
        setOpen,
        onSuccess: () => form.reset(),
    });

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

    return (
        <Form {...form}>
            <form
                method="post"
                ref={formRef}
                onSubmit={handleSubmit}
                className="space-y-6"
                aria-label="Formularz tworzenia ogłoszenia"
                noValidate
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

                <DialogFooter>
                    <DialogClose asChild>
                        <Button size="sm" variant="ghost" disabled={pending}>
                            Anuluj
                        </Button>
                    </DialogClose>

                    <Button size="sm" type="submit" disabled={pending}>
                        Dodaj ogłoszenie
                        {pending && <Spinner />}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
};
