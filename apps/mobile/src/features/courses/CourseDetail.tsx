import { Linking, Pressable, View } from 'react-native';
import { router } from 'expo-router';

import {
    CalendarClock,
    ChevronRight,
    CreditCard,
    FileCheck,
    GraduationCap,
    MessageCircle,
    TrendingUp,
    User,
} from 'lucide-react-native';

import {
    Badge,
    Button,
    Card,
    Heading,
    ProgressBar,
    SignTile,
    Text,
} from '@/components/ui';
import { formatDate, formatDateTime } from '@/lib/date';
import { useThemeColors } from '@/theme/useThemeColors';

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

export function CourseDetail({ course }: { course: MyCourseDetail }) {
    const colors = useThemeColors();
    const title = course.courseLabel?.trim() || `Kategoria ${course.category}`;
    const status = COURSE_STATUS[course.status];
    const payment = PAYMENT[course.payment?.status ?? 'MISSING'];

    return (
        <View className="gap-4">
            <Card className="gap-2">
                <View className="flex-row items-start justify-between gap-2">
                    <Heading className="flex-1 text-xl">{title}</Heading>
                    <Badge variant={status.variant}>{status.label}</Badge>
                </View>
                <Text className="text-sm text-muted-foreground">
                    {course.school.name}, {course.school.city}
                </Text>
                <Text className="text-sm text-muted-foreground">
                    Rozpoczęty: {formatDate(course.startedAt)}
                </Text>
            </Card>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Formalności"
                onPress={() => router.push(`/kurs/${course.uuid}/formalnosci`)}
                className="active:opacity-80"
            >
                <Card className="flex-row items-center gap-3">
                    <FileCheck size={20} color={colors.primary} />
                    <Text weight="bold" className="flex-1">
                        Formalności
                    </Text>
                    <ChevronRight
                        size={20}
                        color={colors['muted-foreground']}
                    />
                </Card>
            </Pressable>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Egzaminy"
                onPress={() => router.push(`/kurs/${course.uuid}/egzaminy`)}
                className="active:opacity-80"
            >
                <Card className="flex-row items-center gap-3">
                    <GraduationCap size={20} color={colors.primary} />
                    <Text weight="bold" className="flex-1">
                        Egzaminy
                    </Text>
                    <ChevronRight
                        size={20}
                        color={colors['muted-foreground']}
                    />
                </Card>
            </Pressable>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel={
                    course.chatUnreadCount > 0
                        ? `Wiadomości, nieprzeczytane: ${course.chatUnreadCount}`
                        : 'Wiadomości'
                }
                onPress={() => router.push(`/kurs/${course.uuid}/wiadomosci`)}
                className="active:opacity-80"
            >
                <Card className="flex-row items-center gap-3">
                    <MessageCircle size={20} color={colors.primary} />
                    <Text weight="bold" className="flex-1">
                        Wiadomości
                    </Text>
                    {/*
                     * The count the school already keeps (L26-MOB-C03). Without
                     * it the only way to learn about a message was to open the
                     * thread, so a question from the office waited until
                     * somebody got curious.
                     */}
                    {course.chatUnreadCount > 0 && (
                        <Badge variant="warning">
                            {String(course.chatUnreadCount)}
                        </Badge>
                    )}
                    <ChevronRight
                        size={20}
                        color={colors['muted-foreground']}
                    />
                </Card>
            </Pressable>

            <Pressable
                accessibilityRole="button"
                accessibilityLabel="Jazdy"
                onPress={() => router.push(`/kurs/${course.uuid}/jazdy`)}
                className="active:opacity-80"
            >
                <Card className="flex-row items-center gap-3">
                    <CalendarClock size={20} color={colors.primary} />
                    <View className="flex-1">
                        <Text weight="bold" className="text-sm">
                            Najbliższa jazda
                        </Text>
                        <Text className="text-sm text-muted-foreground">
                            {course.nextLessonAt
                                ? formatDateTime(course.nextLessonAt)
                                : 'Brak zaplanowanej jazdy'}
                        </Text>
                    </View>
                    <ChevronRight
                        size={20}
                        color={colors['muted-foreground']}
                    />
                </Card>
            </Pressable>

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
                <Button
                    variant="outline"
                    onPress={() => router.push(`/kurs/${course.uuid}/umow`)}
                >
                    Umów kolejną jazdę
                </Button>
            )}

            <Card className="gap-3">
                <View className="flex-row items-center gap-2">
                    <SignTile icon={TrendingUp} variant="soft" size="sm" />
                    <Heading className="text-lg">Postępy</Heading>
                </View>
                <ProgressRow label="Teoria" part={course.progress.theory} />
                <ProgressRow label="Praktyka" part={course.progress.practice} />
                <ProgressRow
                    label="Pierwsza pomoc"
                    part={course.progress.firstAid}
                />
            </Card>

            <Card className="gap-3">
                <View className="flex-row items-center gap-2">
                    <User size={18} color={colors.primary} />
                    <Heading className="text-lg">Instruktor</Heading>
                </View>
                <View className="flex-row items-center justify-between gap-2">
                    <Text weight="bold">{course.instructor.name}</Text>
                    <Badge
                        variant={
                            course.instructor.assigned ? 'success' : 'pending'
                        }
                    >
                        {course.instructor.assigned ? 'Przypisany' : 'Oczekuje'}
                    </Badge>
                </View>
                {course.instructor.phone && (
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() => call(course.instructor.phone)}
                    >
                        Zadzwoń do instruktora
                    </Button>
                )}
            </Card>

            <Card className="gap-2">
                <View className="flex-row items-center gap-2">
                    <CreditCard size={18} color={colors.primary} />
                    <Heading className="text-lg">Płatność</Heading>
                </View>
                <View className="flex-row items-center justify-between gap-2">
                    <Badge variant={payment.variant}>{payment.label}</Badge>
                    {course.payment && (
                        <Text weight="bold">{course.payment.amount} zł</Text>
                    )}
                </View>
                {/* Parity with the web payment card: a refund is the one thing
                    a student checks after asking for one, and the amount was
                    fetched here without ever being shown. */}
                {course.payment && course.payment.refundedAmount > 0 && (
                    <View className="flex-row items-center justify-between gap-2">
                        <Text className="text-sm text-muted-foreground">
                            Zwrócono
                        </Text>
                        <Text weight="bold">
                            {course.payment.refundedAmount} zł
                        </Text>
                    </View>
                )}
            </Card>

            <Card className="gap-3">
                <Heading className="text-lg">Kontakt ze szkołą</Heading>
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
                            Linking.openURL(`mailto:${course.school.email}`)
                        }
                    >
                        {`E-mail: ${course.school.email}`}
                    </Button>
                )}
                {!course.school.phone && !course.school.email && (
                    <Text className="text-sm text-muted-foreground">
                        Brak danych kontaktowych.
                    </Text>
                )}
            </Card>
        </View>
    );
}

function ProgressRow({
    label,
    part,
}: {
    label: string;
    part: { done: number; required: number };
}) {
    return (
        <View className="gap-1.5">
            <View className="flex-row items-center justify-between">
                <Text className="text-sm">{label}</Text>
                <Text className="text-sm text-muted-foreground">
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
