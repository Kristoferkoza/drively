import { Linking, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { FileCheck2, Mail, Phone } from 'lucide-react-native';

import {
    Badge,
    Card,
    Group,
    Heading,
    NavRow,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { LessonCloseCard } from '@/features/lessons/LessonCloseCard';
import { fetchSchoolLesson, type SchoolLesson } from '@/features/lessons/api';
import { getLessonOutcome } from '@/features/lessons/lessonOutcome';
import {
    formatLessonTime,
    formatPracticeUnits,
    getLessonStatusBadge,
} from '@/features/lessons/status';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { formatDayHeader } from '@/lib/date';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * One lesson, opened from the school-work home, the week agenda or the lesson
 * list.
 *
 * A deep link still guards on the lessons section, since hiding a row is not
 * authorization. The backend narrows further, because this payload carries
 * student PII: a member who only teaches gets 404 for a colleague's lesson, and
 * that lands in the error state below. Retrying a 404 never succeeds, and a
 * link opened from a notification can make this screen the root of the stack
 * with no back arrow, so the error state offers a way out as well as a retry
 * (QA-MOBILE-029).
 *
 * The order is the instructor's: who and when on the plate, then the one tap
 * that reaches them, then the facts, then closing the lesson. It used to be
 * five cards of equal weight, which made a status chip on an ordinary lesson
 * the heaviest thing on the screen and left the learner's number on a button
 * whose label wrapped.
 */
export default function SchoolLessonDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('lessons:view');
    const schoolUuid = access.schoolUuid;

    const lesson = useQuery({
        queryKey: ['school-lesson', schoolUuid, uuid],
        queryFn: () => fetchSchoolLesson(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(lesson.error);

    const data = lesson.data;

    // The skeleton, the retry button and the gate's refusal line carry no
    // horizontal padding of their own, and what they stand in for is a
    // full-bleed plate over full-bleed groups that must not gain any. So the
    // inset belongs to the chrome, and only for as long as the chrome is up
    // (same reasoning, and the same expression, as szkola/finanse.tsx).
    const chrome =
        access.status === 'error' || lesson.isLoading || !!lesson.error;

    // `refetch` ignores a query's `enabled`, and this gesture sits on the
    // Screen, which wraps SchoolGate rather than living inside it. Wired only
    // once there is a school to ask about: on the gate's refusal a pull would
    // otherwise call the endpoint with "undefined" in the path.
    const refresh = schoolUuid ? () => lesson.refetch() : undefined;

    return (
        <Screen
            scroll
            edges={['bottom']}
            className={chrome ? 'px-5 pb-6 pt-5' : 'pb-6'}
            onRefresh={refresh}
        >
            <Stack.Screen options={{ title: 'Jazda' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do jazd tej szkoły."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję jazdę"
                    isLoading={lesson.isLoading}
                    isError={!!lesson.error}
                    onRetry={lesson.refetch}
                    errorText="Nie udało się wczytać tej jazdy."
                    secondaryAction={{
                        label: 'Wróć do listy jazd',
                        onPress: () => router.replace('/szkola/jazdy'),
                    }}
                >
                    {data && (
                        <View>
                            <ScreenHeader
                                // The one short sanctioned fact this object
                                // carries. It is decoration here, hidden from
                                // assistive tech by the primitive, so the
                                // category is a labelled row further down as
                                // well.
                                plate={data.category || undefined}
                                eyebrow={formatDayHeader(data.date)}
                                title={data.studentName}
                                stats={[
                                    {
                                        label: 'Godziny',
                                        value: `${formatLessonTime(
                                            data.startTime,
                                        )} - ${formatLessonTime(data.endTime)}`,
                                    },
                                    {
                                        label: 'Praktyka',
                                        value: formatPracticeUnits(
                                            data.practiceUnits,
                                        ),
                                    },
                                ]}
                            />

                            <LessonStateCard lesson={data} />

                            <ContactGroup lesson={data} />

                            <DetailsGroup lesson={data} />

                            {/* The card gates itself on the same two flags.
                                Naming them here as well keeps an empty inset
                                out of the layout for everyone who may only
                                read the lesson. */}
                            {(data.canComplete || data.canMarkNoShow) && (
                                <View className="px-5 pt-5">
                                    <LessonCloseCard
                                        lesson={data}
                                        schoolUuid={schoolUuid as string}
                                    />
                                </View>
                            )}

                            {/* The official entry exists only once the lesson
                                is closed - the backend creates it at
                                completion, so offering it earlier would open an
                                empty screen. */}
                            {data.status === 'completed' && (
                                <Group>
                                    <NavRow
                                        icon={FileCheck2}
                                        label="Karta zajęć i podpisy"
                                        description="Wpis do dokumentacji, podpisy stron i wnioski o korektę."
                                        onPress={() =>
                                            router.push(
                                                `/szkola/dokumentacja/${data.uuid}`,
                                            )
                                        }
                                        last
                                    />
                                </Group>
                            )}
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

/**
 * The one card and the one marker on this screen, and only when the lesson is
 * not the ordinary case.
 *
 * A scheduled lesson is what the instructor expects to find, so it gets neither
 * badge nor marker: marking every lesson marks none of them (DESIGN.md section
 * 5, one marker per view). The web panel still prints "Zaplanowana" on this
 * object, which makes this a deliberate divergence rather than an oversight.
 */
function LessonStateCard({ lesson }: { lesson: SchoolLesson }) {
    if (lesson.status === 'scheduled') return null;

    const badge = getLessonStatusBadge(lesson.status);
    const outcome = getLessonOutcome(lesson);

    return (
        <Card weight="hero" marker className="mx-5 mt-5 gap-2">
            <Badge variant={badge.variant}>{badge.label}</Badge>

            {/* `getLessonOutcome` speaks for a lesson that is already closed
                and stays silent while one is still open, so the single open
                exception says its own sentence here. */}
            {lesson.status === 'proposed' && (
                <Text className="text-dense text-muted-foreground">
                    Kursant nie potwierdził jeszcze tego terminu.
                </Text>
            )}

            {outcome && (
                <View className="gap-1">
                    <Heading className="text-section">{outcome.title}</Heading>
                    {!!outcome.byLine && (
                        <Text className="text-dense text-muted-foreground">
                            {outcome.byLine}
                        </Text>
                    )}
                    {!!outcome.note && (
                        <Text className="text-dense">{outcome.note}</Text>
                    )}
                </View>
            )}
        </Card>
    );
}

/**
 * How to reach the learner, as a band a thumb can aim at.
 *
 * This is the reason an instructor opens a lesson on a phone rather than in the
 * panel: somebody is ten minutes late and the number has to be one tap away.
 * The number and the address are the headline of their own row, so they stay
 * readable even when the dialler cannot be opened at all.
 */
function ContactGroup({ lesson }: { lesson: SchoolLesson }) {
    const hasContact = !!lesson.studentPhone || !!lesson.studentEmail;

    return (
        <Group title="Kontakt z kursantem">
            {!!lesson.studentPhone && (
                <NavRow
                    icon={Phone}
                    label={lesson.studentPhone}
                    description="Zadzwoń do kursanta"
                    className={
                        lesson.studentEmail ? 'border-b border-border' : ''
                    }
                    onPress={() =>
                        void Linking.openURL(
                            `tel:${lesson.studentPhone.replace(/\s/g, '')}`,
                        )
                    }
                />
            )}

            {!!lesson.studentEmail && (
                <NavRow
                    icon={Mail}
                    label={lesson.studentEmail}
                    description="Napisz do kursanta"
                    onPress={() =>
                        void Linking.openURL(`mailto:${lesson.studentEmail}`)
                    }
                    last
                />
            )}

            {!hasContact && (
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Kursant nie ma zapisanych danych kontaktowych.
                    </Text>
                </View>
            )}
        </Group>
    );
}

/** The facts as rows: a section closed in a card spends the screen on padding. */
function DetailsGroup({ lesson }: { lesson: SchoolLesson }) {
    return (
        <Group title="Szczegóły">
            <Row label="Temat" value={lesson.topicLabel} />
            {/* The plate carries the category too, and the primitive hides it
                from assistive tech on purpose. This row is where a screen
                reader finds the category, and where it survives an empty value
                that would drop the plate altogether. */}
            <Row label="Kategoria" value={lesson.category || 'brak'} />
            <Row label="Instruktor" value={lesson.instructorName} />
            <Row label="Pojazd" value={lesson.vehicleName} />
            <Row label="Rozliczenie" value={settlement(lesson)} />
            <Row
                label="Miejsce zbiórki"
                value={lesson.startLocation || 'Miejsce nieustalone'}
                last={!lesson.startLocationNote}
            />
            {!!lesson.startLocationNote && (
                <View className="px-5 pb-3">
                    <Text className="text-caption text-muted-foreground">
                        {lesson.startLocationNote}
                    </Text>
                </View>
            )}
        </Group>
    );
}

/**
 * Which pot this hour comes out of.
 *
 * The backend names the service on an hour-balance lesson; a course lesson has
 * no name of its own, so the client says what it is. The licence category is
 * deliberately not folded in here: it has a row of its own, which is what keeps
 * it readable on both branches.
 */
function settlement(lesson: SchoolLesson): string {
    return lesson.sourceType === 'driving_hour_balance'
        ? lesson.serviceName || 'Saldo godzin'
        : 'Godziny z kursu';
}
