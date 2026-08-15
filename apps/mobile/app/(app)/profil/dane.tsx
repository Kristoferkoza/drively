import { useEffect, useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Stack, router } from 'expo-router';

import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';

import {
    Button,
    Card,
    FormField,
    QueryState,
    Screen,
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
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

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

    // The form is mounted before the query resolves, so the fetched account
    // fills it once; `reset` also rebaselines `isDirty`, which is what keeps
    // the save button honest about whether anything actually changed.
    useEffect(() => {
        if (!user) return;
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

    return (
        <Screen scroll className="gap-6 p-6" edges={['bottom']}>
            <Stack.Screen options={{ headerShown: true, title: 'Dane' }} />

            <QueryState
                isLoading={isLoading}
                isError={!!error}
                onRetry={refetch}
                errorText="Nie udało się wczytać danych."
            >
                <KeyboardAvoidingView
                    behavior={Platform.OS === 'ios' ? 'padding' : undefined}
                    className="gap-6"
                >
                    <Card className="gap-4">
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
                            name="phone"
                            label="Telefon"
                            error={errors.phone?.message}
                            keyboardType="phone-pad"
                            autoComplete="tel"
                            textContentType="telephoneNumber"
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
                    </Card>

                    <View className="gap-2">
                        <Text weight="bold" className="text-sm">
                            E-mail
                        </Text>
                        <Text className="text-muted-foreground">
                            {user?.email ?? '-'}
                        </Text>
                        <Text className="text-sm text-muted-foreground">
                            Adresu e-mail nie zmienisz tutaj, jest powiązany z
                            potwierdzeniem konta.
                        </Text>
                    </View>

                    {formError && (
                        <Text
                            className="text-sm text-destructive"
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
                </KeyboardAvoidingView>
            </QueryState>
        </Screen>
    );
}
