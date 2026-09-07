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

/**
 * A school's public profile on a phone (L26-DISC-04).
 *
 * The reader has no account here and is deciding one thing: whether this is the
 * school. So the screen answers in that order - who they are and the facts that
 * decide, what they say in their own words, what the course costs, and only
 * then what other learners thought of it.
 *
 * Ends at the offer, deliberately. Signing up is a checkout with payment, its
 * own row (`L26-PAY-04`) and its own open question about store commission, so
 * the button here hands over to the web rather than pretending the flow
 * continues natively.
 *
 * One button, not one per offer. Three categories used to put three identical
 * primary buttons on one viewport, and a screen with three primaries has none:
 * the category is a choice (`SegmentedControl`) and the action after it is
 * single.
 *
 * The photo and the logo arrive in the payload and are deliberately not drawn.
 * On the old screen they were the only thing identifying anything, which is the
 * problem rather than the feature: the header carries the identity now, and a
 * hero image most schools never uploaded is decoration with a loading state.
 *
 * Reachable as a deep link (ad, saved link, notification), which makes it the
 * root of the navigation stack with no back arrow. When the school genuinely
 * does not exist, `onRetry` never succeeds, so the error state also offers a
 * way back into the app instead of leaving the system back button as the only
 * exit (QA-MOBILE-029).
 */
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
                                // No plate. A school's name has no letter that
                                // means anything, and an initial on the plate
                                // is decoration the owner has already turned
                                // down twice: the plate carries a licence
                                // category or the trade's own "L", nothing
                                // else.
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
                                            // Where the number came from, in
                                            // the school's own words. The price
                                            // itself is never withheld for a
                                            // missing source: that gate belongs
                                            // to the three-school comparator,
                                            // not to this profile
                                            // (QA-MOBILE-022).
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

/**
 * One review as a row, not as a card.
 *
 * The author and the date come down with every review and were being thrown
 * away, which left a lone star over a number. A rating nobody signed and nobody
 * dated is worth less than one somebody did, and it is exactly what a reader
 * checks before trusting an average.
 */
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

/**
 * The facts a prospect weighs first, on the header instead of scattered through
 * cards: what the school teaches, what other learners think of it, and whether
 * they pass.
 *
 * "Kategorie" is here rather than beside the offer because it answers the
 * qualifying question, whether this school teaches the licence the reader came
 * for, and that question is at its sharpest for a school with no published
 * price list: the empty state tells the reader to phone the school, and it is
 * this line that says what to phone about.
 *
 * The price is deliberately absent. It belongs to one category, the category is
 * a choice the reader makes further down, and a "Cena od" beside the name
 * therefore either repeats the "Cena" row three lines below it or contradicts
 * it, depending on which offer happens to be selected.
 */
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

/**
 * Hours as a phrase rather than an "h", agreed with the number.
 *
 * Zero is a real answer and not a missing one: an offer can require no theory
 * hours at all, so an absent field ("nie podano") and a stated zero must not
 * render the same.
 */
function formatHours(hours: number | undefined): string {
    if (hours === undefined) return 'nie podano';
    return `${hours} ${plural(hours, 'godzina', 'godziny', 'godzin')}`;
}
