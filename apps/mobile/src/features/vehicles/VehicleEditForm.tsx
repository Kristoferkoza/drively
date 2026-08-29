import { useState } from 'react';
import { Alert, View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
    Button,
    Card,
    Chip,
    DateTimeField,
    Field,
    Input,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';

import { updateSchoolVehicle, type Vehicle } from './api';

const STATUS_OPTIONS: readonly { value: Vehicle['status']; label: string }[] = [
    { value: 'ACTIVE', label: 'Aktywny' },
    { value: 'SERVICE', label: 'Serwis' },
    { value: 'RETIRED', label: 'Wycofany' },
];

type Draft = {
    status: Vehicle['status'];
    inspectionValidUntil: string;
    insuranceValidUntil: string;
    autocascoValidUntil: string;
    serviceNotes: string;
};

function draftFromVehicle(vehicle: Vehicle): Draft {
    return {
        status: vehicle.status,
        inspectionValidUntil: vehicle.inspectionValidUntil ?? '',
        insuranceValidUntil: vehicle.insuranceValidUntil ?? '',
        autocascoValidUntil: vehicle.autocascoValidUntil ?? '',
        serviceNotes: vehicle.serviceNotes,
    };
}

/**
 * Quick correction of the fields that actually change day to day (QA-MOBILE-020):
 * status, the three validity dates, and service notes. Brand, model, year,
 * registration and license category stay read-only on the phone; adding a new
 * vehicle is still a computer-only action, named as such on the list screen.
 *
 * The backend write serializer is not a partial update: every declared field is
 * applied to the instance on save, so the fields this form does not expose are
 * carried through unchanged from the already-fetched `vehicle` rather than
 * omitted, or the PATCH would silently reset them (see api.ts).
 *
 * Choosing "Wycofany" here is the phone's equivalent of the web's dedicated
 * deactivate action: the backend derives `is_active` from `status` either way
 * (SchoolVehicle.save / deactivate_school_vehicle both set status to RETIRED).
 * Newly selecting it asks for confirmation before saving, since it is a
 * one-tap-plus-save destructive change; already-retired vehicles skip the
 * prompt when only their other fields change.
 */
export function VehicleEditForm({
    schoolUuid,
    vehicle,
}: {
    schoolUuid: string;
    vehicle: Vehicle;
}) {
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<Draft>(() => draftFromVehicle(vehicle));
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const save = useMutation({
        mutationFn: () =>
            updateSchoolVehicle(schoolUuid, vehicle.uuid, {
                brand: vehicle.brand,
                model: vehicle.model,
                year: vehicle.year,
                registrationNumber: vehicle.registrationNumber,
                licenseCategory: vehicle.licenseCategory,
                transmission: vehicle.transmission,
                status: draft.status,
                inspectionValidUntil: draft.inspectionValidUntil || null,
                insuranceValidUntil: draft.insuranceValidUntil || null,
                autocascoValidUntil: draft.autocascoValidUntil || null,
                serviceNotes: draft.serviceNotes.trim(),
            }),
        onSuccess: (updated) => {
            setError(null);
            setSaved(true);
            setDraft(draftFromVehicle(updated));
            void queryClient.invalidateQueries({
                queryKey: ['school-vehicle', schoolUuid, vehicle.uuid],
            });
            void queryClient.invalidateQueries({
                queryKey: ['school-vehicles', schoolUuid],
            });
        },
        onError: (cause) => {
            setSaved(false);
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać zmian pojazdu. Spróbuj ponownie.',
                }),
            );
        },
    });

    const update = (patch: Partial<Draft>) => {
        setSaved(false);
        setDraft((current) => ({ ...current, ...patch }));
    };

    // Retiring is a one-tap-plus-save destructive change (the vehicle drops out
    // of booking eligibility and any lesson still scheduled on it needs a manual
    // reassignment), so newly choosing it asks first, the way the web deactivate
    // action does. Already-retired vehicles skip the prompt: editing their notes
    // or dates is not the destructive step.
    const submit = () => {
        const retiring =
            draft.status === 'RETIRED' && vehicle.status !== 'RETIRED';
        if (!retiring) {
            save.mutate();
            return;
        }
        Alert.alert(
            'Wycofać pojazd?',
            'Pojazd zniknie z listy do wyboru przy planowaniu nowych jazd. Jazdy już na nim zaplanowane zostają, trzeba im ręcznie przypisać inny pojazd. Status można później zmienić z powrotem na Aktywny.',
            [
                { text: 'Wróć', style: 'cancel' },
                {
                    text: 'Wycofuję',
                    style: 'destructive',
                    onPress: () => save.mutate(),
                },
            ],
        );
    };

    return (
        <Card className="gap-3">
            <Text weight="bold">Edytuj pojazd</Text>

            <Field label="Status">
                <View className="flex-row flex-wrap gap-2">
                    {STATUS_OPTIONS.map((option) => (
                        <Chip
                            key={option.value}
                            label={option.label}
                            selected={draft.status === option.value}
                            disabled={save.isPending}
                            onPress={() => update({ status: option.value })}
                        />
                    ))}
                </View>
            </Field>

            <DateTimeField
                label="Przegląd ważny do"
                mode="date"
                value={draft.inspectionValidUntil}
                onChange={(inspectionValidUntil) =>
                    update({ inspectionValidUntil })
                }
                disabled={save.isPending}
            />
            {draft.inspectionValidUntil && (
                <ClearDateButton
                    disabled={save.isPending}
                    onPress={() => update({ inspectionValidUntil: '' })}
                />
            )}

            <DateTimeField
                label="OC ważne do"
                mode="date"
                value={draft.insuranceValidUntil}
                onChange={(insuranceValidUntil) =>
                    update({ insuranceValidUntil })
                }
                disabled={save.isPending}
            />
            {draft.insuranceValidUntil && (
                <ClearDateButton
                    disabled={save.isPending}
                    onPress={() => update({ insuranceValidUntil: '' })}
                />
            )}

            <DateTimeField
                label="AC (autocasco) ważne do"
                mode="date"
                value={draft.autocascoValidUntil}
                onChange={(autocascoValidUntil) =>
                    update({ autocascoValidUntil })
                }
                disabled={save.isPending}
            />
            {draft.autocascoValidUntil && (
                <ClearDateButton
                    disabled={save.isPending}
                    onPress={() => update({ autocascoValidUntil: '' })}
                />
            )}

            <Field label="Notatki serwisowe">
                <Input
                    value={draft.serviceNotes}
                    onChangeText={(serviceNotes) => update({ serviceNotes })}
                    placeholder="Np. najbliższy serwis, uwagi techniczne."
                    multiline
                    maxLength={2000}
                    className="min-h-[80px] py-3"
                    textAlignVertical="top"
                    editable={!save.isPending}
                />
            </Field>

            {error && (
                <Text
                    className="text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}
            {saved && !error && (
                <Text
                    className="text-dense text-success"
                    accessibilityLiveRegion="polite"
                >
                    Zmiany zapisano.
                </Text>
            )}

            <Button loading={save.isPending} onPress={submit}>
                Zapisz zmiany
            </Button>
        </Card>
    );
}

function ClearDateButton({
    onPress,
    disabled,
}: {
    onPress: () => void;
    disabled: boolean;
}) {
    return (
        <Button
            variant="ghost"
            size="sm"
            disabled={disabled}
            onPress={onPress}
            className="self-start"
        >
            Usuń datę
        </Button>
    );
}
