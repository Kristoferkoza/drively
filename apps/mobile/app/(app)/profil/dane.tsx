import { useEffect, useRef, useState } from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import {
    Button,
    FormField,
    Group,
    KeyboardAvoiding,
    QueryState,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { fetchMe, updateMe } from '@/features/account/api';
import {
    fromIsoBirthDate,
    personalDataSchema,
    toIsoBirthDate,
    type PersonalDataValues,
} from '@/features/account/schemas';
import { ApiError } from '@/lib/api/client';
import { BRAND_EMAIL } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * Why the address is not one of the fields, and what to do about it instead.
 *
 * Web answers the same question with `EmailChangeNotice` (QA-WEB-088: a
 * restriction has to name a real way forward, not only state itself). The
 * mailbox is web's `BRAND_EMAIL`; mobile has no brand module, and one string on
 * one screen is not a reason to open one.
 */
const EMAIL_NOTICE =
    'Adresu e-mail nie zmienisz samodzielnie. Napisz na ' +
    `${BRAND_EMAIL}, a pomożemy go zmienić.`;

/**
 * The account, as the person who owns it corrects it.
 *
 * Nobody opens this screen to read it. They open it with one correction already
 * in mind, usually a phone number the school could not reach or a birth date it
 * still needs. So the screen answers "whose account is this" once, at the top,
 * on the "Tablica" header: the address that identifies the account and the name
 * saved on it right now. Everything below is quieter, and all of it is editable.
 *
 * The header carries no stat, on purpose. The only other fact in this payload is
 * e-mail verification, and it cannot vary here: sign-in and refresh both refuse
 * an account without `email_verified_at`
 * (apps/backend/apps/users/serializers/auth.py), so a session that reaches this
 * screen is verified by definition. A number that is always the same is
 * decoration, and every other fact the screen knows is already an input two
 * lines below.
 *
 * The two groups split by who the data is for: the school writes the identity
 * onto course documents, and reaches the learner through the contact section,
 * which is exactly where a missing e-mail field has to be accounted for.
 *
 * What this replaces: a card wrapping all four fields, and under it a read-only
 * e-mail hand-rolled out of three stacked Text nodes, in which the address was
 * rendered quieter than its own label.
 */
export default function PersonalDataScreen() {
    const queryClient = useQueryClient();
    const [formError, setFormError] = useState<string | null>(null);
    const {
        data: user,
        isLoading,
        error,
        refetch,
    } = useQuery({ queryKey: ['me'], queryFn: fetchMe });

    useAuthErrorSignOut(error);

    const {
        control,
        handleSubmit,
        reset,
        formState: { errors, isDirty },
    } = useForm<PersonalDataValues>({
        resolver: zodResolver(personalDataSchema),
        defaultValues: {
            firstName: '',
            lastName: '',
            phone: '',
            birthDate: '',
        },
    });

    // `isDirty` reaches the effect below through a ref rather than through its
    // dependency list, where it would re-run the effect on the first keystroke
    // and reset the very field that produced it.
    const isDirtyRef = useRef(isDirty);
    useEffect(() => {
        isDirtyRef.current = isDirty;
    }, [isDirty]);

    // The form is mounted before the query resolves, so the fetched account
    // fills it once; `reset` also rebaselines `isDirty`, which is what keeps the
    // save button honest about whether anything actually changed. A started edit
    // is never overwritten: pull to refresh replaces the account object, and a
    // half-typed phone number has to survive that.
    useEffect(() => {
        if (!user || isDirtyRef.current) return;
        reset({
            firstName: user.firstName ?? '',
            lastName: user.lastName ?? '',
            phone: user.phone ?? '',
            birthDate: fromIsoBirthDate(user.birthDate),
        });
    }, [user, reset]);

    const mutation = useMutation({
        mutationFn: updateMe,
        onSuccess: (updated) => {
            queryClient.setQueryData(['me'], updated);
            router.back();
        },
        onError: (mutationError) => {
            setFormError(
                mutationError instanceof ApiError
                    ? mutationError.message
                    : 'Nie udało się zapisać zmian. Spróbuj ponownie.',
            );
        },
    });

    const onSubmit = (values: PersonalDataValues) => {
        setFormError(null);
        mutation.mutate({
            firstName: values.firstName,
            lastName: values.lastName,
            phone: values.phone,
            birthDate: values.birthDate
                ? toIsoBirthDate(values.birthDate)
                : null,
        });
    };

    const isError = !!error;
    // The saved name, never the draft: the header states what the school can see
    // today, and the fields below are what it will see once the save goes
    // through.
    const fullName = [user?.firstName, user?.lastName]
        .filter(Boolean)
        .join(' ');

    return (
        <Screen
            scroll
            edges={['bottom']}
            className="pb-6"
            onRefresh={() => refetch()}
        >
            <Stack.Screen options={{ title: 'Dane' }} />

            <ScreenHeader
                // No plate: an account has no short fact to put on one, and an
                // initial cut out of a name is decoration.
                eyebrow={user?.email}
                title={fullName || 'Twoje dane'}
            />

            {/* The gutter is for the two states that have no container of their
                own. The groups take it back, because a row group's hairlines run
                the full width of the screen. */}
            <View className={cn((isLoading || isError) && 'px-5 pt-5')}>
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję dane konta"
                    isLoading={isLoading}
                    isError={isError}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać danych."
                >
                    <KeyboardAvoiding>
                        <Group title="Dane osobowe">
                            {/* The fields bring their own padding: a Group is a
                                container for rows, and a form row is taller than
                                a label/value pair. */}
                            <View className="gap-4 p-5">
                                <FormField
                                    control={control}
                                    name="firstName"
                                    label="Imię"
                                    error={errors.firstName?.message}
                                    autoComplete="given-name"
                                    textContentType="givenName"
                                />

                                <FormField
                                    control={control}
                                    name="lastName"
                                    label="Nazwisko"
                                    error={errors.lastName?.message}
                                    autoComplete="family-name"
                                    textContentType="familyName"
                                />

                                <FormField
                                    control={control}
                                    name="birthDate"
                                    label="Data urodzenia"
                                    error={errors.birthDate?.message}
                                    placeholder="DD.MM.RRRR"
                                    keyboardType="number-pad"
                                    maxLength={10}
                                />
                            </View>
                        </Group>

                        <Group title="Kontakt">
                            <View className="gap-4 p-5">
                                <FormField
                                    control={control}
                                    name="phone"
                                    label="Telefon"
                                    error={errors.phone?.message}
                                    keyboardType="phone-pad"
                                    autoComplete="tel"
                                    textContentType="telephoneNumber"
                                />

                                {/* Under the field it is missing from, instead
                                    of in a block of its own pretending to be
                                    one. */}
                                <Text className="text-dense text-muted-foreground">
                                    {EMAIL_NOTICE}
                                </Text>
                            </View>
                        </Group>

                        {/* Directly above the button that produced it, the one
                            place on a phone still certain to be on screen after
                            the tap. */}
                        <View className="gap-3 px-5 pt-5">
                            {formError && (
                                <Text
                                    className="text-dense text-destructive"
                                    accessibilityRole="alert"
                                >
                                    {formError}
                                </Text>
                            )}

                            <Button
                                onPress={handleSubmit(onSubmit)}
                                loading={mutation.isPending}
                                disabled={!isDirty}
                            >
                                Zapisz zmiany
                            </Button>
                        </View>
                    </KeyboardAvoiding>
                </QueryState>
            </View>
        </Screen>
    );
}
