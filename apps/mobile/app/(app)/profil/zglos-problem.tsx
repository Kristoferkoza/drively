import { useState } from 'react';
import { View } from 'react-native';
import { Stack, router } from 'expo-router';

import { useMutation } from '@tanstack/react-query';

import {
    Button,
    Field,
    Group,
    Input,
    KeyboardAvoiding,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { createSupportReport } from '@/features/support/api';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { BRAND_NAME } from '@/lib/brand';
import { SHEET_PRESENTATION } from '@/theme/sheetPresentation';

const MIN_SUBJECT_LENGTH = 5;
// Mirrors SupportReportCreateSerializer (apps/backend/apps/common/support.py):
// naming the floor here is how a form starts answering with a 400 instead of
// ending with one.
const MIN_MESSAGE_LENGTH = 10;

/**
 * A problem report from the one surface every screen in `(app)` shares: a
 * signed-in account. `reporter` is filled in by the backend from the token,
 * so there is no e-mail field here, unlike the web variant reachable while
 * signed out (L26-OPER-05).
 */
export default function SupportReportScreen() {
    const [subject, setSubject] = useState('');
    const [message, setMessage] = useState('');
    const [error, setError] = useState<string | null>(null);

    const submit = useMutation({
        mutationFn: () =>
            createSupportReport({
                subject: subject.trim(),
                message: message.trim(),
            }),
        onMutate: () => setError(null),
        onSuccess: () => router.back(),
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się wysłać zgłoszenia problemu. Spróbuj ponownie.',
                }),
            ),
    });

    const missing =
        subject.trim().length < MIN_SUBJECT_LENGTH
            ? `Temat musi mieć co najmniej ${MIN_SUBJECT_LENGTH} znaków.`
            : message.trim().length < MIN_MESSAGE_LENGTH
              ? `Opisz problem w co najmniej ${MIN_MESSAGE_LENGTH} znakach.`
              : null;

    return (
        <Screen scroll edges={['bottom']} className="pb-8">
            <Stack.Screen
                options={{ title: 'Zgłoś problem', ...SHEET_PRESENTATION }}
            />

            <ScreenHeader eyebrow="Pomoc" title="Zgłoś problem" stats={[]} />

            <KeyboardAvoiding>
                <Group title="Opis sprawy">
                    <View className="gap-4 p-5">
                        <Field label="Temat">
                            <Input
                                value={subject}
                                onChangeText={setSubject}
                                maxLength={160}
                                placeholder="Np. Nie działa zapis lekcji"
                                accessibilityLabel="Temat"
                                editable={!submit.isPending}
                            />
                        </Field>

                        <Field label="Opis">
                            <Input
                                value={message}
                                onChangeText={setMessage}
                                multiline
                                maxLength={4000}
                                placeholder="Co się stało, czego się spodziewałeś/aś..."
                                className="min-h-[120px] py-3"
                                accessibilityLabel="Opis"
                                editable={!submit.isPending}
                                textAlignVertical="top"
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

                        {missing && (
                            <Text className="text-dense text-muted-foreground">
                                {missing}
                            </Text>
                        )}

                        <Button
                            loading={submit.isPending}
                            disabled={missing !== null}
                            accessibilityHint={missing ?? undefined}
                            onPress={() => submit.mutate()}
                        >
                            Wyślij zgłoszenie
                        </Button>
                    </View>
                </Group>
            </KeyboardAvoiding>

            <Text className="px-5 pt-4 text-dense text-muted-foreground">
                Zgłoszenie trafia do zespołu {BRAND_NAME}. Odezwiemy się
                najszybciej, jak to możliwe.
            </Text>
        </Screen>
    );
}
