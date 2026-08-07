import { useState } from 'react';
import { KeyboardAvoidingView, Platform, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
    Button,
    Card,
    Chip,
    Field,
    Input,
    Screen,
    Text,
} from '@/components/ui';
import { createComplaint, type ComplaintType } from '@/features/payments/api';
import { ApiError } from '@/lib/api/client';
import { firstApiMessage } from '@/lib/api/errorMessage';

// The backend's own four kinds (PaymentComplaintType). Naming them here rather
// than typing a free-form category keeps the school's queue sortable, and keeps
// "chcę zwrot" out of a message nobody triages.
const TYPES: { value: ComplaintType; label: string }[] = [
    { value: 'REFUND_REQUEST', label: 'Chcę zwrot' },
    { value: 'ACCESS_PROBLEM', label: 'Nie mam dostępu' },
    { value: 'INVOICE_REQUEST', label: 'Potrzebuję dokumentu' },
    { value: 'OTHER', label: 'Inna sprawa' },
];

const MIN_SUBJECT_LENGTH = 5;

/**
 * A complaint about one payment.
 *
 * The subject minimum mirrors the serializer's own check, so "nie działa"
 * bounces here with a sentence the learner can act on rather than as a 400
 * after they hit send.
 */
export default function PaymentComplaintScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const queryClient = useQueryClient();
    const [type, setType] = useState<ComplaintType>('REFUND_REQUEST');
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState<string | null>(null);

    const submit = useMutation({
        mutationFn: () =>
            createComplaint(uuid, {
                complaintType: type,
                subject: subject.trim(),
                message: message.trim(),
            }),
        onSuccess: () => {
            void queryClient.invalidateQueries({ queryKey: ['payments'] });
            router.back();
        },
        onError: (cause) =>
            setError(
                (cause instanceof ApiError
                    ? firstApiMessage(cause.data)
                    : null) ??
                    'Nie udało się wysłać zgłoszenia. Spróbuj ponownie.',
            ),
    });

    const tooShort =
        subject.trim().length < MIN_SUBJECT_LENGTH ||
        message.trim().length === 0;

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1"
        >
            <Screen scroll edges={['bottom']} className="gap-4 p-6">
                <Stack.Screen
                    options={{ headerShown: true, title: 'Reklamacja' }}
                />

                <Card className="gap-3">
                    <Text weight="bold">Czego dotyczy zgłoszenie?</Text>
                    <View className="flex-row flex-wrap gap-2">
                        {TYPES.map((option) => (
                            <Chip
                                key={option.value}
                                label={option.label}
                                selected={option.value === type}
                                onPress={() => setType(option.value)}
                            />
                        ))}
                    </View>
                </Card>

                <Field label="Temat">
                    <Input
                        value={subject}
                        onChangeText={setSubject}
                        maxLength={160}
                        placeholder="Np. Nie otrzymałem dostępu do teorii"
                        editable={!submit.isPending}
                    />
                </Field>

                <Field label="Opis">
                    <Input
                        value={message}
                        onChangeText={setMessage}
                        multiline
                        maxLength={4000}
                        placeholder="Opisz, co się stało i czego oczekujesz."
                        className="min-h-[120px] py-3"
                        editable={!submit.isPending}
                        textAlignVertical="top"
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

                <Button
                    loading={submit.isPending}
                    disabled={tooShort}
                    onPress={() => submit.mutate()}
                >
                    Wyślij zgłoszenie
                </Button>

                <Text className="text-sm text-muted-foreground">
                    Zgłoszenie trafia do obsługi Drively. Odpowiedź zobaczysz
                    przy tej płatności.
                </Text>
            </Screen>
        </KeyboardAvoidingView>
    );
}
