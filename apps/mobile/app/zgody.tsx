import { useState } from 'react';
import { View } from 'react-native';
import { Redirect, Stack, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';

import { Button, Card, Screen, Text } from '@/components/ui';
import { Checkbox } from '@/components/ui/Checkbox';
import { acceptLegalDocuments, fetchMe } from '@/features/account/api';
import { describePendingLegalDocuments } from '@/features/account/legal';
import { ApiError } from '@/lib/api/client';

/**
 * Re-consent, outside the (app) group on purpose.
 *
 * The gate in the app layout redirects here, so a screen inside that group
 * would redirect to itself. The documents themselves open in the browser, which
 * is where they live (owner's decision 2026-08-11), and the version to accept
 * comes from the backend for the same reason: this app never renders them, so it
 * cannot know which text it showed (L26-MOB-A04).
 */
export default function LegalConsentScreen() {
    const queryClient = useQueryClient();
    const [accepted, setAccepted] = useState<string[]>([]);
    const [formError, setFormError] = useState<string | null>(null);

    const meQuery = useQuery({ queryKey: ['me'], queryFn: fetchMe });

    const pendingKeys = meQuery.data?.pendingLegalDocuments ?? [];
    const documents = describePendingLegalDocuments(
        pendingKeys,
        meQuery.data?.currentLegalVersions ?? {},
    );

    const acceptance = useMutation({
        mutationFn: () =>
            acceptLegalDocuments(
                documents.map((document) => document.key),
                Object.fromEntries(
                    documents.map((document) => [
                        document.key,
                        document.version,
                    ]),
                ),
            ),
        onSuccess: async () => {
            await queryClient.invalidateQueries({ queryKey: ['me'] });
            router.replace('/');
        },
        onError: (error) =>
            setFormError(
                error instanceof ApiError
                    ? error.message
                    : 'Nie udało się zapisać zgody. Spróbuj ponownie później.',
            ),
    });

    // Nothing owed at all means nobody sent them here. The answer is awaited
    // first, so a slow request does not bounce somebody straight back out. The
    // check is the RAW list, not the described one: the app-layout gate redirects
    // here on the raw list, so bouncing back whenever this build merely cannot
    // describe a document would loop between the two with no exit but reinstalling.
    if (!meQuery.isPending && pendingKeys.length === 0) {
        return <Redirect href="/" />;
    }

    // The backend owes a document this build cannot open (a new document type, or
    // one with no current version). Block with a clear ask to update, rather than
    // looping or collecting consent for a text nobody could read.
    if (!meQuery.isPending && documents.length === 0) {
        return (
            <Screen scroll className="gap-6 p-6" edges={['bottom']}>
                <Stack.Screen options={{ headerShown: true, title: 'Zgody' }} />
                <Card className="gap-3">
                    <Text weight="bold">Zaktualizuj aplikację</Text>
                    <Text className="text-muted-foreground">
                        Zmieniliśmy dokument, którego ta wersja aplikacji nie
                        potrafi jeszcze wyświetlić. Zaktualizuj Drively, żeby
                        przeczytać go i zaakceptować.
                    </Text>
                </Card>
                <Button
                    variant="secondary"
                    loading={meQuery.isFetching}
                    onPress={() => meQuery.refetch()}
                >
                    Sprawdź ponownie
                </Button>
            </Screen>
        );
    }

    const everythingAccepted =
        documents.length > 0 &&
        documents.every((document) => accepted.includes(document.key));

    const toggle = (key: string, checked: boolean) =>
        setAccepted((current) =>
            checked
                ? [...current, key]
                : current.filter((accepted) => accepted !== key),
        );

    return (
        <Screen scroll className="gap-6 p-6" edges={['bottom']}>
            <Stack.Screen options={{ headerShown: true, title: 'Zgody' }} />

            <Card className="gap-3">
                <Text weight="bold">
                    {documents.length > 1
                        ? 'Zmieniliśmy nasze dokumenty'
                        : `Zmieniliśmy ${documents[0]?.title ?? 'dokument'}`}
                </Text>
                <Text className="text-muted-foreground">
                    Przeczytaj i zaakceptuj, żeby dalej korzystać z konta.
                    Zapisujemy, którą wersję przyjmujesz.
                </Text>
            </Card>

            <View className="gap-4">
                {documents.map((document) => (
                    <Checkbox
                        key={document.key}
                        label={`Akceptuję ${document.title} w wersji ${document.version}`}
                        checked={accepted.includes(document.key)}
                        onChange={(checked) => toggle(document.key, checked)}
                        document={{
                            label: `Przeczytaj ${document.title}`,
                            url: document.url,
                        }}
                    />
                ))}
            </View>

            {formError ? (
                <Text
                    className="text-sm text-destructive"
                    accessibilityRole="alert"
                >
                    {formError}
                </Text>
            ) : null}

            <Button
                disabled={!everythingAccepted}
                loading={acceptance.isPending}
                onPress={() => {
                    setFormError(null);
                    acceptance.mutate();
                }}
            >
                Akceptuję i przechodzę dalej
            </Button>
        </Screen>
    );
}
