'use client';

import { useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import type { LicenseCategory } from '@/lib/category';

import { createCourseOffer, updateCourseOffer } from '../lib/actions';
import { courseOfferFormSchema, type CourseOffer } from '../lib/schemas';
import { CourseOfferBaseFields } from './CourseOfferBaseFields';
import { CourseOfferFlagsFields } from './CourseOfferFlagsFields';
import { CourseOfferVariantsFields } from './CourseOfferVariantsFields';
import { CourseOfferVerificationFields } from './CourseOfferVerificationFields';
import { getCourseOfferDefaultFormValues } from './course-offer-defaults';

interface CourseOfferDialogProps {
    schoolSlug: string;
    offer?: CourseOffer;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

export const CourseOfferDialog = ({
    schoolSlug,
    offer,
    triggerLabel,
    categories,
}: CourseOfferDialogProps) => {
    const [open, setOpen] = useState(false);

    const defaultFormValues = useMemo(
        () => getCourseOfferDefaultFormValues(schoolSlug, offer),
        [offer, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: offer ? updateCourseOffer : createCourseOffer,
            schema: courseOfferFormSchema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

    return (
        <EntityFormDialog
            isEditing={Boolean(offer)}
            triggerLabel={triggerLabel}
            createTriggerLabel="Nowa oferta"
            title={offer ? 'Edytuj ofertę kursu' : 'Dodaj ofertę kursu'}
            description="Uzupełnij kategorię, cenę bazową, liczbę godzin oraz warianty widoczne w publicznej wyszukiwarce. Dodatki do kursu skonfigurujesz w katalogu usług szkoły."
            submitLabel={offer ? 'Zapisz zmiany' : 'Dodaj ofertę'}
            open={open}
            setOpen={setOpen}
            pending={pending}
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <CourseOfferBaseFields
                form={form}
                categories={categories}
                isEditing={Boolean(offer)}
                takenSeats={offer?.takenSeats}
            />
            <CourseOfferFlagsFields form={form} />
            <CourseOfferVerificationFields form={form} />
            <CourseOfferVariantsFields form={form} />
        </EntityFormDialog>
    );
};
