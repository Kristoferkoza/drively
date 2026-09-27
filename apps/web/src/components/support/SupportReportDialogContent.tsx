'use client';

import { useEffect, useState } from 'react';
import { usePathname } from 'next/navigation';

import { InputFormField, TextareaFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';
import {
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Form } from '@/components/ui/form';

import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import {
    getSupportReportContactAction,
    submitSupportReportAction,
} from '@/lib/support/actions';
import {
    getSupportReportSchema,
    type SupportSurface,
} from '@/lib/support/schemas';

interface SupportReportDialogContentProps {
    surface: SupportSurface;
    onClose: () => void;
}

// The session, not the screen, decides the e-mail field: a public page can have
// a signed-in reader and the sign-in page a guest. `undefined` while it is asked.
export const SupportReportDialogContent = ({
    surface,
    onClose,
}: SupportReportDialogContentProps) => {
    const pathname = usePathname();
    const [accountEmail, setAccountEmail] = useState<string | null>();
    const signedIn = Boolean(accountEmail);

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: (prev, formData) =>
                submitSupportReportAction(surface, pathname, prev, formData),
            schema: getSupportReportSchema(signedIn),
            defaultFormValues: { subject: '', message: '', contactEmail: '' },
        });

    useEffect(() => {
        void getSupportReportContactAction().then((email) => {
            setAccountEmail(email);
            // The reply goes to the account unless the reader types another address.
            if (email) form.setValue('contactEmail', email);
        });
    }, [form]);

    useFormStateToast(state, {
        onSuccess: () => {
            form.reset({
                subject: '',
                message: '',
                contactEmail: accountEmail ?? '',
            });
            onClose();
        },
    });

    return (
        <DialogContent className="sm:max-w-md">
            <DialogHeader>
                <DialogTitle>Zgłoś problem</DialogTitle>
                <DialogDescription>
                    Opisz, co się nie udało. Zespół zobaczy zgłoszenie i odpowie
                    najszybciej, jak to możliwe.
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

                    {accountEmail !== undefined && (
                        <InputFormField
                            control={form.control}
                            name="contactEmail"
                            type="email"
                            label={
                                signedIn
                                    ? 'E-mail do odpowiedzi (opcjonalnie)'
                                    : 'Twój e-mail'
                            }
                            description={
                                signedIn
                                    ? 'Domyślnie adres Twojego konta.'
                                    : 'Żebyśmy mogli odpowiedzieć.'
                            }
                            disabled={pending}
                        />
                    )}

                    <DialogFooter>
                        <Button
                            type="button"
                            variant="ghost"
                            disabled={pending}
                            onClick={onClose}
                        >
                            Anuluj
                        </Button>
                        <Button
                            type="submit"
                            loading={pending}
                            disabled={accountEmail === undefined}
                        >
                            Wyślij zgłoszenie
                        </Button>
                    </DialogFooter>
                </form>
            </Form>
        </DialogContent>
    );
};
