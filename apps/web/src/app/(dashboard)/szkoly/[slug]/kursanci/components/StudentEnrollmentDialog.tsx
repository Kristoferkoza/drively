'use client';

import { useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';
import {
    DateFieldFormField,
    InputFormField,
    PhoneFormField,
    SearchableSelectFormField,
} from '@/components/form-fields';

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';

import type { SchoolDetails } from '../../lib/schemas';
import { createStudentEnrollment } from '../lib/actions';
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
    const defaultFormValues = useMemo(
        () => ({
            schoolSlug,
            email: '',
            firstName: '',
            lastName: '',
            phone: '',
            offerUuid: offers.length === 1 ? offers[0].uuid : '',
            totalPrice: offers.length === 1 ? String(offers[0].basePrice) : '',
            startedAt: '',
            branchUuid: '',
        }),
        [offers, schoolSlug],
    );

    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: createStudentEnrollment,
            schema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });
    useFormStateToast(state, { onSuccess: closeDialogOnSuccess });

    const offerOptions = useMemo(
        () =>
            offers.map((offer) => ({
                value: offer.uuid,
                label: offer.label,
            })),
        [offers],
    );

    return (
        <EntityFormDialog
            isEditing={false}
            createTriggerLabel="Zapisz kursanta"
            title="Zapisz kursanta na kurs"
            description="Godziny teorii i praktyki biorą się z wybranego kursu w cenniku. Cena jest tą, którą uzgodniliście."
            submitLabel="Zapisz kursanta"
            open={open}
            setOpen={setOpen}
            pending={pending}
            form={form}
            formRef={formRef}
            handleSubmit={handleSubmit}
        >
            <input
                type="hidden"
                value={schoolSlug}
                {...form.register('schoolSlug')}
            />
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
                placeholder="4200"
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
