'use client';

import { useState } from 'react';
import { usePathname } from 'next/navigation';

import { InputFormField, TextareaFormField } from '@/components/form-fields';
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

import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import { cn } from '@/lib/cn';
import { submitSupportReportAction } from '@/lib/support/actions';
import {
    createPublicSupportReportSchema,
    createSupportReportSchema,
    type SupportSurface,
} from '@/lib/support/schemas';

interface SupportReportDialogProps {
    surface: SupportSurface;
    triggerClassName?: string;
}

/**
 * The one report channel every surface shares (L26-OPER-05). WEB_APP only
 * ever renders inside the authenticated dashboard, where the account is the
 * contact channel; WEB_PUBLIC cannot assume the visitor is signed in, so it
 * also asks for an e-mail.
 */
export const SupportReportDialog = ({
    surface,
    triggerClassName,
}: SupportReportDialogProps) => {
    const [open, setOpen] = useState(false);
    const pathname = usePathname();
    const isPublic = surface === 'WEB_PUBLIC';
    const schema = isPublic
        ? createPublicSupportReportSchema
        : createSupportReportSchema;

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: (prev, formData) =>
                submitSupportReportAction(surface, pathname, prev, formData),
            schema,
            defaultFormValues: { subject: '', message: '', contactEmail: '' },
        });

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset();
            setOpen(false);
        },
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <button
                    type="button"
                    className={cn('cursor-pointer', triggerClassName)}
                >
                    Zgłoś problem
                </button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-md">
                <DialogHeader>
                    <DialogTitle>Zgłoś problem</DialogTitle>
                    <DialogDescription>
                        Opisz, co się nie udało. Zespół zobaczy zgłoszenie i
                        odpowie najszybciej, jak to możliwe.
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
                        <InputFormField
                            control={form.control}
                            name="subject"
                            label="Temat"
                            maxLength={160}
                            disabled={pending}
                        />

                        <TextareaFormField
                            control={form.control}
                            name="message"
                            label="Opis problemu"
                            maxLength={4000}
                            placeholder="Co się stało, czego się spodziewałeś/aś..."
                            disabled={pending}
                        />

                        {isPublic && (
                            <InputFormField
                                control={form.control}
                                name="contactEmail"
                                type="email"
                                label="Twój e-mail"
                                description="Żebyśmy mogli odpowiedzieć."
                                disabled={pending}
                            />
                        )}

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={pending}
                                onClick={() => setOpen(false)}
                            >
                                Anuluj
                            </Button>
                            <Button type="submit" loading={pending}>
                                Wyślij zgłoszenie
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
