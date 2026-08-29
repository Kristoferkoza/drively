import { Linking, View } from 'react-native';

import { Badge, Button, Group, Row, ScreenHeader, Text } from '@/components/ui';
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
 *
 * The learner is the object of the screen, so the plate carries their licence
 * category and the counts that decide whether the course is on track. What used
 * to be six cards of equal weight is now one plate and a stack of groups, which
 * is what finally lets the risk group read as the first thing.
 */
export function StudentDetail({ student }: { student: Student }) {
    // The learner statuses, not the course ones: a suspended learner is
    // "Wstrzymany" while a suspended course is "Zawieszony", and staff read
    // the first.
    const status = STUDENT_STATUS[student.status];
    const practice = student.progress.practice;

    return (
        <View>
            <ScreenHeader
                plate={student.category}
                eyebrow={student.courseLabel || undefined}
                title={student.fullName}
                stats={[
                    { label: 'Status', value: status.label },
                    {
                        label: 'Jazdy',
                        value: formatProgressPart(practice) ?? 'brak',
                    },
                    {
                        label: 'Od',
                        value: student.startedAt
                            ? formatDate(student.startedAt)
                            : 'brak',
                    },
                ]}
            />

            {student.risks.length > 0 && (
                <Group title="Co wymaga uwagi">
                    {student.risks.map((risk, index) => (
                        <View
                            key={risk.id}
                            className={`gap-1 px-5 py-3 ${
                                index === student.risks.length - 1
                                    ? ''
                                    : 'border-b border-border'
                            }`}
                        >
                            <Badge variant={getRiskTone(risk.severity)}>
                                {risk.title}
                            </Badge>
                            {risk.description && (
                                <Text className="text-caption text-muted-foreground">
                                    {risk.description}
                                </Text>
                            )}
                        </View>
                    ))}
                </Group>
            )}

            <ContactGroup student={student} />

            {/* Paperwork before money: a missing PKK stops the course outright,
                while an unpaid instalment is something the office chases. Both
                stay cards: each is a decision with its own actions, which is
                exactly what a card is still for. */}
            <View className="gap-4 px-5 pt-5">
                <FormalitiesCard student={student} />
                <MoneyCard student={student} />
            </View>

            <Group title="Postęp">
                <ProgressRow label="Jazdy" part={practice} />
                <ProgressRow label="Teoria" part={student.progress.theory} />
                <ProgressRow
                    label="Pierwsza pomoc"
                    part={student.progress.firstAid}
                    last
                />
            </Group>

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
        </View>
    );
}

/**
 * Contact details as buttons, for the same reason the instructor's lesson has
 * them: staff open this to reach the learner, not to read their address book.
 */
function ContactGroup({ student }: { student: Student }) {
    if (!student.phoneNumber && !student.email) return null;

    return (
        <Group title="Kontakt">
            <View className="gap-2 px-5 py-3">
                {student.phoneNumber && (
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
                )}
                {student.email && (
                    <Button
                        variant="outline"
                        size="sm"
                        onPress={() =>
                            void Linking.openURL(`mailto:${student.email}`)
                        }
                    >
                        {`Napisz: ${student.email}`}
                    </Button>
                )}
            </View>
        </Group>
    );
}

function ProgressRow({
    label,
    part,
    last = false,
}: {
    label: string;
    part: { done: number; required: number } | null | undefined;
    last?: boolean;
}) {
    const summary = formatProgressPart(part);
    // A part this course does not require is left out rather than drawn empty:
    // an empty bar says "behind", which would be a lie.
    if (!summary || !part) return null;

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
                    {summary}
                </Text>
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
