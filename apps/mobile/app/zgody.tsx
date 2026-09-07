import { useState } from 'react';
import { ActivityIndicator, View } from 'react-native';
import { Redirect, router } from 'expo-router';

import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { CircleArrowUp } from 'lucide-react-native';

import {
    Button,
    Checkbox,
    EmptyState,
    Group,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { acceptLegalDocuments, fetchMe } from '@/features/account/api';
import {
    describePendingLegalDocuments,
    type PendingLegalDocument,
} from '@/features/account/legal';
import { ApiError } from '@/lib/api/client';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';

// `legal.ts` stores the titles in lower case, for the middle of a sentence.
// Every name this screen shows opens a phrase of its own after a colon, so it
// needs the capital; `profil.tsx` keeps its own labels for the same reason.
const capitalize = (title: string) =>
    title.charAt(0).toUpperCase() + title.slice(1);

/**
 * Re-consent, outside the (app) group on purpose.
 *
 * The gate in the app layout redirects here, so a screen inside that group
 * would redirect to itself. The documents themselves open in the browser, which
 * is where they live (owner's decision 2026-08-11), and the version to accept
 * comes from the backend for the same reason: this app never renders them, so it
 * cannot know which text it showed (L26-MOB-A04).
 *
 * It names itself on the Tablica header rather than through a navigator header.
 * Nothing pushes this screen, the layout gate redirects to it, so a native bar
 * would carry no back arrow and would say the title a second time above the one
 * below it.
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

    // The answer is awaited before anything is decided, so a slow request
    // neither bounces somebody straight back out nor puts the headline above an
    // empty list, which reads as "nothing to accept" on the one screen that
    // exists because something is owed.
    if (meQuery.isPending) {
        return (
            <Screen className="items-center justify-center">
                <View
                    accessibilityRole="progressbar"
                    accessibilityLabel="Wczytuję dokumenty"
                >
                    <ActivityIndicator />
                </View>
            </Screen>
        );
    }

    // Nothing owed at all means nobody sent them here. The check is the RAW
    // list, not the described one: the app-layout gate redirects here on the raw
    // list, so bouncing back whenever this build merely cannot describe a
    // document would loop between the two with no exit but reinstalling.
    if (pendingKeys.length === 0) {
        return <Redirect href="/" />;
    }

    // The backend owes a document this build cannot open (a new document type, or
    // one with no current version). Block with a clear ask to update, rather than
    // looping or collecting consent for a text nobody could read.
    if (documents.length === 0) {
        return (
            // `scroll` keeps the only way out of this dead end reachable: at a
            // large system font the tile, title, description and button stop
            // fitting, and `grow` still centres them while they do.
            <Screen scroll className="justify-center">
                <EmptyState
                    icon={CircleArrowUp}
                    title="Zaktualizuj aplikację"
                    description={`Zmieniliśmy dokument, którego ta wersja aplikacji nie potrafi jeszcze wyświetlić. Zaktualizuj ${BRAND_NAME}, żeby przeczytać go i zaakceptować.`}
                    action={
                        <Button
                            variant="secondary"
                            loading={meQuery.isFetching}
                            onPress={() => meQuery.refetch()}
                        >
                            Sprawdź ponownie
                        </Button>
                    }
                />
            </Screen>
        );
    }

    // The length check is unreachable below the branch above, and it stays: an
    // empty `every` answers true, and on a consent gate that is the difference
    // between a disabled button and an acceptance of nothing.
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
        <Screen scroll className="pb-8">
            <ScreenHeader
                eyebrow="Konto"
                // No version here. It is legally load-bearing exactly once, on
                // the control that registers consent to it, and a second copy
                // in the header only asks the reader which one counts.
                title={
                    documents.length > 1
                        ? 'Zmieniliśmy nasze dokumenty'
                        : 'Zmieniliśmy nasz dokument'
                }
            />

            <Text className="px-5 pt-5 text-dense text-muted-foreground">
                Przeczytaj i zaakceptuj, żeby dalej korzystać z konta.
                Zapisujemy, którą wersję przyjmujesz.
            </Text>

            <Group title="Do akceptacji">
                {documents.map((document, index) => (
                    <ConsentRow
                        key={document.key}
                        document={document}
                        checked={accepted.includes(document.key)}
                        onChange={(checked) => toggle(document.key, checked)}
                        last={index === documents.length - 1}
                    />
                ))}
            </Group>

            {formError && (
                <Text
                    className="px-5 pt-4 text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {formError}
                </Text>
            )}

            <View className="px-5 pt-6">
                <Button
                    // Disabled until every box is ticked, so this cannot fire on
                    // a partial consent; the mutation sends the same list.
                    disabled={!everythingAccepted}
                    loading={acceptance.isPending}
                    onPress={() => {
                        setFormError(null);
                        acceptance.mutate();
                    }}
                >
                    Akceptuję i przechodzę dalej
                </Button>
            </View>
        </Screen>
    );
}

/**
 * One document to accept, as a row rather than a card.
 *
 * The consent verb rides on the checkbox itself and not only on the section
 * label above it. `Checkbox` announces `label` as the control's name, so a name
 * that says only which document this is never tells a reader who lands on the
 * second box, or re-reads a box already ticked, that ticking it registers
 * legally binding consent. The colon keeps the title in the nominative, the
 * only case `legal.ts` stores, so one string works for "polityka prywatności"
 * as well as for "regulamin".
 *
 * The link carries the title for the same reason: both documents can be owed at
 * once, and two links named "Przeczytaj dokument" are one name for two texts.
 */
function ConsentRow({
    document,
    checked,
    onChange,
    last,
}: {
    document: PendingLegalDocument;
    checked: boolean;
    onChange: (checked: boolean) => void;
    last: boolean;
}) {
    const title = capitalize(document.title);

    return (
        <View className={cn('px-5 py-3', !last && 'border-b border-border')}>
            <Checkbox
                label={`Akceptuję: ${title}, wersja ${document.version}`}
                checked={checked}
                onChange={onChange}
                document={{
                    label: `Przeczytaj: ${title}`,
                    url: document.url,
                }}
            />
        </View>
    );
}
