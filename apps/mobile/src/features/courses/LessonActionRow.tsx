import { Alert, View } from 'react-native';
import { router } from 'expo-router';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button, Text } from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { keys } from '@/lib/query/keys';
import { courseRoutes } from '@/lib/routes';

import { type CourseLesson } from './api';
import {
    cancelLesson,
    lessonActionState,
    respondToProposal,
    type CancellationCost,
} from './lessonActions';

// Whether the school still allows a free change is its own answer, not something
// the button hides: inside the window cancelling still works, it just costs the
// practice hours.
export function LessonActionRow({
    courseUuid,
    lesson,
    onError,
}: {
    courseUuid: string;
    lesson: CourseLesson;
    onError: (message: string) => void;
}) {
    const queryClient = useQueryClient();

    const refresh = () => {
        void queryClient.invalidateQueries({ queryKey: keys.courses.all });
        void queryClient.invalidateQueries({ queryKey: keys.courses.list });
    };

    const respond = useMutation({
        mutationFn: (accepted: boolean) =>
            respondToProposal(courseUuid, lesson.uuid, accepted),
        onSuccess: refresh,
        onError: (cause) =>
            onError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zmienić tej jazdy. Spróbuj ponownie.',
                }),
            ),
    });

    const cancel = useMutation({
        mutationFn: () => cancelLesson(courseUuid, lesson.uuid, ''),
        onSuccess: refresh,
        onError: (cause) =>
            onError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zmienić tej jazdy. Spróbuj ponownie.',
                }),
            ),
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

    const state = lessonActionState(lesson);
    if (!state) return null;
    const { canMove, cost, deadline } = state;

    return (
        <View className="gap-2 pt-1">
            <View className="flex-row gap-2">
                {canMove && (
                    <Button
                        size="sm"
                        variant="outline"
                        className="flex-1"
                        disabled={busy}
                        onPress={() =>
                            router.push(
                                `${courseRoutes.book.format({ uuid: courseUuid })}?przeloz=${lesson.uuid}`,
                            )
                        }
                    >
                        Przełóż
                    </Button>
                )}
                <Button
                    size="sm"
                    variant="outline"
                    className="flex-1"
                    disabled={busy}
                    onPress={() =>
                        confirmCancel(cost, deadline, () => cancel.mutate())
                    }
                >
                    Odwołaj
                </Button>
            </View>
            <Text className="text-caption text-muted-foreground">
                {canMove
                    ? `Bez utraty godzin możesz odwołać lub przełożyć jazdę do ${deadline}.`
                    : `Termin bez utraty godzin minął ${deadline}. Teraz zostaje odwołanie albo kontakt ze szkołą.`}
            </Text>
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
    cost: CancellationCost,
    deadline: string,
    onConfirm: () => void,
) {
    Alert.alert(
        'Odwołać jazdę?',
        cost === 'hours_forfeited'
            ? `Termin bez utraty godzin minął ${deadline}, więc godziny praktyki przepadną zgodnie z polityką szkoły.`
            : 'Godziny wrócą do puli, a termin zwolni się dla innych kursantów.',
        [
            { text: 'Wróć', style: 'cancel' },
            { text: 'Odwołuję', style: 'destructive', onPress: onConfirm },
        ],
    );
}
