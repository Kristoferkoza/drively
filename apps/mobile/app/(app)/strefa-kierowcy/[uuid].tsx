import { Linking, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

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
import { isSavable } from '@/features/driverZone/postMeta';
import { formatDate } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * One article, read start to finish (L26-MOB-E01).
 *
 * Reading only: saving, rating and reporting stay off this screen for now.
 * Buying material is gone from the web panel too (QA-FIN-005 slice 1/3), so
 * there is no purchase notice to show here either.
 */
export default function DriverZonePostScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    const post = useQuery({
        queryKey: ['driver-zone-post', uuid],
        queryFn: () => fetchDriverZonePost(uuid),
        enabled: !!uuid,
    });
    useAuthErrorSignOut(post.error);

    const data = post.data;

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ title: 'Artykuł' }} />

            <QueryState
                isLoading={post.isLoading}
                isError={!!post.error}
                onRetry={post.refetch}
                errorText="Nie udało się wczytać artykułu."
            >
                {data && (
                    <View className="gap-4">
                        <View className="gap-2">
                            {data.kindLabel && (
                                <Badge variant="secondary">
                                    {data.kindLabel}
                                </Badge>
                            )}
                            <Heading className="text-display">
                                {data.title}
                            </Heading>
                            {data.excerpt && (
                                <Text className="text-muted-foreground">
                                    {data.excerpt}
                                </Text>
                            )}
                        </View>

                        {/*
                         * A legal update is only useful with the date it starts
                         * applying from, so it sits above the body rather than
                         * in a footer somebody scrolls past.
                         */}
                        {data.effectiveFrom && (
                            <Card className="gap-1">
                                <Text weight="bold" className="text-dense">
                                    {`Obowiązuje od ${formatDate(data.effectiveFrom)}`}
                                </Text>
                                {data.legalImpactLevelLabel && (
                                    <Text className="text-dense text-muted-foreground">
                                        {data.legalImpactLevelLabel}
                                    </Text>
                                )}
                            </Card>
                        )}

                        {data.summaryForLearners && (
                            <Card className="gap-1">
                                <Text weight="bold" className="text-dense">
                                    Co to znaczy dla kursanta
                                </Text>
                                <Text className="text-dense">
                                    {data.summaryForLearners}
                                </Text>
                            </Card>
                        )}

                        <View className="gap-3">
                            {getParagraphs(data.content).map((paragraph) => (
                                <Text key={paragraph} className="leading-6">
                                    {paragraph}
                                </Text>
                            ))}
                        </View>

                        {isSavable(data) && (
                            <SaveMaterialButton
                                postUuid={data.uuid}
                                isSaved={data.isSaved}
                            />
                        )}

                        {/*
                         * Where it came from. An article about the rules that
                         * does not say who said so is an opinion.
                         */}
                        {data.sourceUrl && (
                            <Button
                                variant="outline"
                                onPress={() =>
                                    void Linking.openURL(data.sourceUrl)
                                }
                            >
                                {data.sourceLabel || 'Zobacz źródło'}
                            </Button>
                        )}

                        <Text className="text-caption text-muted-foreground">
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
                )}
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
