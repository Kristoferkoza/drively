import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CalendarX } from 'lucide-react-native';

import {
    Button,
    Card,
    DateTimeField,
    EmptyState,
    Field,
    Heading,
    Input,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { ExceptionRow } from '@/features/availability/ExceptionRow';
import {
    createAvailabilityException,
    deleteAvailabilityException,
    fetchMyAvailability,
    type AvailabilityException,
} from '@/features/availability/api';
import {
    splitByDate,
    toPayload,
    validateDraft,
    type ExceptionDraft,
} from '@/features/availability/exceptionForm';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { toISODate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const EMPTY_DRAFT: ExceptionDraft = {
    date: '',
    from: '08:00',
    to: '16:00',
    isAvailable: false,
    note: '',
};

/**
 * Days off and extra hours, entered by the instructor rather than requested
 * from the office.
 *
 * The weekly plan lives in the school panel and does not move often; what moves
 * is a single Tuesday - a dentist, a sick day, a Saturday somebody offers to
 * take. Those are the same override with opposite sign, which is why one screen
 * writes both.
 *
 * Dates and times are typed rather than picked: a native picker is a new
 * dependency, and installing one is a human decision.
 */
export default function MyAvailabilityScreen() {
    const access = useSchoolAccess('action:manage_own_availability');
    const schoolUuid = access.schoolUuid;
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<ExceptionDraft>(EMPTY_DRAFT);
    const [error, setError] = useState<string | null>(null);

    const availability = useQuery({
        queryKey: ['my-availability', schoolUuid],
        queryFn: () => fetchMyAvailability(schoolUuid as string),
        enabled: !!schoolUuid,
    });
    useAuthErrorSignOut(availability.error);

    const refresh = () => {
        void queryClient.invalidateQueries({
            queryKey: ['my-availability', schoolUuid],
        });
        // The week agenda paints these blocks.
        void queryClient.invalidateQueries({ queryKey: ['school-calendar'] });
    };

    const create = useMutation({
        mutationFn: () =>
            createAvailabilityException(schoolUuid as string, toPayload(draft)),
        onSuccess: () => {
            setError(null);
            setDraft(EMPTY_DRAFT);
            refresh();
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać zmiany w dostępności. Spróbuj ponownie.',
                }),
            ),
    });

    const remove = useMutation({
        mutationFn: (uuid: string) =>
            deleteAvailabilityException(schoolUuid as string, uuid),
        onSuccess: refresh,
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się usunąć wpisu z dostępności. Spróbuj ponownie.',
                }),
            ),
    });

    const submit = () => {
        const problem = validateDraft(draft);
        if (problem) {
            setError(problem);
            return;
        }
        create.mutate();
    };

    const today = toISODate(new Date());
    const groups = availability.data
        ? splitByDate(availability.data.dateExceptions, today)
        : { upcoming: [], past: [] };
    const busy = create.isPending || remove.isPending;

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1"
        >
            <Screen scroll edges={['bottom']} className="gap-6 p-6">
                <Stack.Screen
                    options={{ headerShown: true, title: 'Moja dostępność' }}
                />

                <SchoolGate
                    access={access}
                    deniedDescription="Nie masz uprawnień do zmiany własnej dostępności."
                >
                    <View className="gap-6">
                        <Card className="gap-3">
                            <Heading className="text-lg">Dodaj wpis</Heading>

                            <View className="flex-row gap-2">
                                <Choice
                                    label="Niedostępny"
                                    selected={!draft.isAvailable}
                                    onPress={() =>
                                        setDraft((current) => ({
                                            ...current,
                                            isAvailable: false,
                                        }))
                                    }
                                />
                                <Choice
                                    label="Dodatkowo dostępny"
                                    selected={draft.isAvailable}
                                    onPress={() =>
                                        setDraft((current) => ({
                                            ...current,
                                            isAvailable: true,
                                        }))
                                    }
                                />
                            </View>

                            <DateTimeField
                                label="Data"
                                mode="date"
                                value={draft.date}
                                disabled={busy}
                                onChange={(date) =>
                                    setDraft((current) => ({
                                        ...current,
                                        date,
                                    }))
                                }
                            />

                            <View className="flex-row gap-3">
                                <View className="flex-1">
                                    <DateTimeField
                                        label="Od"
                                        mode="time"
                                        value={draft.from}
                                        disabled={busy}
                                        onChange={(from) =>
                                            setDraft((current) => ({
                                                ...current,
                                                from,
                                            }))
                                        }
                                    />
                                </View>
                                <View className="flex-1">
                                    <DateTimeField
                                        label="Do"
                                        mode="time"
                                        value={draft.to}
                                        disabled={busy}
                                        onChange={(to) =>
                                            setDraft((current) => ({
                                                ...current,
                                                to,
                                            }))
                                        }
                                    />
                                </View>
                            </View>

                            <Field label="Powód (opcjonalnie)">
                                <Input
                                    value={draft.note}
                                    onChangeText={(note) =>
                                        setDraft((current) => ({
                                            ...current,
                                            note,
                                        }))
                                    }
                                    maxLength={255}
                                    placeholder="Np. wizyta u lekarza"
                                    editable={!busy}
                                />
                            </Field>

                            {error ? (
                                <Text
                                    className="text-sm text-destructive"
                                    accessibilityRole="alert"
                                >
                                    {error}
                                </Text>
                            ) : null}

                            <Button loading={create.isPending} onPress={submit}>
                                Zapisz wpis
                            </Button>

                            {/* Availability says when the instructor can work;
                                slots are the concrete openings a learner can
                                book. Different questions, adjacent screens. */}
                            <Button
                                variant="outline"
                                onPress={() => router.push(`/szkola/sloty`)}
                            >
                                Wystaw wolne terminy
                            </Button>
                        </Card>

                        <QueryState
                            isLoading={availability.isLoading}
                            isError={!!availability.error}
                            onRetry={availability.refetch}
                            errorText="Nie udało się wczytać dostępności."
                        >
                            <View className="gap-6">
                                <Section
                                    title="Nadchodzące"
                                    exceptions={groups.upcoming}
                                    removable
                                    busy={busy}
                                    onRemove={(uuid) => remove.mutate(uuid)}
                                    emptyText="Nie masz zaplanowanych odstępstw od zwykłego grafiku."
                                />
                                {groups.past.length > 0 ? (
                                    <Section
                                        title="Minione"
                                        exceptions={groups.past}
                                        removable={false}
                                        busy={busy}
                                        onRemove={() => undefined}
                                    />
                                ) : null}
                            </View>
                        </QueryState>
                    </View>
                </SchoolGate>
            </Screen>
        </KeyboardAvoidingView>
    );
}

function Section({
    title,
    exceptions,
    removable,
    busy,
    onRemove,
    emptyText,
}: {
    title: string;
    exceptions: AvailabilityException[];
    removable: boolean;
    busy: boolean;
    onRemove: (uuid: string) => void;
    emptyText?: string;
}) {
    return (
        <View className="gap-3">
            <Heading className="text-lg">{title}</Heading>
            {exceptions.length === 0 && emptyText ? (
                <EmptyState
                    icon={CalendarX}
                    title="Brak wpisów"
                    description={emptyText}
                />
            ) : (
                exceptions.map((exception) => (
                    <ExceptionRow
                        key={exception.uuid}
                        exception={exception}
                        removable={removable}
                        busy={busy}
                        onRemove={() => onRemove(exception.uuid)}
                    />
                ))
            )}
        </View>
    );
}

function Choice({
    label,
    selected,
    onPress,
}: {
    label: string;
    selected: boolean;
    onPress: () => void;
}) {
    return (
        <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected }}
            onPress={onPress}
            className={cn(
                'min-h-[40px] flex-1 justify-center rounded-full border px-4',
                selected
                    ? 'border-primary bg-primary'
                    : 'border-border bg-surface active:bg-muted',
            )}
        >
            <Text
                weight="bold"
                className={cn(
                    'text-center text-sm',
                    selected ? 'text-primary-foreground' : 'text-foreground',
                )}
            >
                {label}
            </Text>
        </Pressable>
    );
}
