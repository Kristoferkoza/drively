import { Linking, View } from 'react-native';
import { router } from 'expo-router';

import {
    CalendarClock,
    FileCheck,
    GraduationCap,
    MessageCircle,
} from 'lucide-react-native';

import {
    Badge,
    Button,
    Group,
    NavRow,
    ProgressBar,
    Row,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { formatDate, formatDateTime } from '@/lib/date';

import { COURSE_STATUS } from './CourseCard';
import { type MyCourseDetail } from './api';

// Parity with web lib/status/payments.ts, course context (L26-DS-07).
const PAYMENT: Record<
    'SUCCEEDED' | 'PARTIALLY_REFUNDED' | 'REFUNDED' | 'FAILED' | 'MISSING',
    {
        label: string;
        variant: 'success' | 'warning' | 'destructive' | 'pending';
    }
> = {
    SUCCEEDED: { label: 'Opłacony', variant: 'success' },
    PARTIALLY_REFUNDED: { label: 'Częściowo zwrócony', variant: 'warning' },
    REFUNDED: { label: 'Zwrócony', variant: 'warning' },
    FAILED: { label: 'Odrzucona', variant: 'destructive' },
    MISSING: { label: 'Brak płatności', variant: 'pending' },
};

/**
 * One course, as the learner reads it.
 *
 * The course is the object of the screen, so it goes on the plate with its
 * category, the school, and the practice hours that say how far along it is.
 * Below that the screen answers two different questions and keeps them apart:
 * where do I go next (the navigation group) and how do I stand (the data
 * groups).
 *
 * The four destinations used to be four cards with a chevron, which is a row
 * wearing a card's clothes: the same height, border and weight as the sections
 * that carried real data, so nothing ranked against anything.
 */
export function CourseDetail({ course }: { course: MyCourseDetail }) {
    const title = course.courseLabel?.trim() || `Kategoria ${course.category}`;
    const status = COURSE_STATUS[course.status];
    const payment = PAYMENT[course.payment?.status ?? 'MISSING'];
    const practice = course.progress.practice;

    return (
        <View>
            <ScreenHeader
                plate={course.category}
                eyebrow={`${course.school.name}, ${course.school.city}`}
                title={title}
                stats={[
                    { label: 'Status', value: status.label },
                    {
                        label: 'Jazdy',
                        value: `${practice.done} / ${practice.required} godz.`,
                    },
                    {
                        label: 'Rozpoczęty',
                        value: formatDate(course.startedAt),
                    },
                ]}
            />

            <Group>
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
                />
                <NavRow
                    icon={MessageCircle}
                    label="Wiadomości"
                    // The count the school already keeps (L26-MOB-C03). Without
                    // it the only way to learn about a message was to open the
                    // thread, so a question from the office waited until
                    // somebody got curious.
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
                    icon={CalendarClock}
                    label="Najbliższa jazda"
                    description={
                        course.nextLessonAt
                            ? formatDateTime(course.nextLessonAt)
                            : 'Brak zaplanowanej jazdy'
                    }
                    onPress={() => router.push(`/kurs/${course.uuid}/jazdy`)}
                />
            </Group>

            {/* Booking sits next to the lessons row, not inside it: the list
                answers "when am I driving", this answers "let me book". Only an
                assigned instructor materialises slots, so without one the
                button would lead to a permanently empty screen. The backend's
                available-slots lookup only resolves an ACTIVE enrollment
                (get_user_active_course_or_404), so a suspended or finished
                course 404s there too; gating on status here mirrors the web
                parity check (CourseLessonBookingCard.tsx) instead of sending
                the learner to a "network error" that can never succeed. */}
            {course.status === 'ACTIVE' && course.instructor.assigned && (
                <View className="px-5 pt-4">
                    <Button
                        variant="outline"
                        onPress={() => router.push(`/kurs/${course.uuid}/umow`)}
                    >
                        Umów kolejną jazdę
                    </Button>
                </View>
            )}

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
                <Row
                    label={course.instructor.name}
                    value={
                        course.instructor.assigned ? 'Przypisany' : 'Oczekuje'
                    }
                    last={!course.instructor.phone}
                />
                {course.instructor.phone && (
                    <View className="px-5 py-3">
                        <Button
                            variant="outline"
                            size="sm"
                            onPress={() => call(course.instructor.phone)}
                        >
                            Zadzwoń do instruktora
                        </Button>
                    </View>
                )}
            </Group>

            <Group title="Płatność">
                <Row
                    label={payment.label}
                    value={
                        course.payment ? `${course.payment.amount} zł` : 'brak'
                    }
                    last={
                        !course.payment || course.payment.refundedAmount === 0
                    }
                />
                {/* Parity with the web payment card: a refund is the one thing
                    a student checks after asking for one, and the amount was
                    fetched here without ever being shown. */}
                {course.payment && course.payment.refundedAmount > 0 && (
                    <Row
                        label="Zwrócono"
                        value={`${course.payment.refundedAmount} zł`}
                        last
                    />
                )}
            </Group>

            <Group title="Kontakt ze szkołą">
                {course.school.phone || course.school.email ? (
                    <View className="gap-2 px-5 py-3">
                        {course.school.phone && (
                            <Button
                                variant="outline"
                                size="sm"
                                onPress={() => call(course.school.phone)}
                            >
                                {`Telefon: ${course.school.phone}`}
                            </Button>
                        )}
                        {course.school.email && (
                            <Button
                                variant="outline"
                                size="sm"
                                onPress={() =>
                                    Linking.openURL(
                                        `mailto:${course.school.email}`,
                                    )
                                }
                            >
                                {`E-mail: ${course.school.email}`}
                            </Button>
                        )}
                    </View>
                ) : (
                    <View className="px-5 py-3">
                        <Text className="text-dense text-muted-foreground">
                            Brak danych kontaktowych.
                        </Text>
                    </View>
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
    return (
        <View
            className={`gap-1.5 px-5 py-3 ${last ? '' : 'border-b border-border'}`}
        >
            <View className="flex-row items-center justify-between">
                <Text className="text-dense">{label}</Text>
                <Text
                    className="text-dense text-muted-foreground"
                    style={{ fontVariant: ['tabular-nums'] }}
                >
                    {part.done}/{part.required}
                </Text>
            </View>
            <ProgressBar done={part.done} total={part.required} />
        </View>
    );
}

function call(phone: string | null | undefined) {
    if (phone) void Linking.openURL(`tel:${phone.replace(/\s/g, '')}`);
}
