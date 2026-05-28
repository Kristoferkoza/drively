'use client';

import { useActionState, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';

import { Edit, Plus } from 'lucide-react';
import { toast } from 'sonner';

import { DatePicker } from '@/components/date-picker';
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
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { Textarea } from '@/components/ui/textarea';
import type { LicenseCategory } from '@/lib/category';
import type { FormState } from '@/types/formState';

import { createSchoolVehicle, updateSchoolVehicle } from '../lib/actions';
import type { SchoolVehicle } from '../lib/schemas';

const INITIAL_STATE: FormState = { success: false };

const selectClassName =
    'border-input bg-background ring-offset-background placeholder:text-muted-foreground focus-visible:ring-ring flex h-10 w-full rounded-md border px-3 py-2 text-sm focus-visible:ring-2 focus-visible:ring-offset-2 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-50';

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
                    <TriggerIcon className="size-4" aria-hidden="true" />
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
                        <div className="space-y-2">
                            <Label htmlFor="brand">Marka</Label>
                            <Input
                                id="brand"
                                name="brand"
                                defaultValue={vehicle?.brand ?? ''}
                                placeholder="np. Toyota"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="model">Model</Label>
                            <Input
                                id="model"
                                name="model"
                                defaultValue={vehicle?.model ?? ''}
                                placeholder="np. Yaris"
                                required
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="year">Rocznik</Label>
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
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="registrationNumber">
                                Numer rejestracyjny
                            </Label>
                            <Input
                                id="registrationNumber"
                                name="registrationNumber"
                                defaultValue={vehicle?.registrationNumber ?? ''}
                                placeholder="np. KR 123AB"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="licenseCategory">
                                Kategoria prawa jazdy
                            </Label>
                            <select
                                id="licenseCategory"
                                name="licenseCategory"
                                defaultValue={vehicle?.licenseCategory ?? 'B'}
                                className={selectClassName}
                            >
                                {categories.map((category) => (
                                    <option
                                        key={category.code}
                                        value={category.code}
                                    >
                                        {category.code} · {category.description}
                                    </option>
                                ))}
                            </select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="transmission">
                                Skrzynia biegów
                            </Label>
                            <select
                                id="transmission"
                                name="transmission"
                                defaultValue={vehicle?.transmission ?? 'MANUAL'}
                                className={selectClassName}
                            >
                                <option value="MANUAL">Manualna</option>
                                <option value="AUTOMATIC">Automatyczna</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="status">Status</Label>
                            <select
                                id="status"
                                name="status"
                                defaultValue={vehicle?.status ?? 'ACTIVE'}
                                className={selectClassName}
                            >
                                <option value="ACTIVE">Aktywny</option>
                                <option value="SERVICE">Serwis</option>
                                <option value="RETIRED">Wycofany</option>
                            </select>
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="inspectionValidUntil">
                                Przegląd ważny do
                            </Label>
                            <DatePicker
                                id="inspectionValidUntil"
                                name="inspectionValidUntil"
                                defaultValue={
                                    vehicle?.inspectionValidUntil ?? ''
                                }
                                placeholder="Wybierz datę przeglądu"
                            />
                        </div>

                        <div className="space-y-2">
                            <Label htmlFor="insuranceValidUntil">
                                Ubezpieczenie ważne do
                            </Label>
                            <DatePicker
                                id="insuranceValidUntil"
                                name="insuranceValidUntil"
                                defaultValue={
                                    vehicle?.insuranceValidUntil ?? ''
                                }
                                placeholder="Wybierz datę ubezpieczenia"
                            />
                        </div>
                    </div>

                    <div className="space-y-2">
                        <Label htmlFor="serviceNotes">Notatki serwisowe</Label>
                        <Textarea
                            id="serviceNotes"
                            name="serviceNotes"
                            defaultValue={vehicle?.serviceNotes ?? ''}
                            placeholder="np. Najbliższy serwis, uwagi techniczne, historia napraw."
                        />
                    </div>

                    <DialogFooter>
                        <Button type="submit" disabled={pending}>
                            {vehicle ? 'Zapisz zmiany' : 'Dodaj pojazd'}
                            {pending && <Spinner className="size-4" />}
                        </Button>
                    </DialogFooter>
                </form>
            </DialogContent>
        </Dialog>
    );
};
