import { Linking, View } from 'react-native';
import { Stack, router, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Mail, MessageCircle, Phone } from 'lucide-react-native';

import {
    Badge,
    Card,
    Group,
    Label,
    NavRow,
    QueryState,
    Row,
    Screen,
    ScreenHeader,
    Text,
} from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import {
    fetchSchoolStudent,
    type StudentDetail as Student,
} from '@/features/students/api';
import {
    countBlockingFormalities,
    documentStatus,
    formatUnits,
    isMoneyWithheld,
    paymentStatus,
    sortFormalities,
} from '@/features/students/formalities';
import { STUDENT_STATUS } from '@/features/students/status';
import { cn } from '@/lib/cn';
import { formatDate } from '@/lib/date';
import { formatPlnAmount } from '@/lib/money';
import { hasCapability } from '@/lib/permissions/capabilities';
import { keys } from '@/lib/query/keys';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';
import { schoolRoutes } from '@/lib/routes';

type Risk = Student['risks'][number];
type Document = Student['documents'][number];
type HoursPart = { done: number; required: number } | null | undefined;
type Tone = 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';

// The backend scopes the lookup through the caller's membership, so another
// school's enrollment resolves to 404 rather than to somebody's phone number.
// The reading order is the one staff uses.
export default function SchoolStudentDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('students:view');
    const schoolUuid = access.schoolUuid;

    const student = useQuery({
        queryKey: keys.students.detail(schoolUuid, uuid),
        queryFn: () => fetchSchoolStudent(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(student.error);

    const data = student.data;

    // The skeleton and the refusal carry no horizontal padding of their own, while
    // the content they stand in for is a full-bleed plate over full-bleed groups
    // that must not gain any.
    const chrome =
        access.status === 'error' || student.isLoading || !!student.error;

    // `refetch` ignores `enabled`, so it is wired only once there is a school and a
    // learner to ask about, or a pull would call the endpoint with a missing path
    // segment.
    const refresh = schoolUuid && uuid ? () => student.refetch() : undefined;

    return (
        <Screen
            scroll
            edges={['bottom']}
            className={chrome ? 'px-5 pb-6 pt-5' : 'pb-6'}
            onRefresh={refresh}
        >
            <Stack.Screen options={{ title: 'Kursant' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do kart kursantów."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję kartę kursanta"
                    isLoading={student.isLoading}
                    isError={!!student.error}
                    onRetry={student.refetch}
                    errorText="Nie udało się wczytać kursanta."
                >
                    {data && (
                        <View>
                            <StudentHeader student={data} />
                            <RiskCard risks={data.risks} />
                            <ContactGroup
                                student={data}
                                enrollmentUuid={uuid}
                                canChat={
                                    !!access.activeSchool &&
                                    hasCapability(
                                        access.activeSchool.capabilities,
                                        'chat:view',
                                    )
                                }
                            />
                            <CourseGroup student={data} />
                            <HoursGroup student={data} />
                            <FormalitiesGroup documents={data.documents} />
                            <PaymentGroup payment={data.payment} />
                        </View>
                    )}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}

// Every stat is a number the backend sent, never one added up here from rows
// that include cancellations or failures.
function StudentHeader({ student }: { student: Student }) {
    // The learner statuses, not the course ones: a suspended learner is
    // "Wstrzymany" while a suspended course is "Zawieszony", and staff read
    // the first.
    const status = STUDENT_STATUS[student.status];
    const practice = formatHoursPart(student.progress.practice) ?? 'brak';

    return (
        <ScreenHeader
            plate={student.category || undefined}
            eyebrow={student.courseLabel || undefined}
            title={student.fullName}
            stats={[
                { label: 'Status', value: status.label },
                { label: 'Jazdy', value: practice },
                {
                    label: 'Od',
                    value: student.startedAt
                        ? formatDate(student.startedAt)
                        : 'brak',
                },
            ]}
        />
    );
}

// The only card and the only marker on this screen, and only when there is
// something to mark. A learner with nothing outstanding gets a plain line.
function RiskCard({ risks }: { risks: Risk[] }) {
    if (risks.length === 0) {
        return (
            <Group title="Co wymaga uwagi">
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Nic nie wymaga teraz uwagi.
                    </Text>
                </View>
            </Group>
        );
    }

    return (
        <View className="mt-5">
            <Label className="px-5 pb-2">Co wymaga uwagi</Label>
            <Card weight="hero" marker className="mx-5 gap-3">
                {risks.map((risk, index) => (
                    <RiskItem key={risk.id} risk={risk} first={index === 0} />
                ))}
            </Card>
        </View>
    );
}

// The backend appends risks by category, not by severity, so position says
// nothing about weight and the badge is the only thing that ranks them.
function RiskItem({ risk, first }: { risk: Risk; first: boolean }) {
    const severity = riskSeverity(risk.severity);

    return (
        <View className={cn('gap-1', !first && 'border-t border-border pt-3')}>
            <View className="flex-row items-start justify-between gap-3">
                <Text weight="bold" className="flex-1">
                    {risk.title}
                </Text>
                <Badge variant={severity.tone}>{severity.label}</Badge>
            </View>
            {!!risk.description && (
                <Text className="text-caption text-muted-foreground">
                    {risk.description}
                </Text>
            )}
        </View>
    );
}

// The number is the label rather than the description, so it is what a screen
// reader announces first, as in `szkola/jazda/[uuid].tsx`.
function ContactGroup({
    student,
    enrollmentUuid,
    canChat,
}: {
    student: Student;
    enrollmentUuid: string;
    canChat: boolean;
}) {
    const hasContact = !!student.phoneNumber || !!student.email || canChat;

    return (
        <Group title="Kontakt">
            {!!student.phoneNumber && (
                <NavRow
                    icon={Phone}
                    label={student.phoneNumber}
                    description="Zadzwoń do kursanta"
                    className={student.email ? 'border-b border-border' : ''}
                    onPress={() =>
                        void Linking.openURL(
                            `tel:${student.phoneNumber.replace(/\s/g, '')}`,
                        )
                    }
                />
            )}

            {!!student.email && (
                <NavRow
                    icon={Mail}
                    label={student.email}
                    description="Napisz mailem"
                    onPress={() =>
                        void Linking.openURL(`mailto:${student.email}`)
                    }
                    className={canChat ? 'border-b border-border' : ''}
                    last={!canChat}
                />
            )}

            {/* The thread the learner actually reads. Mail leaves the app and
                lands outside the school's history of the conversation. */}
            {canChat && (
                <NavRow
                    icon={MessageCircle}
                    label="Wiadomości"
                    description="Napisz w aplikacji"
                    onPress={() =>
                        router.push(
                            schoolRoutes.thread.format({
                                uuid: enrollmentUuid,
                            }),
                        )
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

/** Who teaches this learner, and when they last drove. */
function CourseGroup({ student }: { student: Student }) {
    return (
        <Group title="Kurs">
            <Row
                label="Instruktor"
                value={
                    student.instructor?.assigned
                        ? student.instructor.name
                        : 'Nieprzypisany'
                }
            />
            <Row
                label="Ostatnia jazda"
                value={
                    student.lastLessonAt
                        ? formatDate(student.lastLessonAt)
                        : 'brak'
                }
            />
            <Row
                label="Najbliższa jazda"
                value={
                    student.nextLessonAt
                        ? formatDate(student.nextLessonAt)
                        : 'brak'
                }
                last
            />
        </Group>
    );
}

// A lesson unit is half an hour, so these arrive as decimals and every figure goes
// through `formatUnits`: interpolating one raw would put two decimal separators in
// the same column.
function HoursGroup({ student }: { student: Student }) {
    const balance = student.practiceBalance;
    const rows: { label: string; value: string }[] = [];

    const theory = formatHoursPart(student.progress.theory);
    if (theory) rows.push({ label: 'Teoria', value: theory });

    const firstAid = formatHoursPart(student.progress.firstAid);
    if (firstAid) rows.push({ label: 'Pierwsza pomoc', value: firstAid });

    if (balance) {
        if (balance.scheduledUnits > 0) {
            rows.push({
                label: 'Umówione',
                value: formatHours(balance.scheduledUnits),
            });
        }

        rows.push({
            label: 'Do przejechania',
            value: formatHours(balance.remainingUnits),
        });

        // The two remainders differ once something is booked, and the
        // difference is the whole point: what is left to arrange is not what
        // is left to drive.
        if (balance.remainingAfterScheduledUnits !== balance.remainingUnits) {
            rows.push({
                label: 'Do umówienia',
                value: formatHours(balance.remainingAfterScheduledUnits),
            });
        }
    }

    // A course with no theory requirement and no balance has nothing to say
    // here, and an empty bordered box says it worse than no box at all.
    if (rows.length === 0) return null;

    return (
        <Group title="Godziny">
            {rows.map((row, index) => (
                <Row
                    key={row.label}
                    label={row.label}
                    value={row.value}
                    last={index === rows.length - 1}
                />
            ))}
        </Group>
    );
}

// The count covers required documents only, so an absent optional document does
// not read as an incomplete file. A row turns red exactly when it belongs to that
// count, so the header cannot report something outstanding that no row shows.
function FormalitiesGroup({ documents }: { documents: Document[] }) {
    if (documents.length === 0) {
        return (
            <Group title="Formalności">
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Ten kurs nie ma jeszcze żadnych dokumentów.
                    </Text>
                </View>
            </Group>
        );
    }

    const sorted = sortFormalities(documents);
    const blocking = countBlockingFormalities(documents);

    return (
        <>
            <Group title="Formalności">
                <StatusRow
                    label="Status"
                    tone={blocking > 0 ? 'warning' : 'success'}
                    value={
                        blocking > 0 ? `${blocking} do załatwienia` : 'Komplet'
                    }
                />

                {sorted.map((doc, index) => {
                    const status = documentStatus(doc.status);
                    return (
                        <Row
                            key={doc.uuid}
                            label={
                                doc.required
                                    ? doc.typeLabel
                                    : `${doc.typeLabel} (opcjonalny)`
                            }
                            value={status.label}
                            hint={doc.note || undefined}
                            danger={
                                doc.required &&
                                status.tone !== 'success' &&
                                status.tone !== 'pending'
                            }
                            last={index === sorted.length - 1}
                        />
                    );
                })}
            </Group>

            <Text className="px-5 pt-2 text-caption text-muted-foreground">
                Skany i akceptację dokumentów prowadzi się w panelu na
                komputerze.
            </Text>
        </>
    );
}

// Without the finance capability the amounts are withheld, and the group says
// so: a blank reads as a broken screen and a zero would misstate the books.
function PaymentGroup({ payment }: { payment: Student['payment'] }) {
    if (!payment) {
        return (
            <Group title="Płatność">
                <View className="px-5 py-3">
                    <Text className="text-dense text-muted-foreground">
                        Ten kurs nie ma powiązanej płatności.
                    </Text>
                </View>
            </Group>
        );
    }

    const status = paymentStatus(payment.status);
    const withheld = isMoneyWithheld(payment);
    const rows: { label: string; value: string }[] = [];

    if (!withheld) {
        // This roster row is always a course payment: whole zloty, not the minor
        // units the payments module uses elsewhere, so it goes through
        // `formatPlnAmount` directly instead of `formatAmount`.
        rows.push({
            label: 'Kwota',
            value: formatPlnAmount(payment.amount ?? 0, 'PLN', {
                grosze: 'always',
            }),
        });

        if (payment.refundedAmount) {
            rows.push({
                label: 'Zwrócone',
                value: formatPlnAmount(payment.refundedAmount, 'PLN', {
                    grosze: 'always',
                }),
            });
        }
    }

    if (payment.paidAt) {
        // 'Zapłacono' rather than 'Opłacone': the status badge two rows up
        // already says OPŁACONE for a settled course, and the same word twice
        // in one group reads as a bug rather than as a date.
        rows.push({ label: 'Zapłacono', value: formatDate(payment.paidAt) });
    }

    return (
        <Group title="Płatność">
            <StatusRow label="Status" tone={status.tone} value={status.label} />

            {withheld && (
                <View
                    className={cn(
                        'px-5 py-3',
                        rows.length > 0 && 'border-b border-border',
                    )}
                >
                    <Text className="text-dense text-muted-foreground">
                        Kwoty widzi osoba z dostępem do finansów szkoły.
                    </Text>
                </View>
            )}

            {rows.map((row, index) => (
                <Row
                    key={row.label}
                    label={row.label}
                    value={row.value}
                    last={index === rows.length - 1}
                />
            ))}
        </Group>
    );
}

// `Row` takes a string, and a status is not one: its label, tone and glyph
// travel together and have to match the panel, so a `Badge` sits here instead.
function StatusRow({
    label,
    tone,
    value,
}: {
    label: string;
    tone: Tone;
    value: string;
}) {
    return (
        <View className="flex-row items-center justify-between gap-3 border-b border-border px-5 py-3">
            <Text className="shrink text-dense text-muted-foreground">
                {label}
            </Text>
            <Badge variant={tone}>{value}</Badge>
        </View>
    );
}

const URGENT = { tone: 'destructive', label: 'Pilne' } as const;
const IMPORTANT = { tone: 'warning', label: 'Ważne' } as const;
const MINOR = { tone: 'pending', label: 'Drobne' } as const;

// The backend scores the risks and the client only names the score: re-scoring
// here would be a second opinion that drifts when a school's rules change.
function riskSeverity(severity: string) {
    const normalized = severity.toUpperCase();
    if (normalized === 'HIGH' || normalized === 'CRITICAL') return URGENT;
    if (normalized === 'MEDIUM') return IMPORTANT;
    // A severity this client has never seen reads as the quiet one: shouting
    // about something it does not understand is worse than showing it plainly.
    return MINOR;
}

// `required: 0` is not zero progress, it is a part this course does not have,
// so rendering it would report the learner behind on nothing.
function formatHoursPart(part: HoursPart): string | null {
    if (!part || part.required <= 0) return null;
    return `${formatUnits(part.done)} z ${formatUnits(part.required)} h`;
}

/** One balance figure, in the same units as everything above it. */
function formatHours(units: number): string {
    return `${formatUnits(units)} h`;
}
