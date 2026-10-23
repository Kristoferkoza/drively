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

type VehicleDialogProps = {
    schoolSlug: string;
    triggerLabel?: string;
    categories: LicenseCategory[];
    openOnMount?: boolean;
} &
    // Editing never moves a vehicle between branches, so only adding asks.
    (
        | { vehicle: SchoolVehicle; branchChoices?: never }
        // Empty means the backend files the new vehicle without asking.
        | { vehicle?: never; branchChoices: SchoolDetails['branchChoices'] }
    );

export const VehicleDialog = ({
    schoolSlug,
    vehicle,
    triggerLabel,
    categories,
    branchChoices = [],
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
    const asksForBranch = branchChoices.length > 0;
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
            <VehicleFormFields
                categories={categories}
                control={form.control}
                branchChoices={branchChoices}
            />
        </EntityFormDialog>
    );
};
