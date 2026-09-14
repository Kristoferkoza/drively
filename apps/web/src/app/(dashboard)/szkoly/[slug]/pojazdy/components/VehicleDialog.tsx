'use client';

import { useEffect, useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';

import { useCloseDialogOnSuccess } from '@/hooks/use-close-dialog-on-success';
import { useDialogFormReset } from '@/hooks/use-dialog-form-reset';
import { useFormStateToast } from '@/hooks/use-form-state-toast';
import { useHookFormActionState } from '@/hooks/use-hook-form-action-state';
import type { LicenseCategory } from '@/lib/category';
import { applyFieldErrors } from '@/lib/forms/apply-field-errors';

import type { SchoolDetails } from '../../lib/schemas';
import { createSchoolVehicle, updateSchoolVehicle } from '../lib/actions';
import { schoolVehicleFormSchema, type SchoolVehicle } from '../lib/schemas';
import { VehicleFormFields } from './vehicle-dialog/VehicleFormFields';
import { getVehicleFormDefaultValues } from './vehicle-dialog/vehicle-form-defaults';

interface VehicleDialogProps {
    schoolSlug: string;
    vehicle?: SchoolVehicle;
    triggerLabel?: string;
    categories: LicenseCategory[];
    // The branches this office has to choose between when adding a
    // vehicle. Empty means the backend files it without asking. Editing never
    // moves a vehicle between branches, so the field is offered on create only.
    branchChoices: SchoolDetails['branchChoices'];
}

export const VehicleDialog = ({
    schoolSlug,
    vehicle,
    triggerLabel,
    categories,
    branchChoices,
}: VehicleDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => getVehicleFormDefaultValues(schoolSlug, vehicle),
        [schoolSlug, vehicle],
    );
    const asksForBranch = !vehicle && branchChoices.length > 0;
    const schema = useMemo(
        () =>
            asksForBranch
                ? schoolVehicleFormSchema.refine(
                      (value) => Boolean(value.branchUuid),
                      {
                          path: ['branchUuid'],
                          message: 'Wybierz oddział, do którego trafi pojazd.',
                      },
                  )
                : schoolVehicleFormSchema,
        [asksForBranch],
    );
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: vehicle ? updateSchoolVehicle : createSchoolVehicle,
            schema,
            defaultFormValues,
        });

    const closeDialogOnSuccess = useCloseDialogOnSuccess({ setOpen });

    useDialogFormReset({ form, open, values: defaultFormValues });

    useEffect(() => {
        applyFieldErrors(form, state.fieldErrors, {
            brand: 'brand',
            model: 'model',
            year: 'year',
            registrationNumber: 'registrationNumber',
            licenseCategory: 'licenseCategory',
            transmission: 'transmission',
            status: 'status',
            inspectionValidUntil: 'inspectionValidUntil',
            insuranceValidUntil: 'insuranceValidUntil',
            autocascoValidUntil: 'autocascoValidUntil',
            serviceNotes: 'serviceNotes',
            branchUuid: 'branchUuid',
        });
    }, [form, state.fieldErrors]);

    useFormStateToast(state, {
        onSuccess: closeDialogOnSuccess,
    });

    return (
        <EntityFormDialog
            isEditing={Boolean(vehicle)}
            triggerLabel={triggerLabel}
            createTriggerLabel="Dodaj pojazd"
            title={vehicle ? 'Edytuj pojazd' : 'Dodaj pojazd'}
            description="Uzupełnij dane floty widoczne dla pracowników i używane przy planowaniu jazd."
            submitLabel={vehicle ? 'Zapisz zmiany' : 'Dodaj pojazd'}
            withCancel={false}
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
            {vehicle && (
                <input
                    type="hidden"
                    value={vehicle.uuid}
                    {...form.register('vehicleUuid')}
                />
            )}

            <VehicleFormFields
                categories={categories}
                control={form.control}
                branchChoices={asksForBranch ? branchChoices : []}
            />
        </EntityFormDialog>
    );
};
