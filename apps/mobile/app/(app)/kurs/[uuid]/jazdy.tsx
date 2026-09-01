import { useMemo, useState, type ReactNode } from 'react';
import { SectionList, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { CalendarOff } from 'lucide-react-native';

import {
    EmptyState,
    Group,
    Label,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { LessonActionRow } from '@/features/courses/LessonActionRow';
import { MonthSwitch } from '@/features/courses/MonthSwitch';
import {
    fetchCourseLessons,
    fetchMyCourse,
    type CourseLesson,
} from '@/features/courses/api';
import { monthOf, shiftMonth } from '@/features/courses/lessonMonths';
import {
    formatPracticeAmount,
    formatPracticeUnits,
} from '@/features/lessons/status';
import { cn } from '@/lib/cn';
import { formatDateTime, formatDayHeader } from '@/lib/date';
import { plural } from '@/lib/plural';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * The statuses that mean a lesson is still ahead of the learner.
 *
 * Read from the status, never from a clock: the backend already decides when a
 * confirmed lesson stops being upcoming (it relabels it "Czeka na potwierdzenie
 * szkoły" the moment its end passes), and re-deriving that here would give the
 * two views two different answers. Anything unknown falls into the record half,
 * which is the safe side: a row that promises nothing is better than one that
 * promises a lesson nobody scheduled.
 */
const AHEAD_STATUSES = new Set(['scheduled', 'proposed']);

const isAhead = (lesson: CourseLesson) => AHEAD_STATUSES.has(lesson.status);

type LessonSection = { title: string; data: CourseLesson[] };

/**
 * The learner's own driving lessons, one month at a time.
 *
 * A month is the unit the endpoint takes (it caps a range at 31 days) and the
 * unit the learner asks in - "what did I drive in June", "what is left this
 * month". The rolling thirty-day window it replaced could answer neither: it
 * started today, so every past lesson was simply unreachable.
 *
 * Inside the month the list is ranked instead of merely chronological. What is
 * still ahead sits on the card surface with whatever it lets the learner do;
 * what is behind recedes into the page and is read newest first. Both halves
 * are ordered towards now, because that is where the reader is standing.
 *
 * The screen used to be a stack of identical cards, and identical was literal:
 * this endpoint titles every learner-facing lesson "Twoja jazda" and repeats
 * the instructor and the vehicle in three fields, so the bold line of each card
 * carried no information at all. The rows show the two facts that differ (when,
 * and what state it is in) and say the rest once.
 */
export default function CourseLessonsScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const [month, setMonth] = useState(() => monthOf(new Date()));
    const [actionError, setActionError] = useState<string | null>(null);

    const {
        data: calendar,
        isLoading,
        isRefetching,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid, 'lessons', month.dateFrom],
        queryFn: () => fetchCourseLessons(uuid, month.dateFrom, month.dateTo),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    // The same key and fetcher the course screen already uses, so arriving from
    // there costs no request, and cancelling a lesson (which invalidates the
    // whole 'my-course' prefix) refreshes the hours in the header as well as the
    // list. The calendar payload names neither the course nor its progress, and
    // this screen is the one place the practice hours are the point.
    //
    // It enriches the header rather than gating the screen: if it fails, the
    // month of lessons still renders, exactly as the feed treats the theory
    // summary.
    const courseQuery = useQuery({
        queryKey: ['my-course', uuid],
        queryFn: () => fetchMyCourse(uuid),
        enabled: Boolean(uuid),
    });
    const course = courseQuery.data;

    const policyHours = calendar?.cancellationPolicyHours ?? 0;

    const sections = useMemo<LessonSection[]>(() => {
        const lessons = [...(calendar?.lessons ?? [])].sort((a, b) =>
            `${a.date}T${a.startTime}`.localeCompare(
                `${b.date}T${b.startTime}`,
            ),
        );

        return [
            { title: 'Nadchodzące', data: lessons.filter(isAhead) },
            {
                title: 'Za nami',
                data: lessons.filter((lesson) => !isAhead(lesson)).reverse(),
            },
        ].filter((section) => section.data.length > 0);
    }, [calendar]);

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen edges={['bottom']}>
            <Stack.Screen options={{ title: 'Jazdy' }} />

            <ScreenHeader
                // A licence category is exactly what the plate is for. Without
                // the course there is no category, and an invented letter would
                // be decoration.
                plate={course?.category}
                eyebrow={course?.school.name}
                title={
                    course?.courseLabel?.trim() ||
                    (course ? `Kategoria ${course.category}` : 'Twój kurs')
                }
                stats={
                    course
                        ? [
                              {
                                  label: 'Godziny jazd',
                                  // The unit rides on the total only: the
                                  // label already says these are hours.
                                  value: `${formatPracticeAmount(
                                      course.progress.practice.done,
                                  )} z ${formatPracticeUnits(
                                      course.progress.practice.required,
                                  )}`,
                              },
                              {
                                  // Course-scoped on purpose: it still answers
                                  // "what is booked" while the reader is paging
                                  // through a month that is long over.
                                  label: 'Najbliższa jazda',
                                  value: course.nextLessonAt
                                      ? formatDateTime(course.nextLessonAt)
                                      : 'brak terminu',
                              },
                          ]
                        : []
                }
            />

            {/* Stays out of the scroller: paging months is the main move on
                this screen, and a control that scrolls away asks the reader to
                go back up before every one of them. */}
            <View className="px-5 pb-2 pt-4">
                <MonthSwitch
                    label={month.label}
                    onPrevious={() =>
                        setMonth((current) => shiftMonth(current, -1))
                    }
                    onNext={() => setMonth((current) => shiftMonth(current, 1))}
                />
            </View>

            {actionError && (
                <Text
                    className="px-5 pb-2 text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {actionError}
                </Text>
            )}

            {/* The list is full bleed by design: a row's surface and its
                hairline run edge to edge, so this Screen carries no page
                inset and every block inside pays for its own. QueryState
                pads neither its skeleton nor its error, which left both of
                those states flush against the edge, so the inset is given
                back in exactly the two states that need it. */}
            <View className={cn('flex-1', (isLoading || !!error) && 'px-5')}>
                <QueryState
                    skeleton="list"
                    loadingLabel="Wczytuję jazdy kursu"
                    isLoading={isLoading}
                    isError={!!error}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać jazd."
                >
                    {calendar === null ? (
                        <EmptyState
                            icon={CalendarOff}
                            title="Kalendarz niedostępny"
                            description="Nie udało się wczytać kalendarza tego kursu. Spróbuj ponownie później albo skontaktuj się ze szkołą."
                        />
                    ) : (
                        <SectionList
                            className="flex-1"
                            sections={sections}
                            keyExtractor={(lesson) => lesson.uuid}
                            renderItem={({ item, index }) => (
                                <LessonRow lesson={item} first={index === 0}>
                                    <LessonActionRow
                                        courseUuid={uuid}
                                        lesson={item}
                                        policyHours={policyHours}
                                        onError={setActionError}
                                    />
                                </LessonRow>
                            )}
                            // The count belongs to the title, not to a line
                            // under it: "ile mi zostało w tym miesiącu" is the
                            // same question as "co mnie czeka", and sticky
                            // keeps the answer on screen while the thumb is
                            // halfway down.
                            //
                            // It counts the rows of its own section, which is
                            // deliberately not the count of lessons driven:
                            // "Za nami" also holds an absence and a lesson
                            // still waiting for the school, and a lesson that
                            // never happened must not be read as one that did.
                            // The figure that answers that question is
                            // "Godziny jazd" in the header, which the course
                            // endpoint owns.
                            renderSectionHeader={({ section }) => (
                                <View className="flex-row items-baseline justify-between gap-3 bg-background px-5 pb-2 pt-6">
                                    <Label>{section.title}</Label>
                                    <Label
                                        style={{
                                            fontVariant: ['tabular-nums'],
                                        }}
                                    >
                                        {`${section.data.length} ${plural(
                                            section.data.length,
                                            'jazda',
                                            'jazdy',
                                            'jazd',
                                        )}`}
                                    </Label>
                                </View>
                            )}
                            stickySectionHeadersEnabled
                            showsVerticalScrollIndicator={false}
                            onRefresh={refetch}
                            refreshing={isRefetching}
                            contentContainerStyle={{ paddingBottom: 24 }}
                            ListFooterComponent={
                                // The rule that governs the buttons above, said
                                // before it costs anything rather than in the
                                // alert that follows a late cancellation. The
                                // wording is the one LessonActionRow already
                                // uses a few points up the same screen:
                                // "najpóźniej N h przed" names the deadline,
                                // while "do N h przed" reads as the last N
                                // hours, which is the inverse of the rule. The
                                // payload has always carried the number;
                                // nothing ever showed it.
                                policyHours > 0 && sections.length > 0 ? (
                                    <Group title="Odwołanie i zmiana terminu">
                                        <Row
                                            label="Bez utraty godzin"
                                            value={`najpóźniej ${policyHours} h przed jazdą`}
                                            last
                                        />
                                    </Group>
                                ) : null
                            }
                            ListEmptyComponent={
                                <EmptyState
                                    icon={CalendarOff}
                                    title="Brak jazd w tym miesiącu"
                                    description="Ani odbytych, ani zaplanowanych. Strzałkami u góry sprawdzisz inny miesiąc, a kolejną jazdę umówisz ze szkołą."
                                />
                            }
                        />
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}

/**
 * One lesson, as a row rather than a card.
 *
 * The rank is carried by the surface: what is ahead sits on the card colour
 * with the actions it affords, what is behind recedes into the page. Nothing
 * has to be repeated as a badge on every row for the list to be readable.
 *
 * The status is a word before it is a colour, so it survives a bad screen, a
 * colour-blind reader and a screen reader (DESIGN.md §5 point 4). Only the
 * backend's own destructive tone (an absence) also takes the red.
 */
function LessonRow({
    lesson,
    first,
    children,
}: {
    lesson: CourseLesson;
    /** The first row of a section closes the group with a top hairline. */
    first: boolean;
    /** What the learner may do with this lesson, when anything at all. */
    children: ReactNode;
}) {
    const ahead = isAhead(lesson);
    const missed = lesson.tone === 'destructive';
    const day = formatDayHeader(lesson.date);
    // Where to be, and only while that is still a question: the note carries
    // the start location.
    const meetingPoint = ahead && lesson.note ? `Zbiórka: ${lesson.note}` : '';

    return (
        <View
            className={cn(
                'min-h-[44px] gap-2 border-b border-border px-5 py-3',
                ahead ? 'bg-card' : 'bg-background',
                first && 'border-t',
            )}
        >
            {/* One target for the screen reader instead of four fragments; the
                buttons below stay separately focusable because they sit outside
                this node. An explicit label replaces the child Text rather than
                accumulating it, so every line rendered inside has to be named
                here too, the meeting point included: on an upcoming lesson it
                is the one fact the reader has to act on. */}
            <View
                accessible
                accessibilityLabel={[
                    day,
                    `${lesson.startTime} do ${lesson.endTime}`,
                    lesson.statusLabel,
                    lesson.subtitle,
                    meetingPoint,
                ]
                    .filter(Boolean)
                    .join('. ')}
                className="gap-1"
            >
                <View className="flex-row items-baseline justify-between gap-3">
                    {/* Dates and clock times are scanned down a column rather
                        than read (DESIGN.md §5 point 4). */}
                    <Text
                        weight="bold"
                        className="shrink text-dense"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {day}
                    </Text>
                    <Text
                        weight="bold"
                        className="text-dense"
                        style={{ fontVariant: ['tabular-nums'] }}
                    >
                        {`${lesson.startTime}-${lesson.endTime}`}
                    </Text>
                </View>

                {lesson.statusLabel && (
                    <Text
                        className={cn(
                            'text-dense',
                            missed && 'text-destructive',
                        )}
                    >
                        {lesson.statusLabel}
                    </Text>
                )}

                {/* Instructor and vehicle, which the payload already joins into
                    one line. The card printed the same two names three times. */}
                {lesson.subtitle && (
                    <Text className="text-caption text-muted-foreground">
                        {lesson.subtitle}
                    </Text>
                )}

                {meetingPoint !== '' && (
                    <Text className="text-caption text-muted-foreground">
                        {meetingPoint}
                    </Text>
                )}
            </View>

            {children}
        </View>
    );
}
