import { useEffect, useState } from 'react';
import { FlatList, Pressable, View } from 'react-native';
import { router } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { SearchX } from 'lucide-react-native';

import {
    Button,
    EmptyState,
    Input,
    Label,
    QueryState,
    Screen,
    ScreenHeader,
    Tabs,
    Text,
} from '@/components/ui';
import {
    SEARCH_CATEGORIES,
    fetchSchoolSearch,
    type SearchCategory,
    type SearchResult,
} from '@/features/discovery/api';
import { trackFunnelEvent } from '@/features/discovery/funnel';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

const DEFAULT_CATEGORY: SearchCategory = 'B';

// Seven codes as one strip. `SegmentedControl` is the other single-choice
// shape and the wrong one here: it sizes every segment to its label inside one
// box, and seven of them do not fit across 390 dp.
const CATEGORY_OPTIONS = SEARCH_CATEGORIES.map((code) => ({
    value: code,
    label: code,
    spokenLabel: `Kategoria ${code}`,
}));

// One question, which school to call for the licence the reader came for, so
// the screen is a price table rather than a feed of cards. City first, because
// a learner picks a school near where they live; the desk filters (price
// ranges, radius, verification) stay on the web.
export default function SearchScreen() {
    const [category, setCategory] = useState<SearchCategory>(DEFAULT_CATEGORY);
    const [city, setCity] = useState('');
    const [debouncedCity, setDebouncedCity] = useState('');

    // Typing a city name sends one request per pause, not per keystroke.
    useEffect(() => {
        const timer = setTimeout(() => setDebouncedCity(city.trim()), 400);
        return () => clearTimeout(timer);
    }, [city]);

    const search = useQuery({
        queryKey: ['school-search', category, debouncedCity],
        queryFn: () =>
            fetchSchoolSearch({
                category,
                city: debouncedCity || undefined,
            }),
    });
    useAuthErrorSignOut(search.error);

    const items = search.data?.items ?? [];
    const totalCount = search.data?.totalCount ?? 0;

    // Same steps the web records, so the funnel report sees both halves of the
    // traffic instead of whichever one uses a laptop.
    useEffect(() => {
        if (!search.data) return;
        trackFunnelEvent(
            items.length === 0 ? 'SEARCH_NO_RESULTS' : 'SEARCH_RESULTS',
            { category },
        );
    }, [search.data, items.length, category]);

    // The header names what was asked for rather than a city the backend
    // confirmed: `city` is matched with `icontains`, so "Ruda" legitimately
    // answers with Ruda Śląska too. Each row names the city it sits in, which
    // is why that line stays on the row even when a city was typed.
    const cityTitle = debouncedCity
        ? debouncedCity.charAt(0).toUpperCase() + debouncedCity.slice(1)
        : 'Cała Polska';

    // Keyed on the data, not on `isLoading`: a first fetch that failed leaves
    // `isLoading` false with no data, which put "Szkoły 0" directly above the
    // error line. No answer is not the answer zero.
    const schoolCount = search.data ? String(totalCount) : '…';

    // The request sends no `limit`, so the backend applies its default of ten
    // while `totalCount` counts every match. Ten of forty-two with nothing said
    // about the rest reads as "this is the whole market" (L26-MOB-B02).
    // Deliberately not `ListTruncationNotice`: its sentence sends the reader to
    // a school panel, which is not where a public search continues.
    const truncation =
        items.length > 0 && totalCount > items.length
            ? debouncedCity
                ? `Widocznych ${items.length} z ${totalCount} szkół. Pokazujemy najwyżej oceniane.`
                : `Widocznych ${items.length} z ${totalCount} szkół. Wpisz miasto, żeby zobaczyć szkoły w swojej okolicy.`
            : null;

    const clearCity = () => {
        setCity('');
        // The debounced copy as well, so the button answers now instead of in
        // 400 ms.
        setDebouncedCity('');
    };

    // An empty result is almost always a filter, not an empty market, so the
    // state carries the way out of the narrower filter rather than only
    // describing the hole. With no city and the default category there is
    // nothing left to loosen, and a button that changes nothing is worse than
    // none.
    const emptyAction = debouncedCity ? (
        <Button variant="outline" onPress={clearCity}>
            Szukaj w całej Polsce
        </Button>
    ) : category !== DEFAULT_CATEGORY ? (
        <Button variant="outline" onPress={() => setCategory(DEFAULT_CATEGORY)}>
            {`Pokaż kategorię ${DEFAULT_CATEGORY}`}
        </Button>
    ) : undefined;

    return (
        <Screen edges={['top']}>
            <ScreenHeader
                // The one plate that is not decoration: a licence category is
                // exactly the short fact the sign on a training car carries.
                plate={category}
                eyebrow="Szkoły jazdy"
                title={cityTitle}
                stats={[{ label: 'Szkoły', value: schoolCount }]}
            >
                {/* The field sits on the plate, right under the number it
                    changes. On a phone the city is the query, so it belongs to
                    the header rather than to a filter band below it. */}
                <Input
                    value={city}
                    onChangeText={setCity}
                    placeholder="Miasto, np. Warszawa"
                    autoCorrect={false}
                    accessibilityLabel="Miasto"
                    returnKeyType="search"
                    onSubmitEditing={() => setDebouncedCity(city.trim())}
                />
            </ScreenHeader>

            <Label className="px-5 pb-2 pt-4">Kategoria</Label>
            <Tabs
                options={CATEGORY_OPTIONS}
                value={category}
                onChange={setCategory}
            />

            {/* QueryState brings no padding of its own, and the list below
                it is full bleed (the hairlines run edge to edge and each row
                pays its own px-5), so the gutter goes to those two states. */}
            <View
                className={cn(
                    'flex-1',
                    (search.isLoading || !!search.error) && 'px-5 pt-4',
                )}
            >
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję szkoły"
                    isLoading={search.isLoading}
                    isError={!!search.error}
                    onRetry={search.refetch}
                    errorText="Nie udało się wczytać wyników."
                >
                    <FlatList
                        className="flex-1"
                        data={items}
                        keyExtractor={(item) => item.uuid}
                        renderItem={({ item, index }) => (
                            <SchoolRow
                                school={item}
                                category={category}
                                first={index === 0}
                            />
                        )}
                        showsVerticalScrollIndicator={false}
                        // A tap on a result while the keyboard is up opens the
                        // school instead of being spent dismissing it.
                        keyboardShouldPersistTaps="handled"
                        keyboardDismissMode="on-drag"
                        contentContainerStyle={{ paddingBottom: 24 }}
                        onRefresh={search.refetch}
                        refreshing={search.isRefetching}
                        ListHeaderComponent={
                            items.length > 0 ? (
                                // The backend orders by rating and nobody said
                                // so, which left the top row looking arbitrary.
                                <Label className="px-5 pb-2 pt-4">
                                    Od najwyższej oceny
                                </Label>
                            ) : null
                        }
                        ListFooterComponent={
                            truncation ? (
                                <Text
                                    className="px-5 pt-4 text-center text-caption text-muted-foreground"
                                    style={{ fontVariant: ['tabular-nums'] }}
                                >
                                    {truncation}
                                </Text>
                            ) : null
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={SearchX}
                                title="Brak szkół"
                                description={
                                    debouncedCity
                                        ? `Nie znaleźliśmy w tym mieście szkoły z kategorią ${category}. Sprawdź pisownię albo poszukaj w większej miejscowości obok.`
                                        : `Nie mamy jeszcze żadnej szkoły z kategorią ${category}. Wybierz inną kategorię albo zajrzyj tu później.`
                                }
                                action={emptyAction}
                            />
                        }
                    />
                </QueryState>
            </View>
        </Screen>
    );
}

// The reader is comparing, so the name and the money share the first line and
// everything below is quieter. No chevron: every row opens a profile, so an
// arrow marks nothing and takes the right edge from the price column.
function SchoolRow({
    school,
    category,
    first,
}: {
    school: SearchResult;
    /** The searched category, which is the one this school is priced for. */
    category: SearchCategory;
    /** The first row closes the group under its label with a top hairline. */
    first: boolean;
}) {
    // The endpoint filters offers to the searched category and orders them by
    // price, so the first entry is the cheapest. A school may sell several in
    // one category, which is why the number keeps its "od".
    const course = school.courses.find((item) => item.category === category);
    const price = course
        ? `od ${formatPlnAmount(course.basePrice, 'PLN')}`
        : null;

    // A null pass rate is the backend withholding a rate computed from too few
    // learners (L26-SEC-12), and an average of nothing is not an average, so
    // both stay off the row rather than printing a confident zero. The city
    // never does: the search matches it as a substring, so a list can hold two.
    const meta = [
        school.city,
        school.reviewCount > 0
            ? `${formatRating(school.rating)} (${school.reviewCount} ${plural(
                  school.reviewCount,
                  'opinia',
                  'opinie',
                  'opinii',
              )})`
            : null,
        school.passRate === null ? null : `zdawalność ${school.passRate}%`,
    ].filter(Boolean);

    const nearest = school.nearestAvailability;
    const availability = nearest
        ? `Wolny termin: ${formatDate(nearest.date)}, ${nearest.startsAt}`
        : 'Terminy do uzgodnienia ze szkołą';

    // Everything the row shows, in reading order. The eye takes the price out
    // of the right column; a screen reader has no column, so the label says
    // which number that is.
    const label = [
        school.name,
        price ? `cena ${price}` : 'brak cennika',
        ...meta,
        availability,
    ].join('. ');

    return (
        <Pressable
            accessibilityRole="button"
            accessibilityLabel={label}
            onPress={() => {
                trackFunnelEvent('SCHOOL_OPENED', { schoolUuid: school.uuid });
                router.push(`/szkola-jazdy/${school.uuid}`);
            }}
            className="active:opacity-70"
        >
            <View
                className={cn(
                    'gap-0.5 border-b border-border bg-card px-5 py-3',
                    first && 'border-t',
                )}
            >
                <View className="flex-row items-center gap-3">
                    <Text weight="bold" numberOfLines={1} className="flex-1">
                        {school.name}
                    </Text>
                    {price ? (
                        <Text
                            weight="bold"
                            className="text-dense"
                            // The column the reader runs an eye down, so the
                            // digits keep one width (DESIGN.md §5 point 4).
                            style={{ fontVariant: ['tabular-nums'] }}
                        >
                            {price}
                        </Text>
                    ) : (
                        <Text className="text-caption text-muted-foreground">
                            brak cennika
                        </Text>
                    )}
                </View>

                <Text
                    numberOfLines={1}
                    className="text-dense text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {meta.join(' · ')}
                </Text>

                {/* A published slot is the exception on this list and the
                    only thing on the row that can be acted on today, so it
                    keeps the full text colour while a school with no
                    schedule recedes. The words differ too, so nothing here
                    rides on tone alone. */}
                <Text
                    className={cn(
                        'text-caption',
                        nearest ? 'text-foreground' : 'text-muted-foreground',
                    )}
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {availability}
                </Text>
            </View>
        </Pressable>
    );
}

/** Polish writes a decimal with a comma: 4.5 is read as "4,5". */
function formatRating(value: number): string {
    return value.toFixed(1).replace('.', ',');
}
