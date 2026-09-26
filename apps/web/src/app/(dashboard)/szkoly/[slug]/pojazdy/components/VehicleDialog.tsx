'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import { EntityFormDialog } from '@/components/entity';

import { useDialogForm } from '@/hooks/use-dialog-form';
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
    openOnMount?: boolean;
}

export const VehicleDialog = ({
    schoolSlug,
    vehicle,
    triggerLabel,
    categories,
    branchChoices,
    openOnMount = false,
}: VehicleDialogProps) => {
    const [open, setOpen] = useState(false);
    const triggerRef = useRef<HTMLButtonElement>(null);

    useEffect(() => {
        // The table renders every row twice (table and cards) and the dialog
        // portals out of the hidden copy, so only the copy on screen opens
        // (`offsetParent` is null under `display: none`).
        if (openOnMount && triggerRef.current?.offsetParent) {
            setOpen(true);
        }
    }, [openOnMount]);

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
    const formState = useDialogForm({
        action: vehicle ? updateSchoolVehicle : createSchoolVehicle,
        schema,
        defaultFormValues,
        open,
        setOpen,
    });
    const { form, state } = formState;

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

    return (
        <EntityFormDialog
            isEditing={Boolean(vehicle)}
            triggerRef={triggerRef}
            triggerLabel={triggerLabel}
            createTriggerLabel="Dodaj pojazd"
            title={vehicle ? 'Edytuj pojazd' : 'Dodaj pojazd'}
            description="Uzupełnij dane floty widoczne dla pracowników i używane przy planowaniu jazd."
            submitLabel={vehicle ? 'Zapisz zmiany' : 'Dodaj pojazd'}
            withCancel={false}
            formState={formState}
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
