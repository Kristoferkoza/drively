import { Alert, View } from 'react-native';
import { router } from 'expo-router';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button, Text } from '@/components/ui';

import { type CourseLesson } from './api';
import {
    canRescheduleNow,
    cancelLesson,
    cancellationCost,
    lessonActionErrorMessage,
    respondToProposal,
} from './lessonActions';

/**
 * What the learner may do with this lesson, and nothing they may not.
 *
 * A proposal is answered, a confirmed lesson is moved or dropped, and a closed
 * one offers nothing at all. Whether the school still allows a free change is
 * its own answer (`cancellationPolicyHours`), not something the button hides:
 * inside the window cancelling still works, it just costs the practice hours,
 * and the learner has to read that before tapping, not after.
 */
export function LessonActionRow({
    courseUuid,
    lesson,
    policyHours,
    onError,
}: {
    courseUuid: string;
    lesson: CourseLesson;
    policyHours: number;
    onError: (message: string) => void;
}) {
    const queryClient = useQueryClient();

    const refresh = () => {
        void queryClient.invalidateQueries({ queryKey: ['my-course'] });
        void queryClient.invalidateQueries({ queryKey: ['my-courses'] });
    };

    const respond = useMutation({
        mutationFn: (accepted: boolean) =>
            respondToProposal(courseUuid, lesson.uuid, accepted),
        onSuccess: refresh,
        onError: (cause) => onError(lessonActionErrorMessage(cause)),
    });

    const cancel = useMutation({
        mutationFn: () => cancelLesson(courseUuid, lesson.uuid, ''),
        onSuccess: refresh,
        onError: (cause) => onError(lessonActionErrorMessage(cause)),
    });

    const busy = respond.isPending || cancel.isPending;

    if (lesson.proposalActionable) {
        return (
            <View className="flex-row gap-2 pt-1">
                <Button
                    size="sm"
                    className="flex-1"
                    loading={respond.isPending}
                    onPress={() => respond.mutate(true)}
                >
                    Potwierdzam
                </Button>
                <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    disabled={busy}
                    onPress={() => confirmDecline(() => respond.mutate(false))}
                >
                    Nie mogę
                </Button>
            </View>
        );
    }

    if (lesson.status !== 'scheduled') return null;

    const cost = cancellationCost(lesson, policyHours, new Date());
    const canMove = canRescheduleNow(lesson, policyHours, new Date());

    return (
        <View className="gap-2 pt-1">
            <View className="flex-row gap-2">
                {canMove ? (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        disabled={busy}
                        onPress={() =>
                            router.push(
                                `/kurs/${courseUuid}/umow?przeloz=${lesson.uuid}`,
                            )
                        }
                    >
                        Przełóż
                    </Button>
                ) : null}
                <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    disabled={busy}
                    onPress={() =>
                        confirmCancel(cost, policyHours, () => cancel.mutate())
                    }
                >
                    Odwołaj
                </Button>
            </View>
            {canMove ? null : (
                <Text className="text-xs text-muted-foreground">
                    {`Termin można zmienić najpóźniej ${policyHours} h przed jazdą. Teraz zostaje odwołanie albo kontakt ze szkołą.`}
                </Text>
            )}
        </View>
    );
}

function confirmDecline(onConfirm: () => void) {
    Alert.alert(
        'Odrzucić propozycję?',
        'Szkoła dostanie informację, że ten termin Ci nie pasuje, i zaproponuje inny.',
        [
            { text: 'Wróć', style: 'cancel' },
            { text: 'Odrzucam', style: 'destructive', onPress: onConfirm },
        ],
    );
}

function confirmCancel(
    cost: 'free' | 'hours-forfeited',
    policyHours: number,
    onConfirm: () => void,
) {
    Alert.alert(
        'Odwołać jazdę?',
        cost === 'hours-forfeited'
            ? `Do jazdy zostało mniej niż ${policyHours} h, więc godziny praktyki przepadną zgodnie z polityką szkoły.`
            : 'Godziny wrócą do puli, a termin zwolni się dla innych kursantów.',
        [
            { text: 'Wróć', style: 'cancel' },
            { text: 'Odwołuję', style: 'destructive', onPress: onConfirm },
        ],
    );
}
