'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

import { useWatch } from 'react-hook-form';
import { toast } from 'sonner';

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

import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { createAnnouncement } from '../lib/actions';
import { createAnnouncementSchema } from '../lib/schemas';

interface AnnouncementCreateDialogFormProps {
    schoolUuid: string;
    setOpen(open: boolean): void;
}

const getTrimmedLength = (value: unknown) =>
    typeof value === 'string' ? value.trim().length : 0;

export const AnnouncementCreateDialogForm = ({
    schoolUuid,
    setOpen,
}: AnnouncementCreateDialogFormProps) => {
    const router = useRouter();

    const submissionIdRef = useRef(0);
    const handledSubmissionIdRef = useRef(0);

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createAnnouncement,
            schema: createAnnouncementSchema,
            defaultFormValues: {
                schoolUuid,
                title: '',
                content: '',
                pinned: false,
                deadline: '',
            },
        });

    const title = useWatch({ control: form.control, name: 'title' });
    const content = useWatch({ control: form.control, name: 'content' });

    useEffect(() => {
        if (submissionIdRef.current === 0) return;
        if (pending) return;
        if (handledSubmissionIdRef.current === submissionIdRef.current) return;

        handledSubmissionIdRef.current = submissionIdRef.current;

        if (!state.success) {
            toast.error(state.message ?? 'Wystąpił niespodziewany błąd.', {
                description:
                    state.description ??
                    'Spróbuj ponownie za chwilę. Jeśli błąd nie zniknie, zgłoś nam ten błąd.',
            });
            return;
        }

        toast.success(state.message ?? 'Ogłoszenie zostało dodane.', {
            description: state.description,
        });

        form.reset();
        setOpen(false);
        router.refresh();
    }, [
        pending,
        state.success,
        state.message,
        state.description,
        form,
        router,
        setOpen,
    ]);

    return (
        <Form {...form}>
            <form
                ref={formRef}
                onSubmit={(event) => {
                    submissionIdRef.current += 1;
                    handleSubmit(event);
                }}
                className="space-y-6"
                aria-label="Formularz tworzenia ogłoszenia"
                noValidate
            >
                <input type="hidden" {...form.register('schoolUuid')} />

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
