import { useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import {
    Button,
    FormError,
    FormField,
    Group,
    KeyboardAvoiding,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchSchoolSettings,
    updateSchoolSettings,
} from '@/features/schoolSettings/api';
import {
    contactFieldErrors,
    schoolContactSchema,
    type SchoolContactValues,
} from '@/features/schoolSettings/schemas';
import { ApiError } from '@/lib/api/client';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// Name, city and street stay read-only: they feed the public listing, the slug and
// the map pin, so changing them is a decision made while looking at the
// consequences. The organisation block is a fact about the school, not a preference.
export default function SchoolSettingsScreen() {
    const access = useSchoolAccess('settings:view');
    // Reading settings and changing them are separate capabilities. The backend
    // enforces the second on the PATCH, so the screen asks for it rather than
    // offering a button that would be refused.
    const manage = useSchoolAccess('settings:manage');
    const canEdit = manage.allowed;
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [error, setError] = useState<string | null>(null);

    const settings = useQuery({
        queryKey: keys.school.settings(schoolUuid),
        queryFn: () => fetchSchoolSettings(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(settings.error);

    // Seeded from the server, because a blank field that saves would wipe a phone
    // number nobody meant to touch; a refetch keeps whatever is being typed.
    const data = settings.data?.data;
    const form = useForm<SchoolContactValues>({
        resolver: zodResolver(schoolContactSchema),
        values: data && {
            phone: data.phone,
            email: data.email,
            website: data.website,
            openingHours: data.openingHours,
            description: data.description,
        },
        resetOptions: { keepDirtyValues: true },
    });
    const { errors, isDirty } = form.formState;

    const save = useMutation({
        // The latest read: a refetch refreshes every field but the ones being
        // typed, so the fields sent are the ones this marker vouches for.
        mutationFn: (values: SchoolContactValues) =>
            updateSchoolSettings(
                schoolUuid as string,
                values,
                settings.data?.updatedAt,
            ),
        onSuccess: (_, values) => {
            setError(null);
            form.reset(values);
            void queryClient.invalidateQueries({
                queryKey: keys.school.settings(schoolUuid),
            });
            void queryClient.invalidateQueries({
                queryKey: keys.school.detail,
            });
        },
        onError: (cause) => {
            // A field the backend refused is marked on that field; anything else
            // is the form's own failure line.
            const fieldErrors =
                cause instanceof ApiError ? contactFieldErrors(cause.data) : {};
            const refused = Object.entries(fieldErrors);
            for (const [field, message] of refused) {
                form.setError(field as keyof SchoolContactValues, { message });
            }
            setError(
                refused.length > 0
                    ? null
                    : apiErrorMessage(cause, {
                          fallback:
                              'Nie udało się zapisać ustawień szkoły. Spróbuj ponownie.',
                      }),
            );
        },
    });

    const submit = form.handleSubmit((values) => {
        setError(null);
        save.mutate(values);
    });

    // Without settings:manage there is no Save button, so the fields must not
    // invite an edit the backend will reject: read-only, not falsely typeable.
    const editable = canEdit && !save.isPending;

    return (
        <KeyboardAvoiding className="flex-1">
            <Screen
                scroll
                edges={['bottom']}
                className="pb-6"
                onRefresh={settings.refetch}
            >
                <Stack.Screen options={{ title: 'Ustawienia szkoły' }} />

                <SchoolGate
                    access={access}
                    deniedDescription="Nie masz uprawnień do ustawień szkoły."
                >
                    <QueryState
                        isLoading={settings.isLoading}
                        isError={!!settings.error}
                        onRetry={settings.refetch}
                        errorText="Nie udało się wczytać ustawień szkoły."
                    >
                        {settings.data && (
                            <View>
                                <ScreenHeader
                                    eyebrow={[
                                        settings.data.data.street,
                                        settings.data.data.postalCode,
                                        settings.data.data.city,
                                    ]
                                        .filter(Boolean)
                                        .join(', ')}
                                    title={settings.data.data.name}
                                    stats={[
                                        {
                                            label: 'Kursanci',
                                            value: String(
                                                settings.data.organization
                                                    .activeStudentsCount,
                                            ),
                                        },
                                        {
                                            label: 'Kadra',
                                            value: String(
                                                settings.data.organization
                                                    .activeStaffCount,
                                            ),
                                        },
                                        {
                                            label: 'Pojazdy',
                                            value: String(
                                                settings.data.organization
                                                    .activeVehiclesCount,
                                            ),
                                        },
                                    ]}
                                />

                                <Group title="Kontakt">
                                    {/* The fields bring their own padding: a
                                        Group is a container for rows, and a form
                                        row is taller than a label/value pair. */}
                                    <View className="gap-4 p-5">
                                        <FormField
                                            control={form.control}
                                            name="phone"
                                            label="Telefon"
                                            error={errors.phone?.message}
                                            editable={editable}
                                            keyboardType="phone-pad"
                                        />
                                        <FormField
                                            control={form.control}
                                            name="email"
                                            label="E-mail"
                                            error={errors.email?.message}
                                            editable={editable}
                                            keyboardType="email-address"
                                            autoCapitalize="none"
                                        />
                                        <FormField
                                            control={form.control}
                                            name="website"
                                            label="Strona"
                                            error={errors.website?.message}
                                            editable={editable}
                                            autoCapitalize="none"
                                        />
                                        <FormField
                                            control={form.control}
                                            name="openingHours"
                                            label="Godziny otwarcia"
                                            error={errors.openingHours?.message}
                                            editable={editable}
                                            placeholder="Np. pn-pt 9:00-18:00"
                                        />
                                        <FormField
                                            control={form.control}
                                            name="description"
                                            label="Opis szkoły"
                                            error={errors.description?.message}
                                            editable={editable}
                                            multiline
                                            className="min-h-[96px] py-3"
                                            textAlignVertical="top"
                                        />

                                        {error && (
                                            <FormError>{error}</FormError>
                                        )}
                                        {save.isSuccess && !isDirty && (
                                            <Text
                                                className="text-caption text-success"
                                                accessibilityLiveRegion="polite"
                                            >
                                                Zapisano.
                                            </Text>
                                        )}

                                        {canEdit && (
                                            <Button
                                                loading={save.isPending}
                                                haptic="confirm"
                                                onPress={() => void submit()}
                                            >
                                                Zapisz kontakt
                                            </Button>
                                        )}
                                    </View>
                                </Group>

                                <Group title="Rejestr i zasady">
                                    <Row
                                        label="Wpis w rejestrze"
                                        value={
                                            settings.data.organization
                                                .isRegistryVerified
                                                ? 'Potwierdzony'
                                                : 'Niepotwierdzony'
                                        }
                                    />
                                    <Row
                                        label="Numer w rejestrze"
                                        value={
                                            settings.data.organization
                                                .registryNumber || 'brak'
                                        }
                                    />
                                    <Row
                                        label="Organ rejestrowy"
                                        value={
                                            settings.data.organization
                                                .registryAuthority || 'brak'
                                        }
                                    />
                                    <Row
                                        label="Aktywne oferty"
                                        value={String(
                                            settings.data.organization
                                                .activeCourseOffersCount,
                                        )}
                                    />
                                    <Row
                                        label="Odwołanie jazdy"
                                        value={`${settings.data.preferences.cancellationPolicyHours} h przed`}
                                        last
                                    />
                                </Group>

                                <Text className="px-5 pt-3 text-caption text-muted-foreground">
                                    Nazwy, adresu, rejestru ani zasad odwołań
                                    nie zmienia się z telefonu. Wpływają na
                                    wizytówkę publiczną, pozycję na mapie i
                                    wszystkie umówione jazdy.
                                </Text>
                            </View>
                        )}
                    </QueryState>
                </SchoolGate>
            </Screen>
        </KeyboardAvoiding>
    );
}
