import { useState } from 'react';
import { Linking, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { MapPin, Receipt, Star } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Group,
    Label,
    NavRow,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { fetchSchoolDetail, type SchoolDetail } from '@/features/discovery/api';
import { trackFunnelEvent } from '@/features/discovery/funnel';
import { BRAND_NAME } from '@/lib/brand';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { WEB_URL } from '@/lib/env';
import { formatPlnAmount } from '@/lib/money';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { useThemeColors } from '@/theme/useThemeColors';

// The reader has no account and is deciding whether this is the school, so the
// screen ends at the offer: signing up is a checkout with payment and an open
// question about store commission, and the button hands over to the web.
//
// The photo and the logo arrive in the payload and are not drawn: the header
// carries the identity, and an image most schools never uploaded is decoration
// with a loading state.
//
// Reachable as a deep link, so it can be the stack root with no back arrow.
// When the school does not exist `onRetry` never succeeds, which is why the
// error state offers a second way out.
export default function PublicSchoolScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    const school = useQuery({
        queryKey: ['public-school', uuid],
        queryFn: () => fetchSchoolDetail(uuid),
        enabled: !!uuid,
    });
    useAuthErrorSignOut(school.error);

    // The category being read, not the categories being taught. Null until the
    // reader picks one, so the first published offer answers before any
    // interaction and a payload that lands later never has to be pushed into
    // state by an effect.
    const [category, setCategory] = useState<string | null>(null);

    const data = school.data;
    const courses = data?.courses ?? [];
    const course =
        courses.find((item) => item.category === category) ?? courses[0];

    // Categories the school teaches but has not priced. The header names all of
    // them and the picker below names only the priced ones, so without this
    // line the gap between the two lists reads as a bug rather than as a fact
    // about the school.
    const uncovered = (data?.categories ?? []).filter(
        (code) => !courses.some((item) => item.category === code),
    );

    // Only a link the system can actually open. `googleMapsUrl` is typed as a
    // plain nullable string (src/features/discovery/api.ts), so the shape is
    // checked here rather than handed straight to the OS.
    const rawMapsUrl = data?.location?.googleMapsUrl ?? '';
    const mapsUrl = /^https?:\/\//.test(rawMapsUrl) ? rawMapsUrl : '';

    return (
        <Screen
            scroll
            edges={['bottom']}
            className="pb-6"
            onRefresh={school.refetch}
        >
            {/* The bar keeps the name, the way the staff profile does. This
                route is reachable as a deep link, so the bar is frequently the
                only thing left once the reader has scrolled the header away,
                and a generic "Profil szkoły" there would name no school. */}
            {/* The navigator title stays generic on purpose: the header right
                below it already carries the school's name in full, and both
                are on screen at once, so repeating it there says the same thing
                twice in two sizes. */}
            <Stack.Screen options={{ title: 'Szkoła jazdy' }} />

            {/* The header and the row groups run edge to edge, so the gutter
                belongs to the placeholder states rather than to the screen. */}
            <View
                className={cn(
                    (school.isLoading || !!school.error) && 'px-5 pt-6',
                )}
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję profil szkoły"
                    isLoading={school.isLoading}
                    isError={!!school.error}
                    onRetry={school.refetch}
                    errorText="Nie udało się wczytać szkoły."
                    secondaryAction={{
                        label: 'Wróć do wyszukiwarki',
                        onPress: () => router.replace('/wyszukiwarka'),
                    }}
                >
                    {data && (
                        <View>
                            <ScreenHeader
                                // No plate: it carries a licence category or
                                // the trade's "L", and a name has neither.
                                eyebrow={data.city}
                                title={data.name}
                                stats={schoolStats(data)}
                            />

                            {data.description !== '' && (
                                <View className="px-5 pt-5">
                                    {/* The only field on this payload the
                                        school wrote itself. Everything else is
                                        a number somebody else computed about
                                        them, and this one was being fetched and
                                        dropped. */}
                                    <Text>{data.description}</Text>
                                </View>
                            )}

                            {courses.length > 0 ? (
                                <>
                                    <View className="gap-3 px-5 pt-5">
                                        <Label>Oferta</Label>
                                        {courses.length > 1 && (
                                            <SegmentedControl
                                                options={courses.map(
                                                    (item) => ({
                                                        value: item.category,
                                                        label: item.category,
                                                    }),
                                                )}
                                                value={course.category}
                                                onChange={setCategory}
                                            />
                                        )}
                                    </View>

                                    <Group>
                                        <Row
                                            label="Cena"
                                            value={formatPlnAmount(
                                                course.basePrice,
                                                'PLN',
                                            )}
                                            // The price is never withheld for
                                            // a missing source: that gate
                                            // belongs to the comparator.
                                            hint={
                                                course.priceSourceLabel ||
                                                undefined
                                            }
                                        />
                                        <Row
                                            label="Teoria"
                                            value={formatHours(
                                                course.theoryHours,
                                            )}
                                        />
                                        <Row
                                            label="Jazdy"
                                            value={formatHours(
                                                course.practiceHours,
                                            )}
                                        />
                                        <Row
                                            label="Najbliższy start"
                                            value={
                                                course.nextCourseStart
                                                    ? formatDate(
                                                          course.nextCourseStart,
                                                      )
                                                    : 'do uzgodnienia'
                                            }
                                        />
                                        <Row
                                            label="Raty"
                                            value={
                                                course.installmentsAvailable
                                                    ? 'dostępne'
                                                    : 'brak'
                                            }
                                            last
                                        />
                                    </Group>

                                    <View className="gap-1 px-5 pt-2">
                                        {/* `isComparable` is the backend's
                                            finished answer, so the copy names
                                            the consequence and never guesses
                                            which of its three inputs is the
                                            one missing. */}
                                        <Text className="text-caption text-muted-foreground">
                                            {course.isComparable
                                                ? 'Cena zweryfikowana, porównujemy ją z ofertami innych szkół.'
                                                : 'Tej ceny nie porównujemy z ofertami innych szkół, bo brakuje danych, żeby zrobić to uczciwie.'}
                                        </Text>
                                        {uncovered.length > 0 && (
                                            <Text className="text-caption text-muted-foreground">
                                                {`Szkoła uczy też kategorii ${uncovered.join(', ')}, ale nie ma dla ${plural(
                                                    uncovered.length,
                                                    'niej',
                                                    'nich',
                                                    'nich',
                                                )} ceny w aplikacji.`}
                                            </Text>
                                        )}
                                    </View>

                                    <View className="gap-2 px-5 pt-5">
                                        <Button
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
                                            {`Zapisz się na kategorię ${course.category}`}
                                        </Button>
                                        <Text className="text-center text-caption text-muted-foreground">
                                            Zapisy prowadzimy na stronie{' '}
                                            {BRAND_NAME}.
                                        </Text>
                                    </View>
                                </>
                            ) : (
                                <EmptyState
                                    icon={Receipt}
                                    title="Brak cennika"
                                    description="Szkoła nie opublikowała jeszcze oferty. Cenę i najbliższy termin ustalisz bezpośrednio z nią."
                                />
                            )}

                            <Group title="O szkole">
                                <Row
                                    label="Adres"
                                    value={
                                        data.address
                                            ? `${data.address}, ${data.city}`
                                            : data.city
                                    }
                                />
                                {/* Both states, not only the flattering one. A
                                    badge that shows up when the school is in
                                    the register and vanishes otherwise leaves
                                    the reader unable to tell "not verified"
                                    from "nobody asked". */}
                                <Row
                                    label="Rejestr OSK"
                                    value={
                                        data.isRegistryVerified
                                            ? 'Zweryfikowany'
                                            : 'Bez potwierdzenia'
                                    }
                                    last={!mapsUrl}
                                />
                                {mapsUrl ? (
                                    <NavRow
                                        icon={MapPin}
                                        label="Pokaż dojazd"
                                        description="Otworzy się w mapach"
                                        onPress={() =>
                                            void Linking.openURL(mapsUrl)
                                        }
                                        last
                                    />
                                ) : null}
                            </Group>

                            {data.reviews.length > 0 ? (
                                <>
                                    <Group title="Opinie">
                                        {data.reviews.map((review, index) => (
                                            <ReviewRow
                                                key={review.uuid}
                                                review={review}
                                                last={
                                                    index ===
                                                    data.reviews.length - 1
                                                }
                                            />
                                        ))}
                                    </Group>
                                    {/* The profile carries a page of reviews,
                                        not all of them. Saying how many there
                                        are keeps the list from reading as the
                                        whole picture when the school has
                                        ninety. */}
                                    {data.reviewCount > data.reviews.length && (
                                        <Text className="px-5 pt-2 text-caption text-muted-foreground">
                                            {`Pokazujemy ${data.reviews.length} ${plural(
                                                data.reviews.length,
                                                'najnowszą opinię',
                                                'najnowsze opinie',
                                                'najnowszych opinii',
                                            )}. Pozostałe zobaczysz w przeglądarce.`}
                                        </Text>
                                    )}
                                </>
                            ) : (
                                <View className="px-5 pt-6">
                                    <Text className="text-dense text-muted-foreground">
                                        {data.reviewCount === 0
                                            ? 'Szkoła nie ma jeszcze opinii. Wystawiają je kursanci po zakończeniu kursu.'
                                            : 'Opinie tej szkoły przeczytasz w przeglądarce.'}
                                    </Text>
                                </View>
                            )}
                        </View>
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}

// The author and the date come down with every review: a rating nobody signed
// and nobody dated is what a reader discounts before trusting an average.
function ReviewRow({
    review,
    last,
}: {
    review: SchoolDetail['reviews'][number];
    last: boolean;
}) {
    const colors = useThemeColors();
    const meta = [
        review.authorName || 'Kursant',
        review.createdAt ? formatDate(review.createdAt) : null,
    ]
        .filter(Boolean)
        .join(' · ');

    return (
        <View
            className={cn('gap-1 px-5 py-3', !last && 'border-b border-border')}
        >
            <View className="flex-row items-center justify-between gap-3">
                <View className="flex-row items-center gap-1">
                    <Star size={14} color={colors.primary} />
                    <Text
                        weight="bold"
                        className="text-dense"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {formatRating(review.rating)}
                    </Text>
                </View>
                <Text
                    className="shrink text-right text-caption text-muted-foreground"
                    numberOfLines={1}
                    // Carries the date, which is scanned down the column with
                    // the ratings rather than read (DESIGN.md §5 point 4).
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {meta}
                </Text>
            </View>
            {review.comment !== '' && (
                <Text className="text-dense">{review.comment}</Text>
            )}
        </View>
    );
}

// "Kategorie" belongs here because it answers the qualifying question, which
// matters most for a school with no published price list. The price does not:
// it belongs to one category, chosen further down, so a "Cena od" beside the
// name would either repeat or contradict the row three lines below it.
function schoolStats(school: SchoolDetail): { label: string; value: string }[] {
    return [
        {
            label: 'Kategorie',
            value:
                school.categories.length > 0
                    ? school.categories.join(' ')
                    : 'brak',
        },
        {
            // The count rides with the mark instead of taking a column of its
            // own: a rating is only worth as much as the number of people who
            // gave it, and the header lays three stats out as equal
            // columns, so a fourth would cramp all four.
            label: 'Ocena',
            value:
                school.reviewCount > 0
                    ? `${formatRating(school.rating)} / 5 (${school.reviewCount})`
                    : 'brak opinii',
        },
        {
            // Null is the backend withholding a rate computed from too few
            // learners (L26-SEC-12). It is not a zero and must not read like
            // one.
            label: 'Zdawalność',
            value:
                school.passRate === null
                    ? 'za mało danych'
                    : `${school.passRate}%`,
        },
    ];
}

/** Polish writes a decimal with a comma: 4.5 is read as "4,5". */
function formatRating(value: number): string {
    return value.toFixed(1).replace('.', ',');
}

// Zero is a real answer: an offer can require no theory hours, so an absent
// field and a stated zero must not render the same.
function formatHours(hours: number | undefined): string {
    if (hours === undefined) return 'nie podano';
    return `${hours} ${plural(hours, 'godzina', 'godziny', 'godzin')}`;
}
