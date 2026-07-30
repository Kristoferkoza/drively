import { useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, View } from 'react-native';
import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';
import { GraduationCap } from 'lucide-react-native';

import { EmptyState, QueryState, Screen } from '@/components/ui';
import { CourseExamCard } from '@/features/courses/CourseExamCard';
import { StateExamForm } from '@/features/courses/StateExamForm';
import { fetchCourseExams, type CourseExam } from '@/features/courses/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

export default function CourseExamsScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    // One form in two moods. "Przenieśli mnie na 20." is the same sentence as
    // "mam termin", so a separate edit form would be this one with new labels.
    const [editing, setEditing] = useState<CourseExam | null>(null);

    const {
        data: exams,
        isLoading,
        error,
        refetch,
    } = useQuery({
        queryKey: ['my-course', uuid, 'exams'],
        queryFn: () => fetchCourseExams(uuid),
        enabled: Boolean(uuid),
    });

    useAuthErrorSignOut(error);

    return (
        <KeyboardAvoidingView
            behavior={Platform.OS === 'ios' ? 'padding' : undefined}
            className="flex-1"
        >
            {/* The native stack header owns the top inset, so only guard the bottom. */}
            <Screen edges={['bottom']} className="p-6">
                <Stack.Screen
                    options={{ headerShown: true, title: 'Egzaminy' }}
                />

                <QueryState
                    isLoading={isLoading}
                    isError={!!error}
                    onRetry={refetch}
                    errorText="Nie udało się wczytać egzaminów."
                >
                    <FlatList
                        className="flex-1"
                        data={exams}
                        keyExtractor={(exam) => exam.uuid}
                        renderItem={({ item }) => (
                            <CourseExamCard
                                exam={item}
                                onEdit={() => setEditing(item)}
                            />
                        )}
                        ItemSeparatorComponent={() => <View className="h-4" />}
                        showsVerticalScrollIndicator={false}
                        ListHeaderComponent={
                            <View className="mb-4">
                                {/* Remounted per target so the draft seeds from the
                                    exam being moved, not from the previous one. */}
                                <StateExamForm
                                    key={editing?.uuid ?? 'new'}
                                    courseUuid={uuid}
                                    exam={editing ?? undefined}
                                    onDone={() => setEditing(null)}
                                />
                            </View>
                        }
                        ListEmptyComponent={
                            <EmptyState
                                icon={GraduationCap}
                                title="Brak egzaminów"
                                description="Nie masz jeszcze zaplanowanych ani zapisanych egzaminów."
                            />
                        }
                    />
                </QueryState>
            </Screen>
        </KeyboardAvoidingView>
    );
}
