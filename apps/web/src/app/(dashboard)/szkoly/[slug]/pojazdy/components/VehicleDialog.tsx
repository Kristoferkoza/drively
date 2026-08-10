'use client';

import { useEffect, useMemo, useState } from 'react';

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
    const TriggerIcon = vehicle ? Edit : Plus;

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
        <Dialog open={open} onOpenChange={setOpen}>
            <DialogTrigger asChild>
                <Button size="sm" variant={vehicle ? 'outline' : 'default'}>
                    <TriggerIcon
                        className="size-4 shrink-0"
                        aria-hidden="true"
                    />
                    {triggerLabel ?? (vehicle ? 'Edytuj' : 'Dodaj pojazd')}
                </Button>
            </DialogTrigger>
            <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
                <DialogHeader>
                    <DialogTitle>
                        {vehicle ? 'Edytuj pojazd' : 'Dodaj pojazd'}
                    </DialogTitle>
                    <DialogDescription>
                        Uzupełnij dane floty widoczne dla pracowników i używane
                        przy planowaniu jazd.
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
                        />

                        <DialogFooter>
                            <Button
                                type="submit"
                                className="w-full sm:w-auto"
                                disabled={pending}
                            >
                                {vehicle ? 'Zapisz zmiany' : 'Dodaj pojazd'}
                                {pending && <Spinner />}
                            </Button>
                        </DialogFooter>
                    </form>
                </Form>
            </DialogContent>
        </Dialog>
    );
};
