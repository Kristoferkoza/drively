'use client';

import { useEffect, useRef } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { DatePicker } from '@/components/date-picker';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import {
    Form,
    FormControl,
    FormDescription,
    FormField,
    FormItem,
    FormLabel,
    FormMessage,
} from '@/components/ui/form';
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { createAnnouncement } from '../lib/actions';
import { createAnnouncementSchema } from '../lib/schemas';

interface AnnouncementCreateDialogFormProps {
    schoolUuid: string;
    setOpen(open: boolean): void;
}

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
            >
                <input type="hidden" {...form.register('schoolUuid')} />
                <FormField
                    control={form.control}
                    name="title"
                    render={({ field }) => (
                        <FormItem className="gap-2">
                            <FormLabel>Tytuł</FormLabel>
                            <FormControl>
                                <Input
                                    placeholder="Tytuł ogłoszenia..."
                                    {...field}
                                />
                            </FormControl>
                            <FormDescription>
                                {field.value.trim().length} / min. 10 - max. 150
                                znaków
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="content"
                    render={({ field }) => (
                        <FormItem className="gap-2">
                            <FormLabel>Treść</FormLabel>
                            <FormControl>
                                <Textarea
                                    placeholder="Treść ogłoszenia..."
                                    className="max-h-[40vh]"
                                    {...field}
                                />
                            </FormControl>
                            <FormDescription>
                                {field.value.trim().length} / min. 10 - max.
                                1000 znaków
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="deadline"
                    render={({ field }) => (
                        <FormItem className="gap-2">
                            <FormLabel>Termin publikacji</FormLabel>
                            <FormControl>
                                <DatePicker
                                    name={field.name}
                                    value={field.value}
                                    onValueChange={field.onChange}
                                    onBlur={field.onBlur}
                                    placeholder="Wybierz termin"
                                />
                            </FormControl>
                            <FormDescription>
                                Pole opcjonalne, jeśli schema na to pozwala.
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                />

                <FormField
                    control={form.control}
                    name="pinned"
                    render={({ field }) => (
                        <FormItem className="flex flex-row items-center justify-between rounded-lg border p-4">
                            <div className="space-y-1">
                                <FormLabel htmlFor="pinned">
                                    Przypnij ogłoszenie
                                </FormLabel>
                                <FormDescription>
                                    Przypięte ogłoszenie będzie widoczne wyżej
                                    na liście.
                                </FormDescription>
                            </div>

                            <FormControl>
                                <Checkbox
                                    id="pinned"
                                    checked={field.value}
                                    onCheckedChange={field.onChange}
                                />
                            </FormControl>
                        </FormItem>
                    )}
                />

                <DialogFooter>
                    <DialogClose asChild>
                        <Button size="sm" variant="ghost" disabled={pending}>
                            Anuluj
                        </Button>
                    </DialogClose>

                    <Button size="sm" type="submit" disabled={pending}>
                        Dodaj ogłoszenie
                        {pending && <Spinner className="size-4" />}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
};
