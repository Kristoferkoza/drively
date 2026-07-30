import { Linking, View } from 'react-native';

import { Badge, Button, Card, Heading, Text } from '@/components/ui';
import { formatDate } from '@/lib/date';

import { FormalitiesCard } from './FormalitiesCard';
import { MoneyCard } from './MoneyCard';
import { STUDENT_STATUS } from './StudentCard';
import { type StudentDetail as Student } from './api';
import { formatProgressPart, getRiskTone, progressRatio } from './risks';

/**
 * The learner's card as staff reads it on a phone.
 *
 * Risks come first. Somebody opening this on the shop floor is usually asking
 * "what is wrong with this one" - the name and the numbers are context for that
 * answer, not the answer. On the desk the panel can afford a timeline; here the
 * screen has to lead with the problem.
 */
export function StudentDetail({ student }: { student: Student }) {
    // The learner statuses, not the course ones: a suspended learner is
    // "Wstrzymany" while a suspended course is "Zawieszony", and staff read
    // the first.
    const status = STUDENT_STATUS[student.status];

    return (
        <View className="gap-4">
            <Card className="gap-2">
                <Badge variant={status.variant}>{status.label}</Badge>
                <Heading className="text-xl">{student.fullName}</Heading>
                <Text className="text-sm text-muted-foreground">
                    {[
                        `kat. ${student.category}`,
                        student.courseLabel,
                        student.startedAt
                            ? `od ${formatDate(student.startedAt)}`
                            : '',
                    ]
                        .filter(Boolean)
                        .join(' · ')}
                </Text>
            </Card>

            {student.risks.length > 0 ? (
                <Card className="gap-3">
                    <Text weight="bold">Co wymaga uwagi</Text>
                    {student.risks.map((risk) => (
                        <View key={risk.id} className="gap-1">
                            <Badge variant={getRiskTone(risk.severity)}>
                                {risk.title}
                            </Badge>
                            {risk.description ? (
                                <Text className="text-sm text-muted-foreground">
                                    {risk.description}
                                </Text>
                            ) : null}
                        </View>
                    ))}
                </Card>
            ) : null}

            <ContactCard student={student} />

            {/* Paperwork before money: a missing PKK stops the course outright,
                while an unpaid instalment is something the office chases. */}
            <FormalitiesCard student={student} />

            <MoneyCard student={student} />

            <Card className="gap-3">
                <Text weight="bold">Postęp</Text>
                <ProgressRow label="Jazdy" part={student.progress.practice} />
                <ProgressRow label="Teoria" part={student.progress.theory} />
                <ProgressRow
                    label="Pierwsza pomoc"
                    part={student.progress.firstAid}
                />
            </Card>

            <Card className="gap-2">
                <Text weight="bold">Kurs</Text>
                <DetailRow
                    label="Instruktor"
                    value={
                        student.instructor?.assigned
                            ? student.instructor.name
                            : 'Nieprzypisany'
                    }
                />
                <DetailRow
                    label="Ostatnia jazda"
                    value={
                        student.lastLessonAt
                            ? formatDate(student.lastLessonAt)
                            : 'Brak'
                    }
                />
                <DetailRow
                    label="Najbliższa jazda"
                    value={
                        student.nextLessonAt
                            ? formatDate(student.nextLessonAt)
                            : 'Brak'
                    }
                />
            </Card>
        </View>
    );
}

/**
 * Contact details as buttons, for the same reason the instructor's lesson has
 * them: staff open this to reach the learner, not to read their address book.
 */
function ContactCard({ student }: { student: Student }) {
    if (!student.phoneNumber && !student.email) return null;

    return (
        <Card className="gap-2">
            <Text weight="bold">Kontakt</Text>
            {student.phoneNumber ? (
                <Button
                    variant="outline"
                    size="sm"
                    onPress={() =>
                        void Linking.openURL(
                            `tel:${student.phoneNumber.replace(/\s/g, '')}`,
                        )
                    }
                >
                    {`Zadzwoń: ${student.phoneNumber}`}
                </Button>
            ) : null}
            {student.email ? (
                <Button
                    variant="outline"
                    size="sm"
                    onPress={() =>
                        void Linking.openURL(`mailto:${student.email}`)
                    }
                >
                    {`Napisz: ${student.email}`}
                </Button>
            ) : null}
        </Card>
    );
}

function ProgressRow({
    label,
    part,
}: {
    label: string;
    part: { done: number; required: number } | null | undefined;
}) {
    const summary = formatProgressPart(part);
    // A part this course does not require is left out rather than drawn empty:
    // an empty bar says "behind", which would be a lie.
    if (!summary || !part) return null;

    return (
        <View className="gap-1.5">
            <View className="flex-row items-center justify-between">
                <Text className="text-sm">{label}</Text>
                <Text className="text-sm text-muted-foreground">{summary}</Text>
            </View>
            <View
                className="h-2 overflow-hidden rounded-sm bg-muted"
                accessibilityRole="progressbar"
                accessibilityLabel={`${label}: ${summary}`}
            >
                <View
                    className="h-full rounded-sm bg-primary"
                    style={{
                        width: `${Math.round(progressRatio(part) * 100)}%`,
                    }}
                />
            </View>
        </View>
    );
}

function DetailRow({ label, value }: { label: string; value: string }) {
    return (
        <View className="flex-row justify-between gap-3">
            <Text className="text-sm text-muted-foreground">{label}</Text>
            <Text className="flex-1 text-right text-sm">{value}</Text>
        </View>
    );
}
