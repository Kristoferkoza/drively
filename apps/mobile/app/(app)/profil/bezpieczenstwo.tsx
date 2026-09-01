import { useState } from 'react';
import { View, type TextStyle } from 'react-native';
import { Stack, router } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { Trash2 } from 'lucide-react-native';
import { useForm } from 'react-hook-form';

import {
    Button,
    FormField,
    Group,
    KeyboardAvoiding,
    NavRow,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { fetchMe } from '@/features/account/api';
import {
    changePasswordSchema,
    type ChangePasswordValues,
} from '@/features/account/passwordSchemas';
import {
    changePassword,
    fetchLoginHistory,
    type LoginEvent,
} from '@/features/account/security';
import { ApiError } from '@/lib/api/client';
import { useSession } from '@/lib/auth/session';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const TABULAR: TextStyle = { fontVariant: ['tabular-nums'] };

/**
 * Password and sign-ins.
 *
 * Nobody opens this screen to admire a form. They open it to find out whether
 * anyone else has been in the account, and that answer is a single date, so it
 * sits on the plate and everything else is quieter than it. The log below is
 * the evidence for that date, not the headline; the password form is the
 * remedy; erasing the account is the last resort, in that order.
 *
 * What this replaces: three cards of identical weight holding a form, a list
 * and one navigation row, which told the reader the three matter equally.
 */
export default function SecurityScreen() {
    const queryClient = useQueryClient();
    const { signIn, signOut } = useSession();
    const [formError, setFormError] = useState<string | null>(null);
    const [successNote, setSuccessNote] = useState<string | null>(null);

    const me = useQuery({ queryKey: ['me'], queryFn: fetchMe });
    const history = useQuery({
        queryKey: ['login-history'],
        queryFn: fetchLoginHistory,
    });

    useAuthErrorSignOut(history.error);

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors, isSubmitting },
    } = useForm<ChangePasswordValues>({
        resolver: zodResolver(changePasswordSchema),
        defaultValues: {
            currentPassword: '',
            newPassword: '',
            confirmPassword: '',
        },
    });

    const onSubmit = async (values: ChangePasswordValues) => {
        setFormError(null);
        setSuccessNote(null);

        try {
            await changePassword(values);
        } catch (changeError) {
            setFormError(
                changeError instanceof ApiError
                    ? changeError.message
                    : 'Nie udało się zmienić hasła. Spróbuj ponownie.',
            );
            return;
        }

        // The change revoked every refresh token, including this device's. Sign
        // back in with the new password so the session survives instead of
        // dying quietly when the access token expires a quarter of an hour
        // later. If that fails, end the session honestly rather than leave a
        // half-authenticated app behind.
        try {
            if (!me.data?.email) throw new Error('missing email');
            await signIn(me.data.email, values.newPassword);
            reset();
            await queryClient.invalidateQueries({
                queryKey: ['login-history'],
            });
            setSuccessNote(
                'Hasło zmienione. Pozostałe urządzenia zostały wylogowane.',
            );
        } catch {
            await signOut();
        }
    };

    const events = history.data;
    // Which row is this session is the server's answer, carried by the token,
    // never a guess at the newest entry. An older token names no login event,
    // and then no row is marked at all, which is the honest reading.
    const currentEvent = events?.find((event) => event.current);
    const otherEvents = events?.filter((event) => !event.current) ?? [];
    const lastOtherSignIn = otherEvents[0];

    // One fact on the plate, the one that decides whether anything else here
    // matters: when somebody last signed in who is not this session. "brak" is
    // the reassuring answer, and it is a real one.
    // "Inne", never "poprzednie": the backend orders by time and marks the
    // current row from the token, so a sign-in that happens while this session
    // is alive sits at index 0 and is not current. Calling it "previous" would
    // tell the reader a later login came earlier, on the one screen that exists
    // to make a foreign login stand out.
    const stats = events
        ? [
              {
                  label: currentEvent
                      ? 'Ostatnie inne logowanie'
                      : 'Ostatnie logowanie',
                  value: lastOtherSignIn
                      ? formatDateTime(lastOtherSignIn.date)
                      : 'brak',
              },
          ]
        : [];

    return (
        <Screen
            scroll
            edges={['bottom']}
            className="pb-6"
            onRefresh={() => Promise.all([me.refetch(), history.refetch()])}
        >
            <Stack.Screen options={{ title: 'Bezpieczeństwo' }} />

            <ScreenHeader
                // No plate: an account has no short fact to carry on one, and
                // an initial cut out of an e-mail address is decoration.
                eyebrow={me.data?.email}
                title="Hasło i logowania"
                stats={stats}
            />

            <KeyboardAvoiding>
                <Group title="Zmiana hasła">
                    {/* The fields bring their own padding: a Group is a
                        container for rows, and a form row is taller than a
                        label/value pair. */}
                    <View className="gap-4 p-5">
                        {/* Above the fields, not below them. It is what
                            pressing the button does, so it has to be read
                            before the password is typed, not after. */}
                        <Text className="text-dense text-muted-foreground">
                            Zmiana hasła wyloguje wszystkie pozostałe
                            urządzenia. To urządzenie zostanie zalogowane od
                            nowa.
                        </Text>

                        <FormField
                            control={control}
                            name="currentPassword"
                            label="Obecne hasło"
                            error={errors.currentPassword?.message}
                            secureTextEntry
                            autoCapitalize="none"
                            autoComplete="current-password"
                        />

                        <FormField
                            control={control}
                            name="newPassword"
                            label="Nowe hasło"
                            error={errors.newPassword?.message}
                            secureTextEntry
                            autoCapitalize="none"
                            autoComplete="new-password"
                        />

                        <FormField
                            control={control}
                            name="confirmPassword"
                            label="Powtórz nowe hasło"
                            error={errors.confirmPassword?.message}
                            secureTextEntry
                            autoCapitalize="none"
                            autoComplete="new-password"
                        />

                        {/* Directly above the button that produced them, the
                            one place on a phone still certain to be on screen
                            after the tap. */}
                        {formError && (
                            <Text
                                className="text-dense text-destructive"
                                accessibilityRole="alert"
                            >
                                {formError}
                            </Text>
                        )}
                        {successNote && (
                            <Text
                                className="text-dense text-success"
                                accessibilityRole="alert"
                            >
                                {successNote}
                            </Text>
                        )}

                        <Button
                            onPress={handleSubmit(onSubmit)}
                            loading={isSubmitting}
                        >
                            Zmień hasło
                        </Button>
                    </View>
                </Group>
            </KeyboardAvoiding>

            {/* The gutter is for the loading and error states, which have no
                container of their own; the groups take it back, because a row
                group's hairlines run the full width of the screen. */}
            <View className="px-5">
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję historię logowań"
                    isLoading={history.isLoading}
                    isError={!!history.error}
                    onRetry={history.refetch}
                    errorText="Nie udało się wczytać historii logowań."
                >
                    <View className="-mx-5">
                        {/* This session gets its own heading instead of a badge
                            on one row out of ten. A badge changes the height of
                            the row it lands on and leaves the list unscannable;
                            a heading marks the exception without touching the
                            rows at all. */}
                        {currentEvent && (
                            <Group title="Ta sesja">
                                <SignInRow event={currentEvent} last />
                            </Group>
                        )}

                        <Group
                            // "Pozostałe", not "wcześniejsze": these rows are
                            // simply not this session, and one of them can be
                            // newer than it.
                            title={
                                currentEvent
                                    ? 'Pozostałe logowania'
                                    : 'Ostatnie logowania'
                            }
                        >
                            {otherEvents.length ? (
                                otherEvents.map((event, index) => (
                                    <SignInRow
                                        key={event.id}
                                        event={event}
                                        last={index === otherEvents.length - 1}
                                    />
                                ))
                            ) : (
                                <View className="px-5 py-3">
                                    <Text className="text-dense text-muted-foreground">
                                        {currentEvent
                                            ? 'Poza tą sesją nie mamy zapisanych logowań.'
                                            : 'Nie mamy jeszcze zapisanych logowań.'}
                                    </Text>
                                </View>
                            )}
                        </Group>
                    </View>
                </QueryState>
            </View>

            <Group title="Konto">
                <NavRow
                    icon={Trash2}
                    label="Usuń konto"
                    description="Nieodwracalne. Wymaga potwierdzenia hasłem."
                    onPress={() => router.push('/profil/usun-konto')}
                    last
                />
            </Group>
        </Screen>
    );
}

/**
 * One sign-in, as a line of a log rather than as a card with an icon.
 *
 * The time leads because it is the column the eye runs down and the only field
 * with the same shape on every row, so it carries tabular figures. The device
 * label is a guess assembled from a user agent, so it is the one field allowed
 * to truncate: `shrink` on it and nothing on the address keeps an IP whole, and
 * a cut IP names a different machine.
 */
function SignInRow({
    event,
    last = false,
}: {
    event: LoginEvent;
    last?: boolean;
}) {
    return (
        <View
            className={cn(
                'gap-0.5 px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            <Text className="text-dense" style={TABULAR}>
                {formatDateTime(event.date)}
            </Text>
            <View className="flex-row items-center gap-2">
                <Text
                    numberOfLines={1}
                    className="shrink text-caption text-muted-foreground"
                >
                    {event.device || 'Nieznane urządzenie'}
                </Text>
                {!!event.location && (
                    <Text
                        numberOfLines={1}
                        className="text-caption text-muted-foreground"
                        style={TABULAR}
                    >
                        {`· ${event.location}`}
                    </Text>
                )}
            </View>
        </View>
    );
}
