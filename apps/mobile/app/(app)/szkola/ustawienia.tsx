import { useState } from 'react';
import { View } from 'react-native';
import { Stack } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import {
    Badge,
    Button,
    Card,
    DetailRow,
    Field,
    Heading,
    Input,
    KeyboardAvoiding,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchSchoolSettings,
    updateSchoolSettings,
    type SchoolSettingsEdit,
} from '@/features/schoolSettings/api';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const EMPTY_EDIT: Required<SchoolSettingsEdit> = {
    phone: '',
    email: '',
    website: '',
    openingHours: '',
    description: '',
};

/**
 * The school's own settings, on a phone.
 *
 * Editable here are the contact details an owner actually fixes on the move: a
 * changed phone, a new opening hour, a typo in the description. Name, city and
 * street are shown read-only on purpose - they feed the public listing, the slug
 * and the map pin, so changing them is a decision made while looking at the
 * consequences, not a correction typed at the kerb.
 *
 * The organisation block is read-only because it is not the school's to set:
 * registry number and verification are facts about it, not preferences.
 */
export default function SchoolSettingsScreen() {
    const access = useSchoolAccess('settings:view');
    // Reading settings and changing them are separate capabilities. The backend
    // enforces the second on the PATCH, so the screen asks for it rather than
    // offering a button that would be refused.
    const manage = useSchoolAccess('settings:manage');
    const canEdit = manage.allowed;
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [edit, setEdit] = useState(EMPTY_EDIT);
    const [error, setError] = useState<string | null>(null);
    const [saved, setSaved] = useState(false);

    const settings = useQuery({
        queryKey: ['school-settings', schoolUuid],
        queryFn: () => fetchSchoolSettings(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(settings.error);

    // Seed the form from the server once it answers. Editing starts from what is
    // stored, not from blanks - a blank field that saves would wipe a phone
    // number nobody meant to touch.
    // Adjusted during render rather than in an effect: an effect would commit
    // one render of an empty form before filling it, which on a slow phone is a
    // visible flash of blanks in fields that are about to hold real values
    // (https://react.dev/learn/you-might-not-need-an-effect).
    const data = settings.data?.data;
    const [seededFrom, setSeededFrom] = useState(data);
    if (data && data !== seededFrom) {
        setSeededFrom(data);
        setEdit({
            phone: data.phone,
            email: data.email,
            website: data.website,
            openingHours: data.openingHours,
            description: data.description,
        });
    }

    const save = useMutation({
        mutationFn: () => updateSchoolSettings(schoolUuid as string, edit),
        onSuccess: () => {
            setError(null);
            setSaved(true);
            void queryClient.invalidateQueries({
                queryKey: ['school-settings', schoolUuid],
            });
            void queryClient.invalidateQueries({ queryKey: ['school-detail'] });
        },
        onError: (cause) => {
            setSaved(false);
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać ustawień szkoły. Spróbuj ponownie.',
                }),
            );
        },
    });

    const field = (key: keyof typeof EMPTY_EDIT) => ({
        value: edit[key],
        onChangeText: (value: string) => {
            setSaved(false);
            setEdit((current) => ({ ...current, [key]: value }));
        },
        // Without settings:manage there is no Save button, so the fields must not
        // invite an edit the backend will reject: read-only, not falsely typeable.
        editable: canEdit && !save.isPending,
    });

    return (
        <KeyboardAvoiding className="flex-1">
            <Screen scroll edges={['bottom']} className="gap-6 p-6">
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
                            <View className="gap-6">
                                <Card className="gap-1">
                                    <Text weight="bold">
                                        {settings.data.data.name}
                                    </Text>
                                    <Text className="text-sm text-muted-foreground">
                                        {[
                                            settings.data.data.street,
                                            settings.data.data.postalCode,
                                            settings.data.data.city,
                                        ]
                                            .filter(Boolean)
                                            .join(', ')}
                                    </Text>
                                    <Text className="text-xs text-muted-foreground">
                                        Nazwy i adresu nie zmienia się z
                                        telefonu, wpływają na wizytówkę
                                        publiczną i pozycję na mapie.
                                    </Text>
                                </Card>

                                <View className="gap-3">
                                    <Heading className="text-lg">
                                        Kontakt
                                    </Heading>

                                    <Field label="Telefon">
                                        <Input
                                            {...field('phone')}
                                            keyboardType="phone-pad"
                                        />
                                    </Field>
                                    <Field label="E-mail">
                                        <Input
                                            {...field('email')}
                                            keyboardType="email-address"
                                            autoCapitalize="none"
                                        />
                                    </Field>
                                    <Field label="Strona">
                                        <Input
                                            {...field('website')}
                                            autoCapitalize="none"
                                        />
                                    </Field>
                                    <Field label="Godziny otwarcia">
                                        <Input
                                            {...field('openingHours')}
                                            placeholder="Np. pn-pt 9:00-18:00"
                                        />
                                    </Field>
                                    <Field label="Opis szkoły">
                                        <Input
                                            {...field('description')}
                                            multiline
                                            className="min-h-[96px] py-3"
                                            textAlignVertical="top"
                                        />
                                    </Field>

                                    {error && (
                                        <Text
                                            className="text-sm text-destructive"
                                            accessibilityRole="alert"
                                        >
                                            {error}
                                        </Text>
                                    )}
                                    {saved && (
                                        <Text
                                            className="text-sm text-success"
                                            accessibilityLiveRegion="polite"
                                        >
                                            Zapisano.
                                        </Text>
                                    )}

                                    {canEdit && (
                                        <Button
                                            loading={save.isPending}
                                            onPress={() => save.mutate()}
                                        >
                                            Zapisz kontakt
                                        </Button>
                                    )}
                                </View>

                                <View className="gap-3">
                                    <Heading className="text-lg">
                                        Szkoła w liczbach
                                    </Heading>
                                    <Card className="gap-2">
                                        <DetailRow
                                            label="Kursanci aktywni"
                                            value={String(
                                                settings.data.organization
                                                    .activeStudentsCount,
                                            )}
                                        />
                                        <DetailRow
                                            label="Kadra"
                                            value={String(
                                                settings.data.organization
                                                    .activeStaffCount,
                                            )}
                                        />
                                        <DetailRow
                                            label="Pojazdy"
                                            value={String(
                                                settings.data.organization
                                                    .activeVehiclesCount,
                                            )}
                                        />
                                        <DetailRow
                                            label="Aktywne oferty"
                                            value={String(
                                                settings.data.organization
                                                    .activeCourseOffersCount,
                                            )}
                                        />
                                    </Card>
                                </View>

                                <View className="gap-3">
                                    <Heading className="text-lg">
                                        Rejestr i zasady
                                    </Heading>
                                    <Card className="gap-2">
                                        <Badge
                                            variant={
                                                settings.data.organization
                                                    .isRegistryVerified
                                                    ? 'success'
                                                    : 'pending'
                                            }
                                        >
                                            {settings.data.organization
                                                .isRegistryVerified
                                                ? 'Wpis w rejestrze potwierdzony'
                                                : 'Wpis w rejestrze niepotwierdzony'}
                                        </Badge>
                                        <DetailRow
                                            label="Numer w rejestrze"
                                            value={
                                                settings.data.organization
                                                    .registryNumber || 'Brak'
                                            }
                                        />
                                        <DetailRow
                                            label="Organ rejestrowy"
                                            value={
                                                settings.data.organization
                                                    .registryAuthority || 'Brak'
                                            }
                                        />
                                        <DetailRow
                                            label="Odwołanie jazdy"
                                            value={`${settings.data.preferences.cancellationPolicyHours} h przed`}
                                        />
                                        <Text className="text-xs text-muted-foreground">
                                            Rejestru i zasad odwołań nie zmienia
                                            się z telefonu, zasada odwołań
                                            dotyczy wszystkich umówionych jazd.
                                        </Text>
                                    </Card>
                                </View>
                            </View>
                        )}
                    </QueryState>
                </SchoolGate>
            </Screen>
        </KeyboardAvoiding>
    );
}
