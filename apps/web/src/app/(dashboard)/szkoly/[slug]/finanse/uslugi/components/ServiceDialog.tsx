'use client';

import { useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';

import { useDialogForm } from '@/hooks/use-dialog-form';
import type { LicenseCategory } from '@/lib/category';

import { createSchoolService, updateSchoolService } from '../lib/actions';
import { schoolServiceFormSchema, type SchoolService } from '../lib/schemas';
import { ServiceFormFields } from './service-dialog/ServiceFormFields';
import { getSchoolServiceDefaultFormValues } from './service-dialog/service-form-defaults';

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
    const { form, formRef, handleSubmit, pending } = useDialogForm({
        action: service ? updateSchoolService : createSchoolService,
        schema: schoolServiceFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });

    return (
        <EntityFormDialog
            isEditing={Boolean(service)}
            triggerLabel={triggerLabel}
            createTriggerLabel="Nowa usługa"
            title={service ? 'Edytuj usługę' : 'Dodaj usługę'}
            description="Skonfiguruj usługę dodatkową szkoły, jej dostępność, ceny oraz progi ilościowe."
            submitLabel={service ? 'Zapisz zmiany' : 'Dodaj usługę'}
            contentClassName="sm:max-w-4xl lg:max-w-6xl"
            open={open}
            setOpen={setOpen}
            pending={pending}
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <ServiceFormFields
                form={form}
                categories={categories}
                isEditing={Boolean(service)}
            />
        </EntityFormDialog>
    );
};
