import { Linking, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import {
    Button,
    Group,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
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
 * The list this opens from is rows under a header; landing on a stack of
 * bordered cards made the two look like different products. The header carries
 * the kind and the title, the facts that decide whether the article applies
 * become rows, and the body is left alone: it is prose, and prose does not want
 * a box around it.
 *
 * Reading only: rating and reporting stay off this screen for now. Buying
 * material is gone from the web panel too (QA-FIN-005 slice 1/3), so there is
 * no purchase notice to show here either.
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
        <Screen
            scroll
            edges={['bottom']}
            className="pb-8"
            onRefresh={uuid ? post.refetch : undefined}
        >
            <Stack.Screen options={{ title: 'Artykuł' }} />

            {/* The header and the groups run to the edges, so the gutter
                belongs to the two states that are neither. */}
            <View className={post.isLoading || post.error ? 'px-5 pt-5' : ''}>
                <QueryState
                    isLoading={post.isLoading}
                    isError={!!post.error}
                    onRetry={post.refetch}
                    errorText="Nie udało się wczytać artykułu."
                >
                    {data && (
                        <View>
                            {/* No plate: an article has no short fact to carry
                                on one, and an initial of its title would be
                                decoration. */}
                            <ScreenHeader
                                eyebrow={data.kindLabel || undefined}
                                title={data.title}
                            />

                            {data.excerpt && (
                                <Text className="px-5 pt-5 text-muted-foreground">
                                    {data.excerpt}
                                </Text>
                            )}

                            {/* Above the body rather than in a footer somebody
                                scrolls past: a legal update is only useful with
                                the day it starts applying from, and the impact
                                level is what says whether to read on. */}
                            {(data.effectiveFrom ||
                                data.legalImpactLevelLabel) && (
                                <Group>
                                    {data.effectiveFrom && (
                                        <Row
                                            label="Obowiązuje od"
                                            value={formatDate(
                                                data.effectiveFrom,
                                            )}
                                            last={!data.legalImpactLevelLabel}
                                        />
                                    )}
                                    {data.legalImpactLevelLabel && (
                                        <Row
                                            label="Waga zmiany"
                                            value={data.legalImpactLevelLabel}
                                            last
                                        />
                                    )}
                                </Group>
                            )}

                            {data.summaryForLearners && (
                                <Group title="Co to znaczy dla kursanta">
                                    <View className="px-5 py-3">
                                        <Text className="text-dense">
                                            {data.summaryForLearners}
                                        </Text>
                                    </View>
                                </Group>
                            )}

                            <View className="gap-3 px-5 pt-6">
                                {getParagraphs(data.content).map(
                                    (paragraph) => (
                                        <Text
                                            key={paragraph}
                                            className="leading-6"
                                        >
                                            {paragraph}
                                        </Text>
                                    ),
                                )}
                            </View>

                            <View className="gap-3 px-5 pt-6">
                                {isSavable(data) && (
                                    <SaveMaterialButton
                                        postUuid={data.uuid}
                                        isSaved={data.isSaved}
                                    />
                                )}

                                {/* Where it came from. An article about the
                                    rules that does not say who said so is an
                                    opinion. */}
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
                        </View>
                    )}
                </QueryState>
            </View>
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
