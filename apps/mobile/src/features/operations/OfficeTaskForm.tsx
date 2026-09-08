import { useState } from 'react';

import { useMutation, useQueryClient } from '@tanstack/react-query';

import {
    Button,
    Card,
    DateTimeField,
    Field,
    Input,
    SegmentedControl,
    Text,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';

import { createOfficeTask } from './officeTasks';

const EMPTY_DRAFT = { title: '', note: '', dueOn: '', branchUuid: '' };

/**
 * Write a new office task from the phone (QA-MOBILE-017).
 *
 * The whole reason this list exists is that a task cannot be reconstructed
 * from anything else: somebody said they would do it. Reading and ticking
 * those rows without a way to add one meant the phone could only ever be the
 * second device, never the one used at the moment the task was agreed on.
 */
export function OfficeTaskForm({
    schoolUuid,
    branchChoices = [],
}: {
    schoolUuid: string;
    // QA-44: the branches this office has to choose between. Empty means the
    // backend files the task by itself, so the phone shows no field at all;
    // with several, the backend refuses a task that does not name one, and
    // without this the form could not answer it.
    branchChoices?: readonly { uuid: string; name: string }[];
}) {
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState(EMPTY_DRAFT);
    const [titleError, setTitleError] = useState<string | null>(null);
    const [error, setError] = useState<string | null>(null);

    const create = useMutation({
        mutationFn: () =>
            createOfficeTask(schoolUuid, {
                title: draft.title.trim(),
                note: draft.note.trim(),
                dueOn: draft.dueOn || null,
                branchUuid: draft.branchUuid || null,
            }),
        onSuccess: () => {
            setError(null);
            setDraft(EMPTY_DRAFT);
            // Both the open and the "with done" view read the same key prefix,
            // so whichever one is on screen refetches and the other one goes
            // stale instead of quietly keeping the pre-creation count.
            void queryClient.invalidateQueries({
                queryKey: ['office-tasks', schoolUuid],
            });
        },
        onError: (cause) =>
            setError(
                apiErrorMessage(cause, {
                    fallback: 'Nie udało się dodać zadania. Spróbuj ponownie.',
                }),
            ),
    });

    const submit = () => {
        const title = draft.title.trim();
        if (!title) {
            setTitleError('Zadanie musi mieć tytuł.');
            return;
        }
        if (branchChoices.length > 0 && !draft.branchUuid) {
            setTitleError(null);
            setError('Wybierz oddział, do którego trafi zadanie.');
            return;
        }
        setTitleError(null);
        setError(null);
        create.mutate();
    };

    return (
        <Card className="gap-3">
            <Text weight="bold">Dodaj zadanie</Text>

            <Field label="Co trzeba zrobić" error={titleError ?? undefined}>
                <Input
                    value={draft.title}
                    onChangeText={(title) => {
                        setTitleError(null);
                        setDraft((current) => ({ ...current, title }));
                    }}
                    placeholder="Np. Zamówić duplikat zaświadczenia"
                    editable={!create.isPending}
                />
            </Field>

            <Field label="Notatka (opcjonalnie)">
                <Input
                    value={draft.note}
                    onChangeText={(note) =>
                        setDraft((current) => ({ ...current, note }))
                    }
                    placeholder="Szczegóły"
                    editable={!create.isPending}
                />
            </Field>

            {branchChoices.length > 0 && (
                <Field label="Oddział">
                    <SegmentedControl
                        options={branchChoices.map((branch) => ({
                            value: branch.uuid,
                            label: branch.name,
                        }))}
                        value={draft.branchUuid}
                        onChange={(branchUuid) =>
                            setDraft((current) => ({ ...current, branchUuid }))
                        }
                    />
                </Field>
            )}

            <DateTimeField
                label="Termin (opcjonalnie)"
                mode="date"
                value={draft.dueOn}
                onChange={(dueOn) =>
                    setDraft((current) => ({ ...current, dueOn }))
                }
                disabled={create.isPending}
            />

            {draft.dueOn && (
                <Button
                    variant="ghost"
                    size="sm"
                    disabled={create.isPending}
                    onPress={() =>
                        setDraft((current) => ({ ...current, dueOn: '' }))
                    }
                >
                    Usuń termin
                </Button>
            )}

            {error && (
                <Text
                    className="text-dense text-destructive"
                    accessibilityRole="alert"
                >
                    {error}
                </Text>
            )}

            <Button loading={create.isPending} onPress={submit}>
                Zapisz zadanie
            </Button>
        </Card>
    );
}
