'use client';

import { useMemo, useState } from 'react';

import { Edit, Plus } from 'lucide-react';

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

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useDialogFormReset } from '@/hooks/useDialogFormReset';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { LicenseCategory } from '@/lib/category';

import { createSchoolService, updateSchoolService } from '../lib/actions';
import { schoolServiceFormSchema, type SchoolService } from '../lib/schemas';
import { ServiceFormFields } from './service-dialog/ServiceFormFields';
import { getSchoolServiceDefaultFormValues } from './service-dialog/serviceFormDefaults';

interface ServiceDialogProps {
    schoolSlug: string;
    service?: SchoolService;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

export const ServiceDialog = ({
    schoolSlug,
    service,
    triggerLabel,
    categories,
}: ServiceDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => getSchoolServiceDefaultFormValues(schoolSlug, service),
        [schoolSlug, service],
    );
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: service ? updateSchoolService : createSchoolService,
            schema: schoolServiceFormSchema,
            defaultFormValues,
        });
    const TriggerIcon = service ? Edit : Plus;

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

    return (
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant={service ? 'outline' : 'default'}>
                    <TriggerIcon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    {triggerLabel ?? (service ? 'Edytuj' : 'Nowa usługa')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-4xl">
                <DialogHeader>
                    <DialogTitle>
                        {service ? 'Edytuj usługę' : 'Dodaj usługę'}
                    </DialogTitle>
                    <DialogDescription>
                        Skonfiguruj usługę dodatkową szkoły, jej dostępność,
                        ceny oraz progi ilościowe.
                    </DialogDescription>
                </DialogHeader>

                <Form {...form}>
                    <form
                        method="post"
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <ServiceFormFields
                            form={form}
                            categories={categories}
                            isEditing={Boolean(service)}
                        />

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="ghost"
                                disabled={pending}
                                onClick={() => setOpen(false)}
                            >
                                Anuluj
                            </Button>
                            <Button type="submit" disabled={pending}>
                                {service ? 'Zapisz zmiany' : 'Dodaj usługę'}
                                {pending && <Spinner />}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
