import { Modal, ScrollView, View } from 'react-native';

import { useMutation, useQuery } from '@tanstack/react-query';

import {
    Button,
    Card,
    FormError,
    Spinner,
    Text,
    mapRows,
} from '@/components/ui';
import { apiErrorMessage } from '@/lib/api/errorMessage';
import { cn } from '@/lib/cn';
import { formatDayHeader } from '@/lib/date';
import { keys } from '@/lib/query/keys';

import { kindLabel } from './ExceptionRow';
import {
    deleteAvailabilityException,
    previewExceptionRemoval,
    type AvailabilityException,
} from './api';

// Mounted per removal, so the preview is asked again each time and never read from an earlier sheet.
export function RemoveExceptionSheet({
    schoolUuid,
    exception,
    exceptions,
    canManageLessons,
    onClose,
    onRemoved,
}: {
    schoolUuid: string;
    exception: AvailabilityException;
    exceptions: readonly AvailabilityException[];
    canManageLessons: boolean;
    onClose: () => void;
    onRemoved: () => void;
}) {
    const preview = useQuery({
        queryKey: keys.availability.removal(schoolUuid, exception.uuid),
        queryFn: () =>
            previewExceptionRemoval(schoolUuid, exceptions, exception.uuid),
        gcTime: 0,
    });
    const remove = useMutation({
        mutationFn: () =>
            deleteAvailabilityException(schoolUuid, exception.uuid),
        onSuccess: onRemoved,
    });
    const blocked = preview.data?.hasLessonConflicts ?? false;
    const close = () => {
        if (!remove.isPending) onClose();
    };

    return (
        <Modal visible transparent animationType="fade" onRequestClose={close}>
            <View className="flex-1 justify-end bg-black/40">
                <Card className="gap-3 rounded-b-none pb-8">
                    <Text weight="bold" accessibilityRole="header">
                        {blocked
                            ? 'Nie można usunąć terminu'
                            : 'Potwierdzić usunięcie?'}
                    </Text>

                    <View className="gap-0.5 rounded-md border border-border p-3">
                        <Text weight="bold" className="text-dense">
                            {formatDayHeader(exception.date)}
                        </Text>
                        <Text className="text-caption text-muted-foreground">
                            {`${kindLabel(exception.isAvailable)}, ${exception.from}-${exception.to}`}
                        </Text>
                    </View>

                    {preview.isLoading ? (
                        <Spinner label="Sprawdzam lekcje zależne od tego wpisu" />
                    ) : null}
                    {preview.error ? (
                        <FormError>
                            {apiErrorMessage(preview.error, {
                                fallback:
                                    'Nie udało się sprawdzić lekcji zależnych od tego wpisu. Spróbuj ponownie.',
                            })}
                        </FormError>
                    ) : null}

                    {preview.data && blocked ? (
                        <>
                            <Text weight="bold" className="text-dense">
                                {`Te lekcje zależą od usuwanego wpisu: ${preview.data.conflictingLessonsCount}.`}
                            </Text>
                            <Text className="text-dense">
                                {canManageLessons
                                    ? 'Najpierw przełóż albo odwołaj te lekcje, potem wróć do usuwania wpisu.'
                                    : 'Przełożenie albo odwołanie jazdy wykonuje biuro szkoły.'}
                            </Text>
                            <ScrollView
                                className="rounded-md border border-border"
                                style={{ maxHeight: 240 }}
                            >
                                {mapRows(
                                    preview.data.conflictingLessons,
                                    (lesson, { last }) => (
                                        <View
                                            key={lesson.uuid}
                                            accessible
                                            className={cn(
                                                'gap-0.5 px-3 py-2',
                                                !last &&
                                                    'border-b border-border',
                                            )}
                                        >
                                            <Text
                                                weight="bold"
                                                className="text-dense"
                                            >
                                                {`${formatDayHeader(lesson.date)}, ${lesson.from}-${lesson.to}`}
                                            </Text>
                                            <Text className="text-caption text-muted-foreground">
                                                {lesson.studentName}
                                            </Text>
                                        </View>
                                    ),
                                )}
                            </ScrollView>
                        </>
                    ) : null}

                    {preview.data && !blocked ? (
                        <>
                            <Text className="text-dense">
                                Nie znaleziono lekcji zależnych od tego wpisu.
                            </Text>
                            <Text className="text-dense">
                                {exception.isAvailable
                                    ? 'Ten dodatkowy termin zniknie z grafiku.'
                                    : 'Te godziny wrócą do Twojej zwykłej dostępności i znowu będzie można się na nie umawiać.'}
                            </Text>
                            {remove.error ? (
                                <FormError>
                                    {apiErrorMessage(remove.error, {
                                        fallback:
                                            'Nie udało się usunąć wpisu z dostępności. Spróbuj ponownie.',
                                    })}
                                </FormError>
                            ) : null}
                            <Button
                                variant="destructive"
                                loading={remove.isPending}
                                onPress={() => remove.mutate()}
                            >
                                Usuń wpis
                            </Button>
                        </>
                    ) : null}

                    <Button
                        variant="outline"
                        disabled={remove.isPending}
                        onPress={close}
                    >
                        Wróć
                    </Button>
                </Card>
            </View>
        </Modal>
    );
}
