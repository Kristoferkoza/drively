import { Linking, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Star } from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    DetailRow,
    Heading,
    QueryState,
    Screen,
    Text,
} from '@/components/ui';
import { fetchSchoolDetail } from '@/features/discovery/api';
import { trackFunnelEvent } from '@/features/discovery/funnel';
import { formatAmount } from '@/features/payments/presentation';
import { WEB_URL } from '@/lib/env';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

/**
 * A school's public profile on a phone (L26-DISC-04).
 *
 * Ends at the offer, deliberately. Signing up is a checkout with payment, its
 * own row (`L26-PAY-04`) and its own open question about store commission, so
 * the button here hands over to the web rather than pretending the flow
 * continues natively.
 */
export default function PublicSchoolScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const colors = useThemeColors();

    const school = useQuery({
        queryKey: ['public-school', uuid],
        queryFn: () => fetchSchoolDetail(uuid),
        enabled: !!uuid,
    });
    useAuthErrorSignOut(school.error);

    const data = school.data;

    return (
        <Screen scroll edges={['bottom']} className="gap-6 p-6">
            <Stack.Screen
                options={{ headerShown: true, title: data?.name ?? 'Szkoła' }}
            />

            <QueryState
                isLoading={school.isLoading}
                isError={!!school.error}
                onRetry={school.refetch}
                errorText="Nie udało się wczytać szkoły."
            >
                {data ? (
                    <View className="gap-6">
                        <Card className="gap-2">
                            <Heading>{data.name}</Heading>
                            <Text className="text-muted-foreground">
                                {data.address
                                    ? `${data.address}, ${data.city}`
                                    : data.city}
                            </Text>

                            <View className="flex-row flex-wrap gap-2 pt-1">
                                {data.isRegistryVerified ? (
                                    <Badge variant="success">
                                        Zweryfikowany OSK
                                    </Badge>
                                ) : null}
                                {data.categories.map((code) => (
                                    <Badge key={code} variant="secondary">
                                        {code}
                                    </Badge>
                                ))}
                            </View>

                            {data.reviewCount > 0 ? (
                                <View className="flex-row items-center gap-1 pt-1">
                                    <Star size={16} color={colors.primary} />
                                    <Text>
                                        {`${data.rating.toFixed(1)} (${data.reviewCount})`}
                                    </Text>
                                </View>
                            ) : (
                                <Text className="text-sm text-muted-foreground">
                                    Szkoła nie ma jeszcze opinii
                                </Text>
                            )}
                        </Card>

                        {data.phone ? (
                            <Button
                                variant="outline"
                                onPress={() =>
                                    void Linking.openURL(
                                        `tel:${data.phone.replace(/\s/g, '')}`,
                                    )
                                }
                            >
                                Zadzwoń do szkoły
                            </Button>
                        ) : null}

                        <View className="gap-3">
                            <Text weight="bold">Oferta</Text>
                            {data.courses.length === 0 ? (
                                <Text className="text-sm text-muted-foreground">
                                    Szkoła nie opublikowała jeszcze oferty.
                                </Text>
                            ) : (
                                data.courses.map((course) => (
                                    <Card key={course.uuid} className="gap-2">
                                        <Text weight="bold">
                                            {`Kategoria ${course.category}`}
                                        </Text>
                                        <DetailRow
                                            label="Cena"
                                            value={
                                                course.priceSource
                                                    ? formatAmount(
                                                          course.basePrice,
                                                          'PLN',
                                                      )
                                                    : ''
                                            }
                                            fallback="Do potwierdzenia w szkole"
                                        />
                                        <DetailRow
                                            label="Godziny praktyki"
                                            value={
                                                course.practiceHours
                                                    ? `${course.practiceHours} h`
                                                    : ''
                                            }
                                            fallback="Nie podano"
                                        />
                                        <Button
                                            size="sm"
                                            onPress={() => {
                                                trackFunnelEvent(
                                                    'OFFER_OPENED',
                                                    {
                                                        schoolUuid: data.uuid,
                                                        category:
                                                            course.category,
                                                    },
                                                );
                                                void Linking.openURL(
                                                    `${WEB_URL}/wyszukiwarka/szkoly/${data.uuid}?kategoria=${course.category}`,
                                                );
                                            }}
                                        >
                                            Zapisz się
                                        </Button>
                                    </Card>
                                ))
                            )}
                        </View>

                        {data.reviews.length > 0 ? (
                            <View className="gap-3">
                                <Text weight="bold">
                                    {`Opinie (${data.reviewCount})`}
                                </Text>
                                {/* The profile carries a page of reviews, not
                                    all of them. Saying how many there are keeps
                                    the list from reading as the whole picture
                                    when the school has ninety. */}
                                {data.reviewCount > data.reviews.length ? (
                                    <Text className="text-sm text-muted-foreground">
                                        {`Pokazujemy ${data.reviews.length} najnowszych. Pozostałe zobaczysz w przeglądarce.`}
                                    </Text>
                                ) : null}
                                {data.reviews.map((review) => (
                                    <Card key={review.uuid} className="gap-1">
                                        <View className="flex-row items-center gap-1">
                                            <Star
                                                size={14}
                                                color={colors.primary}
                                            />
                                            <Text className="text-sm">
                                                {review.rating.toFixed(1)}
                                            </Text>
                                        </View>
                                        {review.comment ? (
                                            <Text className="text-sm">
                                                {review.comment}
                                            </Text>
                                        ) : null}
                                    </Card>
                                ))}
                            </View>
                        ) : null}
                    </View>
                ) : null}
            </QueryState>
        </Screen>
    );
}
