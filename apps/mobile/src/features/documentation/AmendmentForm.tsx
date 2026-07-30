import { useState } from 'react';
import { Pressable, ScrollView, View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import { Button, Card, Field, Input, Text } from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';

import { canRequestFor, validateAmendment } from './amendmentState';
import { requestAmendment, type LessonAmendment } from './api';

const EMPTY = { fieldName: '', newValue: '', reason: '' };

/**
 * Asking the school to change one field of a locked entry.
 *
 * Nothing here writes the record. A locked entry is append-only, so this files
 * a request that somebody at the school approves or rejects - which is why the
 * form asks for a reason rather than just a value: the reason is the half a
 * reviewer actually decides on.
 *
 * The list of correctable fields comes from the same map the write validates
 * against, so the form cannot offer a field the POST would refuse.
 */
export function AmendmentForm({
    schoolUuid,
    lessonUuid,
    fields,
    amendments,
}: {
    schoolUuid: string;
    lessonUuid: string;
    fields: Record<string, string>;
    amendments: readonly LessonAmendment[];
}) {
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState(EMPTY);
    const [error, setError] = useState<string | null>(null);

    const submit = useMutation({
        mutationFn: () =>
            requestAmendment(schoolUuid, lessonUuid, {
                fieldName: draft.fieldName,
                newValue: draft.newValue.trim(),
                reason: draft.reason.trim(),
            }),
        onSuccess: () => {
            setError(null);
            setDraft(EMPTY);
            void queryClient.invalidateQueries({
                queryKey: ['lesson-amendments', schoolUuid, lessonUuid],
            });
            void queryClient.invalidateQueries({
                queryKey: ['lesson-audit', schoolUuid, lessonUuid],
            });
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback: 'Nie udało się wysłać korekty. Spróbuj ponownie.',
                }),
            ),
    });

    const send = () => {
        const problem = validateAmendment(draft);
        if (problem) {
            setError(problem);
            return;
        }
        submit.mutate();
    };

    const entries = Object.entries(fields);
    if (entries.length === 0) return null;

    return (
        <Card className="gap-3">
            <Text weight="bold">Poproś o korektę</Text>
            <Text className="text-sm text-muted-foreground">
                Wpis jest zamknięty, więc nie zmieniasz go wprost — zgłaszasz
                poprawkę, którą zatwierdza szkoła.
            </Text>

            <ScrollView
                horizontal
                showsHorizontalScrollIndicator={false}
                contentContainerClassName="gap-2 pr-4"
            >
                {entries.map(([fieldName, label]) => {
                    const selected = draft.fieldName === fieldName;
                    const available = canRequestFor(fieldName, amendments);
                    return (
                        <Pressable
                            key={fieldName}
                            accessibilityRole="button"
                            accessibilityState={{
                                selected,
                                disabled: !available,
                            }}
                            disabled={!available || submit.isPending}
                            onPress={() =>
                                setDraft((current) => ({
                                    ...current,
                                    fieldName,
                                }))
                            }
                            className={cn(
                                'min-h-[40px] justify-center rounded-full border px-4',
                                selected
                                    ? 'border-primary bg-primary'
                                    : 'border-border bg-surface active:bg-muted',
                                !available && 'opacity-40',
                            )}
                        >
                            <Text
                                weight="bold"
                                className={cn(
                                    'text-sm',
                                    selected
                                        ? 'text-primary-foreground'
                                        : 'text-foreground',
                                )}
                            >
                                {label}
                            </Text>
                        </Pressable>
                    );
                })}
            </ScrollView>

            <Field label="Nowa wartość">
                <Input
                    value={draft.newValue}
                    onChangeText={(newValue) =>
                        setDraft((current) => ({ ...current, newValue }))
                    }
                    maxLength={2000}
                    editable={!submit.isPending}
                />
            </Field>

            <Field label="Powód korekty">
                <Input
                    value={draft.reason}
                    onChangeText={(reason) =>
                        setDraft((current) => ({ ...current, reason }))
                    }
                    multiline
                    maxLength={2000}
                    placeholder="Np. wpisano 90 minut, jazda trwała 120 — pomyłka przy zamykaniu."
                    className="min-h-[80px] py-3"
                    editable={!submit.isPending}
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

            <Button loading={submit.isPending} onPress={send}>
                Zgłoś korektę
            </Button>
        </Card>
    );
}

// Keeps the pending/settled split next to the form that produces it.
export function AmendmentList({
    amendments,
}: {
    amendments: readonly LessonAmendment[];
}) {
    if (amendments.length === 0) return null;

    return (
        <Card className="gap-3">
            <Text weight="bold">Zgłoszone korekty</Text>
            {amendments.map((amendment) => (
                <View key={amendment.uuid} className="gap-0.5">
                    <Text weight="bold" className="text-sm">
                        {`${amendment.fieldLabel} → ${amendment.newValue}`}
                    </Text>
                    <Text className="text-xs text-muted-foreground">
                        {`${amendment.statusLabel}${
                            amendment.requestedByName
                                ? ` · zgłosił(a) ${amendment.requestedByName}`
                                : ''
                        }`}
                    </Text>
                    {amendment.reason ? (
                        <Text className="text-sm">{amendment.reason}</Text>
                    ) : null}
                    {amendment.resolutionNote ? (
                        <Text className="text-sm text-muted-foreground">
                            {`Odpowiedź szkoły: ${amendment.resolutionNote}`}
                        </Text>
                    ) : null}
                </View>
            ))}
        </Card>
    );
}
