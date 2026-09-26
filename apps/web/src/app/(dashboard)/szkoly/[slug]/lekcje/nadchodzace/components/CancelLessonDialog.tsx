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

interface CancelLessonDialogProps {
    schoolSlug: string;
    lessonUuid: string;
    triggerClassName?: string;
}

export const CancelLessonDialog = ({
    schoolSlug,
    lessonUuid,
    triggerClassName,
}: CancelLessonDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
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
            <DialogTrigger asChild>
                <Button
                    size="sm"
                    variant="destructive"
                    icon={XCircle}
                    className={triggerClassName}
                >
                    Odwołaj
                </Button>
            </DialogTrigger>
            <DialogContent>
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
                        <input
                            type="hidden"
                            value={schoolSlug}
                            {...form.register('schoolSlug')}
                        />
                        <input
                            type="hidden"
                            value={lessonUuid}
                            {...form.register('lessonUuid')}
                        />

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
