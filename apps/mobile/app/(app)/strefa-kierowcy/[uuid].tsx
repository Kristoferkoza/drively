import { Linking, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Lock } from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { SaveMaterialButton } from '@/features/driverZone/SaveMaterialButton';
import { fetchDriverZonePost } from '@/features/driverZone/api';
import { isLockedMaterial, isSavable } from '@/features/driverZone/postMeta';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * One article, read start to finish (L26-MOB-E01).
 *
 * Reading only: saving, rating and reporting stay off this screen for now, and
 * buying stays on the desktop. What the screen does owe the reader is the truth
 * about which of those it is showing, hence the locked-material notice below.
 */
export default function DriverZonePostScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const colors = useThemeColors();

    const post = useQuery({
        queryKey: ['driver-zone-post', uuid],
        queryFn: () => fetchDriverZonePost(uuid),
        enabled: !!uuid,
    });
    useAuthErrorSignOut(post.error);

    const data = post.data;

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Artykuł' }} />

            <QueryState
                isLoading={post.isLoading}
                isError={!!post.error}
                onRetry={post.refetch}
                errorText="Nie udało się wczytać artykułu."
            >
                {data ? (
                    <View className="gap-4">
                        <View className="gap-2">
                            {data.kindLabel ? (
                                <Badge variant="secondary">
                                    {data.kindLabel}
                                </Badge>
                            ) : null}
                            <Heading className="text-2xl">{data.title}</Heading>
                            {data.excerpt ? (
                                <Text className="text-muted-foreground">
                                    {data.excerpt}
                                </Text>
                            ) : null}
                        </View>

                        {/*
                         * A legal update is only useful with the date it starts
                         * applying from, so it sits above the body rather than
                         * in a footer somebody scrolls past.
                         */}
                        {data.effectiveFrom ? (
                            <Card className="gap-1">
                                <Text weight="bold" className="text-sm">
                                    {`Obowiązuje od ${formatDate(data.effectiveFrom)}`}
                                </Text>
                                {data.legalImpactLevelLabel ? (
                                    <Text className="text-sm text-muted-foreground">
                                        {data.legalImpactLevelLabel}
                                    </Text>
                                ) : null}
                            </Card>
                        ) : null}

                        {data.summaryForLearners ? (
                            <Card className="gap-1">
                                <Text weight="bold" className="text-sm">
                                    Co to znaczy dla kursanta
                                </Text>
                                <Text className="text-sm">
                                    {data.summaryForLearners}
                                </Text>
                            </Card>
                        ) : null}

                        <View className="gap-3">
                            {getParagraphs(data.content).map((paragraph) => (
                                <Text key={paragraph} className="leading-6">
                                    {paragraph}
                                </Text>
                            ))}
                        </View>

                        {/*
                         * The backend already swapped the body for the excerpt,
                         * so without this the reader sees two sentences and no
                         * reason why. Buying happens in the panel: mobile has no
                         * checkout for driver-zone materials, and a button that
                         * cannot finish the job is worse than a sentence saying
                         * where it can.
                         */}
                        {isLockedMaterial(data) ? (
                            <Card className="gap-2">
                                <View className="flex-row items-center gap-2">
                                    <Lock
                                        size={16}
                                        color={colors['muted-foreground']}
                                    />
                                    <Text weight="bold" className="text-sm">
                                        Materiał płatny
                                    </Text>
                                </View>
                                <Text className="text-sm text-muted-foreground">
                                    Powyżej jest tylko zapowiedź. Pełną treść
                                    otworzysz po wykupieniu dostępu w panelu na
                                    komputerze.
                                </Text>
                                {data.purchaseUrl ? (
                                    <Button
                                        variant="outline"
                                        onPress={() =>
                                            void Linking.openURL(
                                                data.purchaseUrl,
                                            )
                                        }
                                    >
                                        Zobacz ofertę
                                    </Button>
                                ) : null}
                            </Card>
                        ) : null}

                        {/* A free material that lives somewhere else. */}
                        {!isLockedMaterial(data) && data.externalUrl ? (
                            <Button
                                variant="outline"
                                onPress={() =>
                                    void Linking.openURL(data.externalUrl)
                                }
                            >
                                Otwórz materiał
                            </Button>
                        ) : null}

                        {isSavable(data) ? (
                            <SaveMaterialButton
                                postUuid={data.uuid}
                                isSaved={data.isSaved}
                            />
                        ) : null}

                        {/*
                         * Where it came from. An article about the rules that
                         * does not say who said so is an opinion.
                         */}
                        {data.sourceUrl ? (
                            <Button
                                variant="outline"
                                onPress={() =>
                                    void Linking.openURL(data.sourceUrl)
                                }
                            >
                                {data.sourceLabel || 'Zobacz źródło'}
                            </Button>
                        ) : null}

                        <Text className="text-xs text-muted-foreground">
                            {[
                                data.authorName,
                                data.organizationName,
                                data.contentLastReviewedAt
                                    ? `Sprawdzone ${formatDate(data.contentLastReviewedAt)}`
                                    : '',
                            ]
                                .filter(Boolean)
                                .join(' · ')}
                        </Text>
                    </View>
                ) : null}
            </QueryState>
        </Screen>
    );
}

/** Blank-line separated paragraphs, empties dropped. */
function getParagraphs(content: string): string[] {
    return content
        .split(/\n{2,}/)
        .map((paragraph) => paragraph.trim())
        .filter(Boolean);
}
