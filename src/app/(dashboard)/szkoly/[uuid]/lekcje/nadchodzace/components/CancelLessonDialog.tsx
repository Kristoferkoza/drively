'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { XCircle } from 'lucide-react';
import { toast } from 'sonner';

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
import { Spinner } from '@/components/ui/spinner';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { cancelLessonAction } from '../../lib/actions';
import { cancelLessonSchema } from '../../lib/schemas';

interface CancelLessonDialogProps {
    schoolUuid: string;
    lessonUuid: string;
}

export const CancelLessonDialog = ({
    schoolUuid,
    lessonUuid,
}: CancelLessonDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: cancelLessonAction,
            schema: cancelLessonSchema,
            defaultFormValues: {
                schoolUuid,
                lessonUuid,
                reason: '',
            },
        });

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            form.reset({ schoolUuid, lessonUuid, reason: '' });
            setOpen(false);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [form, lessonUuid, router, schoolUuid, state.message, state.success]);

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant="destructive">
                    <XCircle className="size-4" aria-hidden="true" />
                    Odwołaj
                </Button>
            </DialogTrigger>
            <DialogContent>
                <DialogHeader>
                    <DialogTitle>Odwołaj jazdę</DialogTitle>
                    <DialogDescription>
                        Podaj powód odwołania. Kursant zobaczy go w
                        powiadomieniu i historii lekcji.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-4"
                        noValidate
                    >
                        <input
                            type="hidden"
                            value={schoolUuid}
                            {...form.register('schoolUuid')}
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
                                disabled={pending}
                            >
                                {pending && <Spinner />}
                                Odwołaj jazdę
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
