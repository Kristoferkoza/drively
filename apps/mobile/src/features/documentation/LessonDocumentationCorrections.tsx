import { useState } from 'react';
import { Pressable, View } from 'react-native';

import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Check } from 'lucide-react-native';

import {
    Badge,
    Button,
    Field,
    FormError,
    Group,
    Input,
    Text,
    listHairlines,
    mapRows,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { formatDateTime } from '@/lib/date';
import { keys } from '@/lib/query/keys';
import { useThemeColors } from '@/theme/useThemeColors';

import {
    canRequestFor,
    groupAmendments,
    validateAmendment,
} from './amendmentState';
import { requestAmendment, type LessonAmendment } from './api';

const EMPTY_DRAFT = { fieldName: '', newValue: '', reason: '' };

// The backend lowercases the amendment status (LessonEntryAmendmentSerializer)
// and sends its own label beside it, so the client chooses the tone and the
// glyph and never the wording.
const AMENDMENT_TONE: Record<
    string,
    'pending' | 'success' | 'destructive' | undefined
> = {
    pending: 'pending',
    approved: 'success',
    rejected: 'destructive',
};

// Pending requests sort first: they are the only ones anybody can still act on,
// by waiting rather than filing a duplicate.
export function CorrectionsGroup({
    amendments,
}: {
    amendments: readonly LessonAmendment[];
}) {
    const { pending, settled } = groupAmendments(amendments);
    const ordered = [...pending, ...settled];
    if (ordered.length === 0) return null;

    return (
        <Group title="Zgłoszone korekty">
            {mapRows(ordered, (amendment, { last }) => {
                const resolved = settledLine(amendment);

                return (
                    <View
                        key={amendment.uuid}
                        className={cn(
                            'gap-1.5 px-5 py-3',
                            listHairlines({ last }),
                        )}
                    >
                        <View className="flex-row items-center justify-between gap-3">
                            <Text weight="bold" className="shrink text-dense">
                                {amendment.fieldLabel}
                            </Text>
                            <Badge
                                variant={
                                    AMENDMENT_TONE[amendment.status] ??
                                    'default'
                                }
                            >
                                {amendment.statusLabel}
                            </Badge>
                        </View>

                        <Text className="text-dense">
                            {`Nowa wartość: ${amendment.newValue}`}
                        </Text>

                        {amendment.reason ? (
                            <Text className="text-caption text-muted-foreground">
                                {amendment.reason}
                            </Text>
                        ) : null}

                        {amendment.resolutionNote ? (
                            <Text className="text-dense">
                                {`Odpowiedź szkoły: ${amendment.resolutionNote}`}
                            </Text>
                        ) : null}

                        <Text
                            className="text-caption text-muted-foreground"
                            style={{ fontVariant: ['tabular-nums'] }}
                        >
                            {filedLine(amendment)}
                        </Text>

                        {resolved ? (
                            <Text
                                className="text-caption text-muted-foreground"
                                style={{ fontVariant: ['tabular-nums'] }}
                            >
                                {resolved}
                            </Text>
                        ) : null}
                    </View>
                );
            })}
        </Group>
    );
}

// A locked entry is append-only, so this files a request somebody at the school
// decides on, which is why the reason matters as much as the value. The fields come
// from the same map the write validates against.
export function CorrectionRequest({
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
    const colors = useThemeColors();
    const queryClient = useQueryClient();
    const [draft, setDraft] = useState(EMPTY_DRAFT);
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
            setDraft(EMPTY_DRAFT);
            void queryClient.invalidateQueries({
                queryKey: keys.documentation.amendments(schoolUuid, lessonUuid),
            });
            void queryClient.invalidateQueries({
                queryKey: keys.documentation.audit(schoolUuid, lessonUuid),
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
        <Group title="Poproś o korektę">
            <View className="border-b border-border px-5 py-3">
                <Text className="text-dense text-muted-foreground">
                    Wpis jest zamknięty, więc nie zmienisz go bezpośrednio.
                    Zgłoś poprawkę, którą zatwierdza szkoła.
                </Text>
            </View>

            <View accessibilityRole="radiogroup">
                {entries.map(([fieldName, label]) => {
                    const blocked = !canRequestFor(fieldName, amendments);
                    const disabled = blocked || submit.isPending;
                    const selected = draft.fieldName === fieldName;

                    return (
                        <Pressable
                            key={fieldName}
                            accessibilityRole="radio"
                            accessibilityState={{ selected, disabled }}
                            accessibilityLabel={label}
                            disabled={disabled}
                            onPress={() =>
                                setDraft((current) => ({
                                    ...current,
                                    fieldName,
                                }))
                            }
                            className="min-h-[44px] flex-row items-center gap-3 border-b border-border px-5 py-3 active:bg-muted"
                        >
                            <Text
                                className={cn(
                                    'flex-1 text-dense',
                                    disabled && 'text-muted-foreground',
                                )}
                            >
                                {label}
                            </Text>
                            {blocked && (
                                <Text className="text-caption text-muted-foreground">
                                    Korekta już zgłoszona
                                </Text>
                            )}
                            {selected && (
                                <Check size={18} color={colors.primary} />
                            )}
                        </Pressable>
                    );
                })}
            </View>

            <View className="gap-3 px-5 py-4">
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
                        placeholder="Np. wpisano 90 minut, jazda trwała 120, pomyłka przy zamykaniu."
                        className="min-h-[80px] py-3"
                        editable={!submit.isPending}
                        textAlignVertical="top"
                    />
                </Field>

                {error && <FormError>{error}</FormError>}

                <Button loading={submit.isPending} onPress={send}>
                    Zgłoś korektę
                </Button>
            </View>
        </Group>
    );
}

/** When a correction was filed, and by whom. */
function filedLine(amendment: LessonAmendment): string {
    const when = formatDateTime(amendment.createdAt);
    return amendment.requestedByName
        ? `Zgłoszona ${when}, ${amendment.requestedByName}`
        : `Zgłoszona ${when}`;
}

/** When the school answered, and who answered. Null while it still owes one. */
function settledLine(amendment: LessonAmendment): string | null {
    if (!amendment.resolvedAt) return null;

    const when = formatDateTime(amendment.resolvedAt);
    return amendment.resolvedByName
        ? `Rozpatrzona ${when}, ${amendment.resolvedByName}`
        : `Rozpatrzona ${when}`;
}
