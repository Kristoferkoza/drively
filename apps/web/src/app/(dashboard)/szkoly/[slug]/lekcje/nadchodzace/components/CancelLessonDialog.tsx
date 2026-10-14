'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';

import { XCircle } from 'lucide-react';

import { TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import { cancelLessonAction } from '../../lib/actions/lesson';
import { cancelLessonSchema } from '../../lib/schemas';
import type { MenuOpenedDialog } from './lesson-action-dialog';

interface CancelLessonDialogProps {
    schoolSlug: string;
    lessonUuid: string;
    triggerClassName?: string;
    /** Opened from a menu: no trigger of its own. */
    menu?: MenuOpenedDialog;
}

export const CancelLessonDialog = ({
    schoolSlug,
    lessonUuid,
    triggerClassName,
    menu,
}: CancelLessonDialogProps) => {
    const router = useRouter();
    const [ownOpen, setOwnOpen] = useState(false);
    const open = menu?.open ?? ownOpen;
    const setOpen = menu?.onOpenChange ?? setOwnOpen;
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: cancelLessonAction,
            schema: cancelLessonSchema,
            defaultFormValues: {
                schoolSlug,
                lessonUuid,
                reason: '',
            },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset({ schoolSlug, lessonUuid, reason: '' });
            setOpen(false);
            router.refresh();
        },
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            {!menu && (
                <DialogTrigger asChild>
                    <Button
                        size="sm"
                        variant="destructive-outline"
                        icon={XCircle}
                        className={triggerClassName}
                    >
                        Odwołaj
                    </Button>
                </DialogTrigger>
            )}
            <DialogContent onCloseAutoFocus={menu?.onCloseAutoFocus}>
                <DialogHeader>
                    <DialogTitle>Odwołaj jazdę</DialogTitle>
                    <DialogDescription>
                        Jazda nie zostanie zaliczona, a jej termin i
                        zarezerwowane godziny praktyki kursanta się zwolnią.
                        Podaj powód odwołania. Kursant zobaczy go w
                        powiadomieniu i historii lekcji.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <TextareaFormField
                            control={form.control}
                            name="reason"
                            label="Powód"
                            minLength={5}
                            maxLength={255}
                            placeholder="np. Instruktor jest niedostępny w tym terminie."
                        />

                        <DialogFooter>
                            <Button
                                type="submit"
                                variant="destructive"
                                loading={pending}
                            >
                                Odwołaj jazdę
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
