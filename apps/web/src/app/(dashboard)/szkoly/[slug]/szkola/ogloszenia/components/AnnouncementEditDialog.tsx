'use client';

import { useMemo, useTransition } from 'react';

import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { toast } from 'sonner';

import {
    CheckboxFormField,
    InputFormField,
    TextareaFormField,
} from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';
import { Spinner } from '@/components/ui/spinner';

import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useUnsavedChangesGuard } from '@/hooks/use-unsaved-changes-guard';

import { updateAnnouncement } from '../lib/actions';
import {
    announcementEditFormSchema,
    type Announcement,
    type AnnouncementEditFormData,
    type AnnouncementEditFormInput,
} from '../lib/schemas';
import { announcementPinnedField } from './announcement-dialogs/announcement-dialog-helpers';

export const AnnouncementEditDialog = ({
    schoolSlug,
    item,
    open,
    onOpenChange,
    onSuccess,
}: {
    schoolSlug: string;
    item: Announcement;
    open: boolean;
    onOpenChange: (open: boolean) => void;
    onSuccess: (updatedAnnouncement: Announcement) => void;
}) => {
    const [pending, startTransition] = useTransition();
    const defaultFormValues = useMemo(
        () => ({
            title: item.title,
            content: item.content,
            pinned: item.pinned,
        }),
        [item.content, item.pinned, item.title],
    );

    const form = useForm<
        AnnouncementEditFormInput,
        unknown,
        AnnouncementEditFormData
    >({
        resolver: zodResolver(announcementEditFormSchema),
        defaultValues: defaultFormValues,
    });

    const title = useWatch({ control: form.control, name: 'title' });
    const content = useWatch({ control: form.control, name: 'content' });

    useDialogFormReset({ form, open, values: defaultFormValues });
    const { confirmDiscard, discardDialog } = useUnsavedChangesGuard(
        open && form.formState.isDirty,
    );
    const close = () => confirmDiscard(() => onOpenChange(false));

    const canSave =
        title.trim().length >= 10 &&
        title.trim().length <= 150 &&
        content.trim().length >= 10 &&
        content.trim().length <= 1000;

    const handleSave = form.handleSubmit((values) => {
        if (pending) return;

        startTransition(async () => {
            const result = await updateAnnouncement(schoolSlug, item.uuid, {
                title: values.title,
                content: values.content,
                pinned: values.pinned,
            });

            if (!result.success || !result.announcement) {
                toast.error(
                    result.message ?? 'Nie udało się zapisać ogłoszenia.',
                );
                return;
            }

            onSuccess(result.announcement);
        });
    });

    return (
        <>
            {discardDialog}
            <Dialog
                open={open}
                onOpenChange={(nextOpen) =>
                    nextOpen ? onOpenChange(true) : close()
                }
            >
                <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Edytuj ogłoszenie</DialogTitle>
                        <DialogDescription>
                            Zmień treść ogłoszenia i zapisz.
                        </DialogDescription>
                    </DialogHeader>

                    <Form {...form}>
                        <form
                            method="post"
                            onSubmit={handleSave}
                            className="space-y-4 pt-2"
                            aria-label="Formularz edycji ogłoszenia"
                            noValidate
                        >
                            <InputFormField
                                control={form.control}
                                name="title"
                                label="Tytuł"
                                placeholder="Tytuł ogłoszenia..."
                                disabled={pending}
                                description={`${title.trim().length} / min. 10 - max. 150 znaków`}
                            />

                            <TextareaFormField
                                control={form.control}
                                name="content"
                                label="Treść"
                                placeholder="Treść ogłoszenia..."
                                rows={6}
                                disabled={pending}
                                description={`${content.trim().length} / min. 10 - max. 1000 znaków`}
                            />

                            <CheckboxFormField
                                control={form.control}
                                {...announcementPinnedField}
                                disabled={pending}
                            />

                            <DialogFooter sticky>
                                <Button
                                    type="button"
                                    variant="outline"
                                    onClick={close}
                                    disabled={pending}
                                >
                                    Anuluj
                                </Button>
                                <Button
                                    type="submit"
                                    disabled={!canSave || pending}
                                >
                                    Zapisz zmiany
                                    {pending && <Spinner />}
                                </Button>
                            </DialogFooter>
                        </form>
                    </Form>
                </DialogContent>
            </Dialog>
        </>
    );
};
