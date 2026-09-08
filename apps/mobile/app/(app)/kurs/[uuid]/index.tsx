import { Linking, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import {
    BookOpen,
    CalendarClock,
    FileCheck,
    GraduationCap,
    Mail,
    MessageCircle,
    Phone,
} from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    EmptyState,
    Group,
    Label,
    NavRow,
    ProgressBar,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { fetchMyCourse, type MyCourseDetail } from '@/features/courses/api';
import { COURSE_STATUS } from '@/features/courses/status';
import {
    formatPracticeAmount,
    formatPracticeUnits,
} from '@/features/lessons/status';
import { cn } from '@/lib/cn';
import { formatDate, formatDateTime } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

/**
 * Parity with web `lib/status/payments.ts` (L26-DS-07), the feminine column.
 *
 * That map deliberately keeps two genders for every status, because web says
 * the word about "płatność" in one place and about "kurs" in another. This
 * copy took the masculine form for three statuses and the feminine one for
 * FAILED, so the group read "Opłacony ... Odrzucona" about the same noun. The
 * group is titled "Płatność", so the feminine column is the one that agrees
 * with it; picking a column is parity, inventing a label would not be.
 */
const PAYMENT: Record<
    NonNullable<MyCourseDetail['payment']>['status'] | 'MISSING',
    {
        label: string;
        variant: 'success' | 'warning' | 'destructive' | 'pending';
    }
> = {
    SUCCEEDED: { label: 'Opłacona', variant: 'success' },
    PARTIALLY_REFUNDED: { label: 'Częściowo zwrócona', variant: 'warning' },
    REFUNDED: { label: 'Zwrócona', variant: 'warning' },
    FAILED: { label: 'Odrzucona', variant: 'destructive' },
    MISSING: { label: 'Brak płatności', variant: 'pending' },
};

/**
 * Why this course cannot be booked, said in the learner's own terms.
 *
 * The backend's available-slots lookup only resolves an ACTIVE enrollment
 * (`get_user_active_course_or_404`), so a suspended or finished course 404s
 * there, and without an assigned instructor nobody materialises slots at all.
 * Web gates the equivalent card the same way (`CourseLessonBookingCard.tsx`),
 * so this is the same rule, not a second one.
 *
 * ACTIVE maps to null on purpose: the lookup then falls through to the
 * instructor sentence, because on an active course the only reason left is
 * that nobody is assigned yet.
 */
const BOOKING_BLOCKED: Record<MyCourseDetail['status'], string | null> = {
    ACTIVE: null,
    SUSPENDED: 'Kurs jest zawieszony, więc nie umówisz teraz jazdy.',
    INACTIVE: 'Kurs jest zakończony, więc nie umówisz już jazdy.',
};

const NO_INSTRUCTOR =
    'Jazdy będzie można umawiać, kiedy szkoła przypisze instruktora.';

export default function CourseDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();

    const {
        data: course,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid],
        queryFn: () => fetchMyCourse(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    return (
        // The native stack header owns the top inset, so only guard the bottom.
        <Screen
            scroll
            edges={['bottom']}
            className="pb-6"
            // Only when there is a uuid to spend it on: `refetch` ignores
            // `enabled`, so a pull on a route opened without one would ask the
            // API for `/my-courses/undefined/`.
            onRefresh={uuid ? refetch : undefined}
        >
            {/* Generic on purpose: the header below names the course in full,
                and both are on screen together, so putting the course label
                here too said the same thing twice in two sizes. */}
            <Stack.Screen options={{ title: 'Kurs' }} />

            {/* The header and the groups run to the edges by design, so the
                padding belongs to the two states that are neither of those. */}
            <View className={cn((isLoading || !!error) && 'px-5 pt-5')}>
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję kurs"
                    isLoading={isLoading}
                    isError={!!error}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać kursu."
                    // A notification deep-links straight here
                    // (`/moje-kursy/{uuid}` in
                    // `features/notifications/actionRoute.ts`), which makes
                    // this screen the root of its own stack, with no back arrow
                    // behind it. If the course is genuinely gone, retry can
                    // never succeed and the only way out is leaving the app
                    // (QA-MOBILE-029).
                    secondaryAction={{
                        label: 'Wróć do kursów',
                        onPress: () => router.replace('/kursy'),
                    }}
                >
                    {course ? (
                        <CourseOverview course={course} />
                    ) : (
                        <EmptyState
                            icon={BookOpen}
                            title="Nie znaleziono kursu"
                            description="Ten kurs nie jest już dostępny."
                            action={
                                <Button
                                    variant="outline"
                                    onPress={() => router.replace('/kursy')}
                                >
                                    Wróć do kursów
                                </Button>
                            }
                        />
                    )}
                </QueryState>
            </View>
        </Screen>
    );
}

/**
 * One course, as the learner reads it.
 *
 * The course is the object of the screen, so it goes on the plate with its
 * category, the school, and the hours that say how far along it is. Below that
 * the screen answers three questions and keeps them apart: what do I do next
 * (the one raised card), where do I go (the navigation group), and how do I
 * stand (the data groups).
 */
function CourseOverview({ course }: { course: MyCourseDetail }) {
    const title = course.courseLabel?.trim() || `Kategoria ${course.category}`;
    const practice = course.progress.practice;
    const payment = PAYMENT[course.payment?.status ?? 'MISSING'];
    const canBook = course.status === 'ACTIVE' && course.instructor.assigned;

    // Hoisted, and `|| null` rather than as-is, for two reasons. The truthiness
    // check then narrows `undefined` away inside the callbacks below, which a
    // guard on the property itself does not do; and an empty string stops
    // leaking out of `'' && <NavRow />` as a bare `''`, which on React Native
    // is not an invisible node but a crash.
    const instructorPhone = course.instructor.phone || null;
    const schoolPhone = course.school.phone || null;
    const schoolEmail = course.school.email || null;

    return (
        <View>
            <ScreenHeader
                plate={course.category}
                eyebrow={`${course.school.name}, ${course.school.city}`}
                title={title}
                // Three facts the payload states outright. Nothing here is
                // added up or ranked on the client: a number at the top of a
                // screen looks authoritative precisely because of where it is.
                stats={[
                    {
                        label: 'Status',
                        value: COURSE_STATUS[course.status].label,
                    },
                    {
                        // Hours as the rest of the app says them: a Polish
                        // decimal comma, and the unit named once, on the total.
                        // The sibling Jazdy screen prints the same two numbers,
                        // and the two used to disagree about how to write them.
                        label: 'Godziny jazd',
                        value: `${formatPracticeAmount(
                            practice.done,
                        )} z ${formatPracticeUnits(practice.required)}`,
                    },
                    {
                        label: 'Rozpoczęty',
                        value: formatDate(course.startedAt),
                    },
                ]}
            />

            {/* The one raised surface on the screen, because it holds the one
                decision on it (DESIGN.md, "Gramatyka mobilna": a card is for an
                object or for a decision). No `marker`: §5 point 2 reserves that
                for the card naming the object of the screen, and the plate
                above already does that job.

                The blocked case says why instead of showing nothing. Dropping
                the button silently left the learner hunting for an action the
                screen had already decided against. */}
            <View className="px-5 pt-5">
                <Card weight="hero" className="gap-3">
                    <Label>Następny krok</Label>
                    {canBook ? (
                        <Button
                            onPress={() =>
                                router.push(`/kurs/${course.uuid}/umow`)
                            }
                        >
                            Umów kolejną jazdę
                        </Button>
                    ) : (
                        <Text className="text-dense text-muted-foreground">
                            {BOOKING_BLOCKED[course.status] ?? NO_INSTRUCTOR}
                        </Text>
                    )}
                </Card>
            </View>

            <Group>
                <NavRow
                    icon={CalendarClock}
                    label="Najbliższa jazda"
                    description={
                        course.nextLessonAt
                            ? formatDateTime(course.nextLessonAt)
                            : 'Brak zaplanowanej jazdy'
                    }
                    onPress={() => router.push(`/kurs/${course.uuid}/jazdy`)}
                />
                <NavRow
                    icon={MessageCircle}
                    label="Wiadomości"
                    // The count the school already keeps (L26-MOB-C03).
                    // Without it the only way to learn about a message was to
                    // open the thread, so a question from the office waited
                    // until somebody got curious.
                    trailing={
                        course.chatUnreadCount > 0 ? (
                            <Badge variant="warning">
                                {String(course.chatUnreadCount)}
                            </Badge>
                        ) : undefined
                    }
                    onPress={() =>
                        router.push(`/kurs/${course.uuid}/wiadomosci`)
                    }
                />
                <NavRow
                    icon={FileCheck}
                    label="Formalności"
                    onPress={() =>
                        router.push(`/kurs/${course.uuid}/formalnosci`)
                    }
                />
                <NavRow
                    icon={GraduationCap}
                    label="Egzaminy"
                    onPress={() => router.push(`/kurs/${course.uuid}/egzaminy`)}
                    last
                />
            </Group>

            <Group title="Postępy">
                <ProgressRow label="Teoria" part={course.progress.theory} />
                <ProgressRow label="Praktyka" part={practice} />
                <ProgressRow
                    label="Pierwsza pomoc"
                    part={course.progress.firstAid}
                    last
                />
            </Group>

            <Group title="Instruktor">
                {/* The name belongs in the value slot, which Row emphasises. It
                    used to sit in the muted label slot with "Przypisany" as its
                    value, which reads the pair backwards, and it disappeared
                    entirely while the assignment was still pending: the one
                    moment the learner most wants to know who it will be. */}
                <Row label="Imię i nazwisko" value={course.instructor.name} />
                <Row
                    label="Status"
                    value={
                        course.instructor.assigned ? 'Przypisany' : 'Oczekuje'
                    }
                    last={!instructorPhone}
                />
                {instructorPhone && (
                    <NavRow
                        icon={Phone}
                        label="Zadzwoń do instruktora"
                        description={instructorPhone}
                        onPress={() => call(instructorPhone)}
                        last
                    />
                )}
            </Group>

            <Group title="Płatność">
                <Row
                    label="Status"
                    value={payment.label}
                    // Colour is never the only carrier: "Odrzucona" says it in
                    // words, and `danger` is what makes that word, rather than
                    // the amount beside it, the thing that turns red.
                    danger={payment.variant === 'destructive'}
                    last={!course.payment}
                />
                {course.payment && (
                    <Row
                        label="Kwota"
                        // The shared formatter, like every other amount in the
                        // app: grouped thousands and a Polish decimal comma. A
                        // course payment is whole zloty (QA-MOBILE-024) and the
                        // payload carries no currency, so PLN is named here the
                        // way `OfferCard` names it.
                        value={formatPlnAmount(course.payment.amount, 'PLN', {
                            grosze: 'always',
                        })}
                        last={course.payment.refundedAmount === 0}
                    />
                )}
                {/* Parity with the web payment card: a refund is the one thing
                    a student checks after asking for one, and the amount was
                    fetched here without ever being shown. */}
                {course.payment && course.payment.refundedAmount > 0 && (
                    <Row
                        label="Zwrócono"
                        value={formatPlnAmount(
                            course.payment.refundedAmount,
                            'PLN',
                            { grosze: 'always' },
                        )}
                        last
                    />
                )}
            </Group>

            <Group title="Kontakt ze szkołą">
                {schoolPhone || schoolEmail ? (
                    <>
                        {schoolPhone && (
                            <NavRow
                                icon={Phone}
                                label="Zadzwoń do szkoły"
                                description={schoolPhone}
                                onPress={() => call(schoolPhone)}
                            />
                        )}
                        {schoolEmail && (
                            <NavRow
                                icon={Mail}
                                label="Napisz do szkoły"
                                description={schoolEmail}
                                onPress={() =>
                                    void Linking.openURL(
                                        `mailto:${schoolEmail}`,
                                    )
                                }
                                last
                            />
                        )}
                    </>
                ) : (
                    <Row label="Dane kontaktowe" value="brak" last />
                )}
            </Group>
        </View>
    );
}

function ProgressRow({
    label,
    part,
    last = false,
}: {
    label: string;
    part: { done: number; required: number };
    last?: boolean;
}) {
    // A requirement of zero is not a requirement nobody has started. Art. 23a
    // gives a learner who already passed the state theory exam zero owed theory
    // hours, and ProgressBar draws 0% when the total is zero, so the screen was
    // telling them they had not begun something they never had to do.
    if (part.required === 0) {
        return <Row label={label} value="nie dotyczy" last={last} />;
    }

    return (
        <View
            className={cn(
                'gap-1.5 px-5 py-3',
                !last && 'border-b border-border',
            )}
        >
            <View className="flex-row items-center justify-between">
                <Text className="text-dense">{label}</Text>
                <Text
                    className="text-dense text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {`${formatPracticeAmount(part.done)} z ${formatPracticeUnits(
                        part.required,
                    )}`}
                </Text>
            </View>
            <ProgressBar done={part.done} total={part.required} size="sm" />
        </View>
    );
}

function call(phone: string) {
    void Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
}
