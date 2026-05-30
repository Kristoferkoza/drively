'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Edit, Plus } from 'lucide-react';
import { toast } from 'sonner';

import { DatePicker } from '@/components/date-picker';
import { FormControlGroup } from '@/components/form-controls';
import { SingleSelect } from '@/components/select';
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
import { Input } from '@/components/ui/input';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';

import type { LicenseCategory } from '@/lib/category';
import type { FormState } from '@/types/formState';

import { createSchoolVehicle, updateSchoolVehicle } from '../lib/actions';
import type { SchoolVehicle } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };

interface VehicleDialogProps {
    schoolUuid: string;
    vehicle?: SchoolVehicle;
    triggerLabel?: string;
    categories: LicenseCategory[];
}

export const VehicleDialog = ({
    schoolUuid,
    vehicle,
    triggerLabel,
    categories,
}: VehicleDialogProps) => {
    const router = useRouter();
    const [open, setOpen] = useState(false);
    const [state, formAction, pending] = useActionState(
        vehicle ? updateSchoolVehicle : createSchoolVehicle,
        INITIAL_STATE,
    );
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

                <form action={formAction} className="space-y-6">
                    <input type="hidden" name="schoolUuid" value={schoolUuid} />
                    {vehicle && (
                        <input
                            type="hidden"
                            name="vehicleUuid"
                            value={vehicle.uuid}
                        />
                    )}

                    <div className="grid gap-4 sm:grid-cols-2">
                        <FormControlGroup id="brand" label="Marka">
                            <Input
                                id="brand"
                                name="brand"
                                defaultValue={vehicle?.brand ?? ''}
                                placeholder="np. Toyota"
                                required
                            />
                        </FormControlGroup>

                        <FormControlGroup id="model" label="Model">
                            <Input
                                id="model"
                                name="model"
                                defaultValue={vehicle?.model ?? ''}
                                placeholder="np. Yaris"
                                required
                            />
                        </FormControlGroup>

                        <FormControlGroup id="year" label="Rocznik">
                            <Input
                                id="year"
                                name="year"
                                type="number"
                                min={1950}
                                max={2100}
                                defaultValue={
                                    vehicle?.year ?? new Date().getFullYear()
                                }
                                required
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="registrationNumber"
                            label="Numer rejestracyjny"
                        >
                            <Input
                                id="registrationNumber"
                                name="registrationNumber"
                                defaultValue={vehicle?.registrationNumber ?? ''}
                                placeholder="np. KR 123AB"
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="licenseCategory"
                            label="Kategoria prawa jazdy"
                        >
                            <SingleSelect
                                id="licenseCategory"
                                name="licenseCategory"
                                label="Kategoria prawa jazdy"
                                showLabel={false}
                                options={categories.map((category) => ({
                                    value: category.code,
                                    label: `${category.code} · ${category.description}`,
                                }))}
                                defaultValue={vehicle?.licenseCategory ?? 'B'}
                                showClearOption={false}
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="transmission"
                            label="Skrzynia biegów"
                        >
                            <SingleSelect
                                id="transmission"
                                name="transmission"
                                label="Skrzynia biegów"
                                showLabel={false}
                                options={[
                                    { value: 'MANUAL', label: 'Manualna' },
                                    {
                                        value: 'AUTOMATIC',
                                        label: 'Automatyczna',
                                    },
                                ]}
                                defaultValue={vehicle?.transmission ?? 'MANUAL'}
                                showClearOption={false}
                            />
                        </FormControlGroup>

                        <FormControlGroup id="status" label="Status">
                            <SingleSelect
                                id="status"
                                name="status"
                                label="Status"
                                showLabel={false}
                                options={[
                                    { value: 'ACTIVE', label: 'Aktywny' },
                                    { value: 'SERVICE', label: 'Serwis' },
                                    { value: 'RETIRED', label: 'Wycofany' },
                                ]}
                                defaultValue={vehicle?.status ?? 'ACTIVE'}
                                showClearOption={false}
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="inspectionValidUntil"
                            label="Przegląd ważny do"
                        >
                            <DatePicker
                                id="inspectionValidUntil"
                                name="inspectionValidUntil"
                                defaultValue={
                                    vehicle?.inspectionValidUntil ?? ''
                                }
                                placeholder="Wybierz datę przeglądu"
                            />
                        </FormControlGroup>

                        <FormControlGroup
                            id="insuranceValidUntil"
                            label="Ubezpieczenie ważne do"
                        >
                            <DatePicker
                                id="insuranceValidUntil"
                                name="insuranceValidUntil"
                                defaultValue={
                                    vehicle?.insuranceValidUntil ?? ''
                                }
                                placeholder="Wybierz datę ubezpieczenia"
                            />
                        </FormControlGroup>
                    </div>

                    <FormControlGroup
                        id="serviceNotes"
                        label="Notatki serwisowe"
                    >
                        <Textarea
                            id="serviceNotes"
                            name="serviceNotes"
                            defaultValue={vehicle?.serviceNotes ?? ''}
                            placeholder="np. Najbliższy serwis, uwagi techniczne, historia napraw."
                        />
                    </FormControlGroup>

                    <DialogFooter>
                        <Button type="submit" disabled={pending}>
                            {vehicle ? 'Zapisz zmiany' : 'Dodaj pojazd'}
                            {pending && <Spinner />}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
