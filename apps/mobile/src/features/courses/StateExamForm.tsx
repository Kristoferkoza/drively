import { useState } from 'react';
import { View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
    Button,
    Card,
    DateTimeField,
    Field,
    Input,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';

import { createStateExam, updateStateExam, type CourseExam } from './api';
import {
    EMPTY_STATE_EXAM_DRAFT,
    fromScheduledAt,
    toStateExamPayload,
    validateStateExamDraft,
    type DraftError,
    type StateExamDraft,
} from './stateExamDraft';

const TYPE_OPTIONS = [
    { value: 'THEORY' as const, label: 'Teoria' },
    { value: 'PRACTICAL' as const, label: 'Praktyka' },
];

/**
 * The learner books or moves their own WORD date (L26-EGZ-01).
 *
 * The register hands out the slot; the school only needs to know about it, and
 * until now the learner had to phone the office to pass it on. This is the whole
 * self-service: type, date, hour, and an optional note for which centre it is.
 *
 * Editing an existing date reuses the same form rather than adding a second one,
 * because "I got moved to the 20th" is the same sentence as "I have a date".
 */
export function StateExamForm({
    courseUuid,
    exam,
    onDone,
}: {
    courseUuid: string;
    /** The exam being moved, or nothing when a new date is being added. */
    exam?: CourseExam;
    onDone?: () => void;
}) {
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState<StateExamDraft>(() =>
        exam
            ? {
                  examType: exam.examType,
                  ...fromScheduledAt(exam.scheduledAt),
                  resultNote: exam.resultNote,
              }
            : EMPTY_STATE_EXAM_DRAFT,
    );
    const [invalid, setInvalid] = useState<DraftError | null>(null);
    const [error, setError] = useState<string | null>(null);

    const save = useMutation({
        mutationFn: () => {
            const payload = toStateExamPayload(draft);
            return exam
                ? updateStateExam(courseUuid, exam.uuid, payload)
                : createStateExam(courseUuid, payload);
        },
        onSuccess: () => {
            setError(null);
            if (!exam) setDraft(EMPTY_STATE_EXAM_DRAFT);
            void queryClient.invalidateQueries({
                queryKey: ['my-course', courseUuid, 'exams'],
            });
            onDone?.();
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback:
                        'Nie udało się zapisać egzaminu. Spróbuj ponownie.',
                }),
            ),
    });

    const submit = () => {
        const problem = validateStateExamDraft(draft);
        setInvalid(problem);
        if (problem) return;
        setError(null);
        save.mutate();
    };

    const set = (patch: Partial<StateExamDraft>) => {
        setInvalid(null);
        setDraft((current) => ({ ...current, ...patch }));
    };

    return (
        <Card className="gap-3">
            <Text weight="bold">
                {exam ? 'Zmień termin WORD' : 'Dodaj termin WORD'}
            </Text>
            <Text className="text-caption text-muted-foreground">
                Wynik egzaminu państwowego wpisuje ośrodek, nie kursant. Tutaj
                podajesz sam termin.
            </Text>

            <Field label="Typ egzaminu">
                <View className="flex-row gap-2">
                    {TYPE_OPTIONS.map((option) => (
                        <Button
                            key={option.value}
                            variant={
                                draft.examType === option.value
                                    ? 'primary'
                                    : 'outline'
                            }
                            size="sm"
                            className="flex-1"
                            disabled={save.isPending}
                            onPress={() => set({ examType: option.value })}
                        >
                            {option.label}
                        </Button>
                    ))}
                </View>
            </Field>

            <DateTimeField
                label="Data"
                mode="date"
                value={draft.date}
                onChange={(date) => set({ date })}
                disabled={save.isPending}
                error={invalid?.field === 'date' ? invalid.message : undefined}
            />
            <DateTimeField
                label="Godzina"
                mode="time"
                value={draft.time}
                onChange={(time) => set({ time })}
                disabled={save.isPending}
                error={invalid?.field === 'time' ? invalid.message : undefined}
            />

            <Field label="Notatka">
                <Input
                    value={draft.resultNote}
                    onChangeText={(resultNote) => set({ resultNote })}
                    placeholder="Np. WORD Kraków"
                    editable={!save.isPending}
                />
            </Field>

            {error && (
                <Text
                    className="text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}

            <Button loading={save.isPending} onPress={submit}>
                {exam ? 'Zapisz nowy termin' : 'Zapisz termin'}
            </Button>
        </Card>
    );
}
