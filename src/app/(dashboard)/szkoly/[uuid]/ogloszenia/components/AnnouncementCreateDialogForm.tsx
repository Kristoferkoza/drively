'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';

import { toast } from 'sonner';

import { Button } from '@/components/ui/button';
import { DialogClose, DialogFooter } from '@/components/ui/dialog';
import {
    Form,
    // FormControl,
    // FormDescription,
    // FormField,
    // FormItem,
    // FormLabel,
    // FormMessage,
} from '@/components/ui/form';
// import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
// import { Textarea } from '@/components/ui/textarea';

import { useHookFormActionState } from '@/hooks/useHookFormActionState';

import { createAnnouncementSchema } from '../lib/schemas';
import { createAnnouncement } from '../lib/actions';

interface AnnouncementCreateDialogFormProps {
    setOpen(open: boolean): void;
}

export const AnnouncementCreateDialogForm = ({
    setOpen,
}: AnnouncementCreateDialogFormProps) => {
    const router = useRouter();

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createAnnouncement,
            schema: createAnnouncementSchema,
            defaultFormValues: {
                title: '',
                content: '',
                pinned: false,
                deadline: '',
            },
        });

    useEffect(() => {
        if (!state.success) {
            toast.success('Wystąpił niespodziewany błąd.', {
                description:
                    'Spróbuj ponownie za chwilę. Jeśli błąd nie zniknie - zgłoś nam ten błąd.',
            });
        }

        if (state.message) {
            toast.success(state.message, {
                description: state.description,
            });
        }

        setOpen(false);
        router.refresh();
    }, [state.success, state.message, state.description, router, setOpen]);

    return (
        <Form {...form}>
            <form
                onSubmit={handleSubmit}
                ref={formRef}
                className="space-y-6"
                aria-label="Formularz opisu zajęć"
            >
                {/* <FormField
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
                                {field.value?.trim().length ?? 0} / min. 10 -
                                max. 150 znaków
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                /> */}

                {/* <FormField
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
                                {field.value?.trim().length ?? 0} / min. 10 -
                                max. 1000 znaków
                            </FormDescription>
                            <FormMessage />
                        </FormItem>
                    )}
                /> */}

                <DialogFooter>
                    <DialogClose asChild>
                        <Button size="sm" variant="ghost" disabled={pending}>
                            Anuluj
                        </Button>
                    </DialogClose>
                    <Button size="sm" type="submit" disabled={pending}>
                        Oznacz do poprawy
                        {pending && <Spinner className="size-4" />}
                    </Button>
                </DialogFooter>
            </form>
        </Form>
    );
};
