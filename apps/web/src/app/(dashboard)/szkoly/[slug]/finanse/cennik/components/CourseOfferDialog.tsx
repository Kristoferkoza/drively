'use client';

import { useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';

import { useDialogForm } from '@/hooks/use-dialog-form';
import type { LicenseCategory } from '@/lib/category';

import { createCourseOffer, updateCourseOffer } from '../lib/actions';
import { courseOfferFormSchema, type CourseOffer } from '../lib/schemas';
import { CourseOfferBaseFields } from './CourseOfferBaseFields';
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
        () => getCourseOfferDefaultFormValues(schoolSlug, categories, offer),
        [categories, offer, schoolSlug],
    );

    const formState = useDialogForm({
        action: offer ? updateCourseOffer : createCourseOffer,
        schema: courseOfferFormSchema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form } = formState;

    return (
        <EntityFormDialog
            isEditing={Boolean(offer)}
            triggerLabel={triggerLabel}
            createTriggerLabel="Nowa oferta"
            title={offer ? 'Edytuj ofertę kursu' : 'Dodaj ofertę kursu'}
            description="Kategoria, cena bazowa, liczba godzin i miejsc. Warianty, weryfikację ceny i ustawienia sprzedaży zmienisz na stronie oferty, a dodatki w katalogu usług szkoły."
            submitLabel={offer ? 'Zapisz zmiany' : 'Dodaj ofertę'}
            formState={formState}
        >
            <CourseOfferBaseFields
                form={form}
                categories={categories}
                isEditing={Boolean(offer)}
                takenSeats={offer?.takenSeats}
            />
        </EntityFormDialog>
    );
};
