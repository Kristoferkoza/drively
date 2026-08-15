'use client';

import { useEffect, useMemo, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';

import { useCloseDialogOnSuccess } from '@/hooks/useCloseDialogOnSuccess';
import { useDialogFormReset } from '@/hooks/useDialogFormReset';
import { useFormStateToast } from '@/hooks/useFormStateToast';
import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { LicenseCategory } from '@/lib/category';
import { applyFieldErrors } from '@/lib/forms/applyFieldErrors';

import { createSchoolVehicle, updateSchoolVehicle } from '../lib/actions';
import { schoolVehicleFormSchema, type SchoolVehicle } from '../lib/schemas';
import { VehicleFormFields } from './vehicle-dialog/VehicleFormFields';
import { getVehicleFormDefaultValues } from './vehicle-dialog/vehicleFormDefaults';

interface VehicleDialogProps {
    schoolSlug: string;
    vehicle?: SchoolVehicle;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

export const VehicleDialog = ({
    schoolSlug,
    vehicle,
    triggerLabel,
    categories,
}: VehicleDialogProps) => {
    const [open, setOpen] = useState(false);
    const defaultFormValues = useMemo(
        () => getVehicleFormDefaultValues(schoolSlug, vehicle),
        [schoolSlug, vehicle],
    );
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: vehicle ? updateSchoolVehicle : createSchoolVehicle,
            schema: schoolVehicleFormSchema,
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

            <VehicleFormFields categories={categories} control={form.control} />
        </EntityFormDialog>
    );
};
