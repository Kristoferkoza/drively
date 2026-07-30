import { useState } from 'react';
import { Alert, View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button, Card, Field, Input, Text } from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';

import {
    completeSchoolLesson,
    markSchoolLessonNoShow,
    type SchoolLesson,
} from './api';

const NOTE_MAX_LENGTH = 1200;

/**
 * Closing a lesson: completed, or the learner never came.
 *
 * Both write the official record and neither can be undone from the app, so
 * each asks first and the confirmation names the effect rather than asking
 * "are you sure". No optimistic update either: the card re-renders from the
 * lesson the server sends back, so a rejected call cannot leave the screen
 * claiming a status the backend does not hold.
 */
export function LessonCloseCard({
    lesson,
    schoolUuid,
}: {
    lesson: SchoolLesson;
    schoolUuid: string;
}) {
    const queryClient = useQueryClient();
    const [note, setNote] = useState('');
    const [error, setError] = useState<string | null>(null);

    const close = useMutation({
        mutationFn: (action: 'complete' | 'no_show') =>
            action === 'complete'
                ? completeSchoolLesson(schoolUuid, lesson.uuid, note)
                : markSchoolLessonNoShow(schoolUuid, lesson.uuid, note),
        onSuccess: (updated) => {
            setError(null);
            setNote('');
            queryClient.setQueryData(
                ['school-lesson', schoolUuid, lesson.uuid],
                updated,
            );
            // The home screen counts lessons awaiting closure and the agenda
            // paints the status; both are now stale.
            void queryClient.invalidateQueries({
                queryKey: ['school-dashboard', schoolUuid],
            });
            void queryClient.invalidateQueries({
                queryKey: ['school-calendar', schoolUuid],
            });
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback: 'Nie udało się zamknąć jazdy. Spróbuj ponownie.',
                    forbidden:
                        'Nie możesz zamknąć tej jazdy. Poproś szkołę o rozliczenie jej z panelu.',
                }),
            ),
    });

    if (!lesson.canComplete && !lesson.canMarkNoShow) return null;

    const confirm = (action: 'complete' | 'no_show') => {
        const isCompletion = action === 'complete';
        Alert.alert(
            isCompletion ? 'Zakończyć jazdę?' : 'Oznaczyć nieobecność?',
            isCompletion
                ? 'Godziny praktyki zostaną zaliczone kursantowi, a jazda trafi do dokumentacji. Tego nie cofniesz z aplikacji.'
                : 'Jazda zostanie zamknięta jako nieodbyta z winy kursanta. Tego nie cofniesz z aplikacji.',
            [
                { text: 'Anuluj', style: 'cancel' },
                {
                    text: isCompletion ? 'Zakończ' : 'Oznacz nieobecność',
                    style: isCompletion ? 'default' : 'destructive',
                    onPress: () => close.mutate(action),
                },
            ],
        );
    };

    return (
        <Card className="gap-3">
            <Text weight="bold">Zamknij jazdę</Text>

            <Field label="Notatka po jeździe (opcjonalnie)">
                <Input
                    value={note}
                    onChangeText={setNote}
                    multiline
                    numberOfLines={4}
                    maxLength={NOTE_MAX_LENGTH}
                    placeholder="Np. przećwiczono parkowanie równoległe, do powtórki obserwacja lusterek."
                    className="min-h-[96px] py-3"
                    editable={!close.isPending}
                    textAlignVertical="top"
                />
            </Field>

            {error ? (
                <Text
                    className="text-sm text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            ) : null}

            <View className="gap-2">
                {lesson.canComplete ? (
                    <Button
                        loading={close.isPending}
                        onPress={() => confirm('complete')}
                    >
                        Zakończ jazdę
                    </Button>
                ) : null}
                {lesson.canMarkNoShow ? (
                    <Button
                        variant="outline"
                        disabled={close.isPending}
                        onPress={() => confirm('no_show')}
                    >
                        Kursant się nie stawił
                    </Button>
                ) : null}
            </View>
        </Card>
    );
}
