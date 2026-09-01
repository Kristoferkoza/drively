import { Linking, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { Mail, Phone } from 'lucide-react-native';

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
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

type Risk = Student['risks'][number];
type Document = Student['documents'][number];
type HoursPart = { done: number; required: number } | null | undefined;
type Tone = 'success' | 'warning' | 'destructive' | 'pending' | 'secondary';

/**
 * One learner, opened from the roster.
 *
 * The backend scopes the lookup through the caller's membership, so an
 * enrollment of another school resolves to 404 rather than to somebody else's
 * phone number.
 *
 * The reading order is the one staff uses on the shop floor: what is wrong with
 * this learner, how to reach them, who teaches them, how far along they are,
 * what is still missing on paper, and what it costs. This used to be six cards
 * of equal weight, which gave a line about booked hours the same frame as the
 * risk somebody opened the card for.
 */
export default function SchoolStudentDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('students:view');
    const schoolUuid = access.schoolUuid;

    const student = useQuery({
        queryKey: ['school-student', schoolUuid, uuid],
        queryFn: () => fetchSchoolStudent(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(student.error);

    const data = student.data;

    // The skeleton, the retry button and the gate's refusal carry no horizontal
    // padding of their own, while the content they stand in for is a full-bleed
    // plate over full-bleed groups that must not gain any (the same expression
    // as szkola/jazda/[uuid].tsx).
    const chrome =
        access.status === 'error' || student.isLoading || !!student.error;

    // Pull to refresh, the gesture people try first on a card that looks stale.
    // `refetch` ignores `enabled`, so it is wired only once there is a school
    // and a learner to ask about: on the gate's refusal a pull would otherwise
    // call the endpoint with "undefined" in the path.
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
                            <ContactGroup student={data} />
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

/**
 * Who this is, and the three facts that decide whether the course is on track.
 *
 * The plate carries the licence category, the one short fact this object
 * actually has. Every stat is a number the backend sent: nothing here is added
 * up from rows that include cancellations or failures, because a header reads
 * as authoritative precisely because it sits at the top.
 */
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

/**
 * What is wrong with this learner.
 *
 * The one card and the one marker on this screen, and only when there is
 * something to mark (DESIGN.md section 5, one marker per view): a learner with
 * nothing outstanding is the ordinary case and gets a plain line instead.
 */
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

/**
 * One risk: what it is, and how loudly it reads.
 *
 * Every risk carries its severity, and that is not a chip repeated for
 * decoration. `build_school_student_risks` appends by category (instructor,
 * document, payment, lesson, exam) and not by severity, and inside the lesson
 * block the LOW "Wiele odwołanych jazd" is appended before the MEDIUM
 * "Nieobecność na jeździe", so position says nothing about weight. Without the
 * badge two adjacent risks of different severity render in identical type and
 * the order actively misleads.
 */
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

/**
 * How to reach the learner, as a band a thumb can aim at.
 *
 * The number is the label rather than the description, so it is what a screen
 * reader announces and what the eye lands on (the same grammar as
 * szkola/jazda/[uuid].tsx, where an instructor reaches the same person).
 */
function ContactGroup({ student }: { student: Student }) {
    const hasContact = !!student.phoneNumber || !!student.email;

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
                    description="Napisz do kursanta"
                    onPress={() =>
                        void Linking.openURL(`mailto:${student.email}`)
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

/**
 * The hours, in one column.
 *
 * Every figure goes through `formatUnits`, so the whole column reads in Polish.
 * A lesson unit is half an hour, so `theory_done` and `practice_done` arrive as
 * decimals, and interpolating one raw would print "12.5 z 30 h" two rows above
 * "17,5 h" from the balance: two decimal separators in the same column.
 *
 * The practice pair is deliberately not repeated here. It is the header's
 * headline number, and what stays below is what the header does not say.
 */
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

/**
 * The paperwork, ordered by what needs doing rather than by document type.
 *
 * The count is required documents only, so a complete file does not look
 * incomplete because an optional attachment is absent. A row is red exactly
 * when it belongs to that count: required, and neither accepted (`success`)
 * nor waiting for somebody's decision (`pending`). Both readings come from the
 * same set on purpose, because a required document "Do poprawy" used to be
 * counted in the header while its own row stayed black, so the screen said
 * something was outstanding without saying which.
 *
 * Who checked a document and when is not here. It is an audit question, and it
 * is answered where the acceptance happens, in the panel.
 */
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

/**
 * What the course costs, and whether it has been settled.
 *
 * A reader without the finance capability gets the status and the dates with
 * the amounts withheld (ABAC-03), and the group says they are withheld rather
 * than printing a blank, which reads as a broken screen, or a zero, which would
 * be a lie about the school's books.
 */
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
        // This roster row is always a course payment (`CoursePayment`,
        // mirrored from `CheckoutSession.amount` for a `course_enrollment`
        // session): whole zloty, not the minor units the payments module uses
        // elsewhere, so it goes through `formatPlnAmount` directly instead of
        // `formatAmount` (QA-MOBILE-024).
        rows.push({
            label: 'Kwota',
            value: formatPlnAmount(payment.amount ?? 0, 'PLN'),
        });

        if (payment.refundedAmount) {
            rows.push({
                label: 'Zwrócone',
                value: formatPlnAmount(payment.refundedAmount, 'PLN'),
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

/**
 * A row whose value is a status rather than a number.
 *
 * `Row` takes a string, and a status is not one: the label, the tone and the
 * glyph travel together and have to match the panel (L26-DS-07), so this is the
 * one shape on this screen a `Badge` sits in. It always separates, because in
 * both groups something follows it.
 */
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

/**
 * How loudly one risk reads.
 *
 * The backend scores and words the risks; the client only names the score it
 * was given, because re-scoring here would be a second opinion that drifts the
 * first time a school's rules change. Colour never carries it alone (DESIGN.md
 * section 5): the badge says the severity in words, and each tone brings its
 * own glyph.
 */
function riskSeverity(severity: string) {
    const normalized = severity.toUpperCase();
    if (normalized === 'HIGH' || normalized === 'CRITICAL') return URGENT;
    if (normalized === 'MEDIUM') return IMPORTANT;
    // A severity this client has never seen reads as the quiet one: shouting
    // about something it does not understand is worse than showing it plainly.
    return MINOR;
}

/**
 * A progress part as "12,5 z 30 h", or null when this course does not
 * require it.
 *
 * A part with `required: 0` is not zero progress, it is a part this course does
 * not have. Rendering it would tell staff the learner is behind on something
 * nobody asked them to do.
 */
function formatHoursPart(part: HoursPart): string | null {
    if (!part || part.required <= 0) return null;
    return `${formatUnits(part.done)} z ${formatUnits(part.required)} h`;
}

/** One balance figure, in the same units as everything above it. */
function formatHours(units: number): string {
    return `${formatUnits(units)} h`;
}
