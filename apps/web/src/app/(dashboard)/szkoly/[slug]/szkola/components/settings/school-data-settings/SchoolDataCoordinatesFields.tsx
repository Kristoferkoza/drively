'use client';

import { useState } from 'react';

import { MapPin } from 'lucide-react';
import { useFormContext, type Control } from 'react-hook-form';

import { InputFormField } from '@/components/form-fields';
import { Button } from '@/components/ui/button';

import type { SchoolSettingsDataUpdateInput } from '../../../lib/settings/schemas';

interface SchoolDataCoordinatesFieldsProps {
    control: Control<SchoolSettingsDataUpdateInput>;
    disabled: boolean;
}

type LookupState =
    | { status: 'idle' }
    | { status: 'pending' }
    | { status: 'found'; label: string }
    | { status: 'error'; message: string };

const buildAddressParams = (values: {
    street?: string;
    postalCode?: string;
    city?: string;
}) =>
    new URLSearchParams({
        ulica: values.street?.trim() ?? '',
        kod: values.postalCode?.trim() ?? '',
        miasto: values.city?.trim() ?? '',
    });

/**
 * Coordinates come from the address, not from the keyboard.
 *
 * Typing latitude and longitude by hand asked a driving school to copy numbers
 * out of another map application, which the owner called bad UX in the phase 7
 * audit (note 18). The address is already in this form, so the button turns it
 * into a point. The two number fields stay editable on purpose: a new estate or
 * a building without a number is exactly the case the geocoder misses, and
 * without them that school would have no way to place itself at all.
 */
export const SchoolDataCoordinatesFields = ({
    control,
    disabled,
}: SchoolDataCoordinatesFieldsProps) => {
    const { getValues, setValue } =
        useFormContext<SchoolSettingsDataUpdateInput>();
    const [lookup, setLookup] = useState<LookupState>({ status: 'idle' });

    const findCoordinates = async () => {
        const params = buildAddressParams(getValues());
        if (![...params.values()].some(Boolean)) {
            setLookup({
                status: 'error',
                message: 'Uzupełnij najpierw adres szkoły.',
            });
            return;
        }

        setLookup({ status: 'pending' });

        try {
            const response = await fetch(`/api/geokodowanie?${params}`);
            const payload = await response.json();

            if (!response.ok) {
                setLookup({
                    status: 'error',
                    message:
                        typeof payload?.detail === 'string'
                            ? payload.detail
                            : 'Nie udało się ustalić współrzędnych.',
                });
                return;
            }

            // `shouldDirty` so the form knows there is something to save, and
            // the submit button stops looking like nothing happened.
            setValue('latitude', String(payload.latitude), {
                shouldDirty: true,
            });
            setValue('longitude', String(payload.longitude), {
                shouldDirty: true,
            });
            setLookup({ status: 'found', label: String(payload.label) });
        } catch {
            setLookup({
                status: 'error',
                message: 'Nie udało się połączyć z wyszukiwarką adresów.',
            });
        }
    };

    return (
        <div className="space-y-3 sm:col-span-2">
            <div className="flex flex-wrap items-center gap-3">
                <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    icon={MapPin}
                    onClick={findCoordinates}
                    disabled={disabled}
                    loading={lookup.status === 'pending'}
                >
                    Ustal położenie z adresu
                </Button>
                <p className="text-muted-foreground text-sm">
                    Wpisz adres powyżej, a współrzędne uzupełnimy za Ciebie.
                </p>
            </div>

            <p
                aria-live="polite"
                className={
                    lookup.status === 'error'
                        ? 'text-danger-text text-sm'
                        : 'text-muted-foreground text-sm'
                }
            >
                {lookup.status === 'found'
                    ? `Znaleziono: ${lookup.label}`
                    : lookup.status === 'error'
                      ? lookup.message
                      : ''}
            </p>

            <div className="grid gap-4 sm:grid-cols-2">
                <InputFormField
                    control={control}
                    name="latitude"
                    label="Szerokość geograficzna"
                    type="number"
                    step="0.000001"
                    inputMode="decimal"
                    disabled={disabled}
                    placeholder="np. 52.229700"
                    description="Uzupełniana z adresu. Popraw ręcznie tylko wtedy, gdy wyszukiwarka wskaże złe miejsce."
                />

                <InputFormField
                    control={control}
                    name="longitude"
                    label="Długość geograficzna"
                    type="number"
                    step="0.000001"
                    inputMode="decimal"
                    disabled={disabled}
                    placeholder="np. 21.013200"
                    description="Razem z szerokością pokazuje szkołę na mapie i pozwala filtrować wyniki po odległości."
                />
            </div>
        </div>
    );
};
