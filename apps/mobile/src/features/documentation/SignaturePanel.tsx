import { Alert, View } from 'react-native';

import { Button, Card, Text } from '@/components/ui';
import { formatDateTime } from '@/lib/date';

import { type LessonDocumentation } from './api';
import { getDocumentationStep, getStepCopy } from './entrySteps';

/**
 * The signing sequence, one step at a time.
 *
 * Only one button is ever offered, and it is the next step in the order the
 * regulation sets: the instructor signs their own record, then the learner
 * signs the same card on the same phone, then it is locked. Showing all three
 * at once would invite signing on behalf of somebody who is standing right
 * there - the exact thing a two-party signature exists to prevent.
 *
 * The learner's confirmation is deliberately blunt about whose signature it is.
 * The phone belongs to the instructor, so the sentence has to make clear that
 * the person holding it right now is the learner.
 */
export function SignaturePanel({
    documentation,
    busy,
    onSignInstructor,
    onSignStudent,
    onLock,
}: {
    documentation: LessonDocumentation;
    busy: boolean;
    onSignInstructor: () => void;
    onSignStudent: () => void;
    onLock: () => void;
}) {
    const step = getDocumentationStep(documentation);
    const copy = getStepCopy(step);
    const entry = documentation.officialEntry;
    const canSign = documentation.permissions.canSignOfficialEntry;

    return (
        <Card className="gap-3">
            <Text weight="bold">{copy.title}</Text>
            <Text className="text-dense text-muted-foreground">
                {copy.description}
            </Text>

            {entry?.instructorSignedAt && (
                <Text className="text-dense">
                    {`Instruktor podpisał: ${formatDateTime(entry.instructorSignedAt)}`}
                </Text>
            )}
            {entry?.studentSignedAt && (
                <Text className="text-dense">
                    {`Kursant podpisał: ${formatDateTime(entry.studentSignedAt)}`}
                </Text>
            )}
            {entry?.lockedAt && (
                <Text className="text-dense text-muted-foreground">
                    {`Zamknięta ${formatDateTime(entry.lockedAt)}${
                        entry.lockedByName ? ` przez ${entry.lockedByName}` : ''
                    }`}
                </Text>
            )}

            {step === 'awaiting-instructor' && canSign && (
                <Button
                    loading={busy}
                    onPress={() =>
                        confirm(
                            'Podpisać kartę zajęć?',
                            'Podpisujesz jako instruktor prowadzący tę jazdę. Podpis jest wpisem do dokumentacji szkolenia.',
                            'Podpisuję',
                            onSignInstructor,
                        )
                    }
                >
                    Podpisz jako instruktor
                </Button>
            )}

            {step === 'awaiting-student' && canSign && (
                <Button
                    loading={busy}
                    onPress={() =>
                        confirm(
                            'Potwierdzenie kursanta',
                            'Ten podpis składa KURSANT, nie instruktor. Jeśli trzymasz telefon jako instruktor, oddaj go kursantowi.',
                            'Potwierdzam jako kursant',
                            onSignStudent,
                        )
                    }
                >
                    Podpis kursanta
                </Button>
            )}

            {step === 'ready-to-lock' &&
                documentation.permissions.canLockOfficialEntry && (
                    <Button
                        variant="outline"
                        loading={busy}
                        onPress={() =>
                            confirm(
                                'Zamknąć kartę zajęć?',
                                'Po zamknięciu wpisu nie da się go już edytować. Zmiana będzie wymagała korekty z uzasadnieniem, zatwierdzanej przez szkołę.',
                                'Zamykam',
                                onLock,
                            )
                        }
                    >
                        Zamknij kartę
                    </Button>
                )}

            {!canSign && step !== 'locked' && step !== 'not-completed' && (
                <View>
                    <Text className="text-dense text-muted-foreground">
                        Podpis składa instruktor prowadzący tę jazdę.
                    </Text>
                </View>
            )}
        </Card>
    );
}

function confirm(
    title: string,
    message: string,
    confirmLabel: string,
    onConfirm: () => void,
) {
    Alert.alert(title, message, [
        { text: 'Wróć', style: 'cancel' },
        { text: confirmLabel, onPress: onConfirm },
    ]);
}
