import { useState } from 'react';
import { Alert, View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { CircleCheck, CircleX } from 'lucide-react-native';

import {
    Button,
    Card,
    DateTimeField,
    Field,
    Input,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { useThemeColors } from '@/theme/useThemeColors';

import { updateSchoolVehicle, type Vehicle } from './api';

const STATUS_OPTIONS: readonly { value: Vehicle['status']; label: string }[] = [
    { value: 'ACTIVE', label: 'Aktywny' },
    { value: 'SERVICE', label: 'Serwis' },
    { value: 'RETIRED', label: 'Wycofany' },
];

// What a newly chosen status does, in words: "Serwis" and "Wycofany" name a
// state, not its consequence. Both take the car out of the lists that assign a
// vehicle (SchoolVehicle.save derives is_active from status, and those lists
// filter on is_active); only retiring also asks first, because only it is the
// destructive one.
const STATUS_EFFECT: Record<Vehicle['status'], string> = {
    ACTIVE: 'Po zapisie pojazd wróci na listę do wyboru przy planowaniu jazd.',
    SERVICE:
        'Po zapisie pojazd zniknie z listy do wyboru przy planowaniu jazd. Jazdy już na nim zaplanowane zostają.',
    RETIRED:
        'Po zapisie pojazd zniknie z listy do wyboru przy planowaniu jazd. Jazdom już na nim zaplanowanym trzeba ręcznie przypisać inny pojazd.',
};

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
 * The panel never prints the registration number. The screen it renders into
 * carries the plate as the header's eyebrow, and that screen deliberately
 * dropped the card that used to repeat it; naming the car here again would put
 * the repetition straight back.
 *
 * The backend write serializer is not a partial update: every declared field is
 * applied to the instance on save, so the fields this form does not expose are
 * carried through unchanged from the already-fetched `vehicle` rather than
 * omitted, or the PATCH would silently reset them (see api.ts).
 *
 * Status is one segmented control rather than three chips, because the three
 * values are one mutually exclusive question, and a choice that has not been
 * saved yet says underneath what saving it will do.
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
    const colors = useThemeColors();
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

    // The effect line describes a change nobody has saved yet, so it goes the
    // moment the save lands. `vehicle` keeps the old status until the
    // invalidated query comes back, and comparing against it alone would leave
    // the card saying "Zmiany zapisano." and "Po zapisie: ..." at once.
    const statusChanged = !saved && draft.status !== vehicle.status;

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
        // `plain` (the default), never `quiet`. A quiet card is `bg-muted`, and
        // both controls in here report a press by turning `bg-muted`: the ghost
        // clear buttons and the unselected segments. On a muted card that is
        // the same colour in both themes, so the press would stop showing at
        // all. The edge is what sets this card apart anyway, which is the rule
        // the identity states: meaning rides on the border, not on the fill.
        <Card className="gap-4">
            <Text weight="bold">Edytuj pojazd</Text>

            <Field label="Status">
                <SegmentedControl
                    options={STATUS_OPTIONS}
                    value={draft.status}
                    onChange={(status) => update({ status })}
                    disabled={save.isPending}
                />
                {statusChanged && (
                    <Text className="text-caption text-muted-foreground">
                        {STATUS_EFFECT[draft.status]}
                    </Text>
                )}
            </Field>

            <ValidityField
                label="Przegląd ważny do"
                clearLabel="Usuń datę przeglądu"
                value={draft.inspectionValidUntil}
                onChange={(inspectionValidUntil) =>
                    update({ inspectionValidUntil })
                }
                disabled={save.isPending}
            />

            <ValidityField
                label="OC ważne do"
                clearLabel="Usuń datę OC"
                value={draft.insuranceValidUntil}
                onChange={(insuranceValidUntil) =>
                    update({ insuranceValidUntil })
                }
                disabled={save.isPending}
            />

            <ValidityField
                label="AC (autocasco) ważne do"
                clearLabel="Usuń datę AC"
                value={draft.autocascoValidUntil}
                onChange={(autocascoValidUntil) =>
                    update({ autocascoValidUntil })
                }
                disabled={save.isPending}
            />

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

            {/* The outcome carries a glyph as well as a colour, taken from the
                tone-to-glyph map `Badge` holds (success is the check in a
                circle, failure the cross), so success and failure do not differ
                by hue alone.

                The row is marked `accessible`, which is what makes it one
                element rather than a decorative glyph followed by a sentence: a
                bare View carrying `accessibilityRole` is not an accessibility
                element on iOS, so the alert would never be announced. */}
            {error && (
                <View
                    accessible
                    accessibilityRole="alert"
                    accessibilityLabel={error}
                    className="flex-row items-start gap-2"
                >
                    <CircleX size={16} color={colors.destructive} />
                    <Text className="flex-1 text-dense text-destructive">
                        {error}
                    </Text>
                </View>
            )}
            {saved && !error && (
                <View
                    accessible
                    accessibilityLiveRegion="polite"
                    accessibilityLabel="Zmiany zapisano."
                    className="flex-row items-start gap-2"
                >
                    <CircleCheck size={16} color={colors.success} />
                    <Text className="flex-1 text-dense text-success">
                        Zmiany zapisano.
                    </Text>
                </View>
            )}

            <Button loading={save.isPending} onPress={submit}>
                Zapisz zmiany
            </Button>
        </Card>
    );
}

/**
 * One expiry date, with the button that empties it.
 *
 * The button sits under the field rather than beside it, and that is a
 * constraint rather than a preference: `DateTimeField` renders the picker
 * inside its own `Field`, so anything narrowing the field's column narrows the
 * picker with it. On iOS the picker is the inline three-wheel spinner and
 * `Card` clips what overflows it, so a fixed button column beside the field
 * would cut the wheels off rather than merely crowd them.
 *
 * Clearing goes through the field's own `onChange`, so an emptied date travels
 * the path a picked one does and the payload keeps turning it into null.
 */
function ValidityField({
    label,
    clearLabel,
    value,
    onChange,
    disabled,
}: {
    label: string;
    /** Spoken name of the clear button: "Usuń datę" alone names three of them. */
    clearLabel: string;
    value: string;
    onChange: (value: string) => void;
    disabled: boolean;
}) {
    return (
        <View className="gap-1.5">
            <DateTimeField
                label={label}
                mode="date"
                value={value}
                onChange={onChange}
                disabled={disabled}
            />
            {!!value && (
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={disabled}
                    onPress={() => onChange('')}
                    accessibilityLabel={clearLabel}
                    className="self-start"
                >
                    Usuń datę
                </Button>
            )}
        </View>
    );
}
