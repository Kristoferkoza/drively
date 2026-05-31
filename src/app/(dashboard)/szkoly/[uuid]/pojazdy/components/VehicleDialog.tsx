'use client';

import { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Edit, Plus } from 'lucide-react';
import { toast } from 'sonner';

import {
    DatePickerFormField,
    InputFormField,
    SingleSelectFormField,
    TextareaFormField,
} from '@/components/form-fields';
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

import { useHookFormActionState } from '@/hooks/useHookFormActionState';
import type { LicenseCategory } from '@/lib/category';

import { createSchoolVehicle, updateSchoolVehicle } from '../lib/actions';
import { schoolVehicleFormSchema, type SchoolVehicle } from '../lib/schemas';

interface VehicleDialogProps {
    schoolUuid: string;
    vehicle?: SchoolVehicle;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

const getCurrentYear = () => new Date().getFullYear();

export const VehicleDialog = ({
    schoolUuid,
    vehicle,
    triggerLabel,
    categories,
}: VehicleDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const { form, formRef, handleSubmit, state, pending } =
        useHookFormActionState({
            action: vehicle ? updateSchoolVehicle : createSchoolVehicle,
            schema: schoolVehicleFormSchema,
            defaultFormValues: {
                schoolUuid,
                vehicleUuid: vehicle?.uuid,
                brand: vehicle?.brand ?? '',
                model: vehicle?.model ?? '',
                year: vehicle?.year ?? getCurrentYear(),
                registrationNumber: vehicle?.registrationNumber ?? '',
                licenseCategory: vehicle?.licenseCategory ?? 'B',
                transmission: vehicle?.transmission ?? 'MANUAL',
                status: vehicle?.status ?? 'ACTIVE',
                inspectionValidUntil: vehicle?.inspectionValidUntil ?? '',
                insuranceValidUntil: vehicle?.insuranceValidUntil ?? '',
                serviceNotes: vehicle?.serviceNotes ?? '',
            },
        });
    const TriggerIcon = vehicle ? Edit : Plus;

    useEffect(() => {
        if (!state.message) return;

        if (state.success) {
            toast.success(state.message);
            setOpen(false);
            router.refresh();
        } else {
            toast.error(state.message);
        }
    }, [router, state.message, state.success]);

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
                        ref={formRef}
                        onSubmit={handleSubmit}
                        className="space-y-6"
                        noValidate
                    >
                        <input
                            type="hidden"
                            value={schoolUuid}
                            {...form.register('schoolUuid')}
                        />
                        {vehicle ? (
                            <input
                                type="hidden"
                                value={vehicle.uuid}
                                {...form.register('vehicleUuid')}
                            />
                        ) : null}

                        <div className="grid gap-4 sm:grid-cols-2">
                            <InputFormField
                                control={form.control}
                                name="brand"
                                label="Marka"
                                placeholder="np. Toyota"
                                required
                            />

                            <InputFormField
                                control={form.control}
                                name="model"
                                label="Model"
                                placeholder="np. Yaris"
                                required
                            />

                            <InputFormField
                                control={form.control}
                                name="year"
                                label="Rocznik"
                                type="number"
                                min={1950}
                                max={2100}
                                required
                            />

                            <InputFormField
                                control={form.control}
                                name="registrationNumber"
                                label="Numer rejestracyjny"
                                placeholder="np. KR 123AB"
                            />

                            <SingleSelectFormField
                                control={form.control}
                                name="licenseCategory"
                                label="Kategoria prawa jazdy"
                                options={categories.map((category) => ({
                                    value: category.code,
                                    label: `${category.code} · ${category.description}`,
                                }))}
                                showClearOption={false}
                            />

                            <SingleSelectFormField
                                control={form.control}
                                name="transmission"
                                label="Skrzynia biegów"
                                options={[
                                    { value: 'MANUAL', label: 'Manualna' },
                                    {
                                        value: 'AUTOMATIC',
                                        label: 'Automatyczna',
                                    },
                                ]}
                                showClearOption={false}
                            />

                            <SingleSelectFormField
                                control={form.control}
                                name="status"
                                label="Status"
                                options={[
                                    { value: 'ACTIVE', label: 'Aktywny' },
                                    { value: 'SERVICE', label: 'Serwis' },
                                    { value: 'RETIRED', label: 'Wycofany' },
                                ]}
                                showClearOption={false}
                            />

                            <DatePickerFormField
                                control={form.control}
                                name="inspectionValidUntil"
                                label="Przegląd ważny do"
                                placeholder="Wybierz datę przeglądu"
                            />

                            <DatePickerFormField
                                control={form.control}
                                name="insuranceValidUntil"
                                label="Ubezpieczenie ważne do"
                                placeholder="Wybierz datę ubezpieczenia"
                            />
                        </div>

                        <TextareaFormField
                            control={form.control}
                            name="serviceNotes"
                            label="Notatki serwisowe"
                            placeholder="np. Najbliższy serwis, uwagi techniczne, historia napraw."
                        />

                        <DialogFooter>
                            <Button type="submit" disabled={pending}>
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
