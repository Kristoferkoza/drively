'use client';

import { useEffect, useMemo, useState } from 'react';

import { useFormState } from 'react-hook-form';

import { EntityFormDialog } from '@/components/entity';
import {
    DateFieldFormField,
    InputFormField,
    PhoneFormField,
    SearchableSelectFormField,
} from '@/components/form-fields';

import { useDialogForm } from '@/hooks/use-dialog-form';
import { formatMoney } from '@/lib/formatters/money';
import { onlyItem } from '@/utils/only-item';

import type { SchoolDetails } from '../../lib/schemas';
import { createStudentEnrollment } from '../lib/actions/course';
import { studentEnrollmentCreateFormSchema } from '../lib/schemas/enrollment';

export interface EnrollableCourseOption {
    uuid: string;
    label: string;
    basePrice: number;
}

// Only the person, the course, the price and the start date. The instalment
// schedule is agreed afterwards where that component already lives: a second one
// here would leave two places creating instalments and one of them would rot.
export const StudentEnrollmentDialog = ({
    schoolSlug,
    offers,
    branchChoices,
}: {
    schoolSlug: string;
    offers: EnrollableCourseOption[];
    // The branches this office has to choose between; empty means
    // the backend files the enrolment in the office's own branch by itself.
    branchChoices: SchoolDetails['branchChoices'];
}) => {
    const [open, setOpen] = useState(false);
    const schema = useMemo(
        () =>
            branchChoices.length > 0
                ? studentEnrollmentCreateFormSchema.refine(
                      (value) => Boolean(value.branchUuid),
                      {
                          path: ['branchUuid'],
                          message: 'Wybierz oddział, do którego trafi zapis.',
                      },
                  )
                : studentEnrollmentCreateFormSchema,
        [branchChoices.length],
    );
    const defaultFormValues = useMemo(() => {
        const onlyOffer = onlyItem(offers);
        return {
            schoolSlug,
            email: '',
            firstName: '',
            lastName: '',
            phone: '',
            birthDate: '',
            offerUuid: onlyOffer?.uuid ?? '',
            totalPrice: onlyOffer ? String(onlyOffer.basePrice) : '',
            startedAt: '',
            branchUuid: '',
        };
    }, [offers, schoolSlug]);

    const formState = useDialogForm({
        action: createStudentEnrollment,
        schema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form } = formState;
    const { dirtyFields } = useFormState({
        control: form.control,
        name: 'totalPrice',
    });
    const priceTyped = Boolean(dirtyFields.totalPrice);

    // The price follows the chosen course until somebody types the one agreed.
    useEffect(() => {
        if (priceTyped) return;
        const subscription = form.watch((values, { name }) => {
            if (name !== 'offerUuid') return;
            const offer = offers.find((item) => item.uuid === values.offerUuid);
            if (offer) form.setValue('totalPrice', String(offer.basePrice));
        });
        return () => subscription.unsubscribe();
    }, [form, offers, priceTyped]);

    const offerOptions = useMemo(
        () =>
            offers.map((offer) => ({
                value: offer.uuid,
                label: offer.label,
                // A hint is never truncated, so the price stays readable on a phone.
                hint: formatMoney(offer.basePrice),
            })),
        [offers],
    );

    return (
        <EntityFormDialog
            isEditing={false}
            createTriggerLabel="Zapisz kursanta"
            title="Zapisz kursanta na kurs"
            description="Godziny teorii i praktyki biorą się z wybranego kursu w cenniku. Cenę wpisz taką, jaką uzgodniliście z kursantem."
            submitLabel="Zapisz kursanta"
            formState={formState}
        >
            <InputFormField
                control={form.control}
                name="email"
                label="Adres e-mail kursanta"
                placeholder="kursant@example.com"
                inputMode="email"
            />
            <InputFormField
                control={form.control}
                name="firstName"
                label="Imię"
                placeholder="Anna"
            />
            <InputFormField
                control={form.control}
                name="lastName"
                label="Nazwisko"
                placeholder="Kowalska"
            />
            <PhoneFormField
                control={form.control}
                name="phone"
                label="Telefon (opcjonalnie)"
            />
            <DateFieldFormField
                control={form.control}
                name="birthDate"
                label="Data urodzenia (opcjonalnie)"
                description="Niepełnoletni kursant potrzebuje zgody rodzica lub opiekuna."
            />
            {branchChoices.length > 0 && (
                <SearchableSelectFormField
                    control={form.control}
                    name="branchUuid"
                    label="Oddział"
                    description="Pracujesz w kilku oddziałach, więc wskaż, do którego trafia ten zapis."
                    options={branchChoices.map((branch) => ({
                        value: branch.uuid,
                        label: branch.name,
                    }))}
                    placeholder="Wybierz oddział"
                    searchPlaceholder="Szukaj oddziału"
                    emptyText="Nie znaleźliśmy takiego oddziału."
                    showClearOption={false}
                />
            )}
            <SearchableSelectFormField
                control={form.control}
                name="offerUuid"
                label="Kurs z cennika"
                options={offerOptions}
                searchPlaceholder="Szukaj kursu"
                emptyText="Nie znaleźliśmy takiego kursu."
                showClearOption={false}
            />
            <InputFormField
                control={form.control}
                name="totalPrice"
                label="Uzgodniona cena (zł)"
                description="Cena z cennika. Zmień ją, jeśli umówiliście się inaczej."
                inputMode="decimal"
            />
            <DateFieldFormField
                control={form.control}
                name="startedAt"
                label="Data rozpoczęcia (domyślnie dzisiaj)"
            />
        </EntityFormDialog>
    );
};
