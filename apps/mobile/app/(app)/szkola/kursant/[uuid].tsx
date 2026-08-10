import { Stack, useLocalSearchParams } from 'expo-router';

import { useQuery } from '@tanstack/react-query';

import { QueryState, Screen } from '@/components/ui';
import { SchoolGate, useSchoolAccess } from '@/features/memberships/SchoolGate';
import { StudentDetail } from '@/features/students/StudentDetail';
import { fetchSchoolStudent } from '@/features/students/api';
import { useAuthErrorSignOut } from '@/lib/query/useAuthErrorSignOut';

// One learner, opened from the roster. The backend scopes the lookup through
// the caller's membership, so an enrollment of another school resolves to 404
// rather than to somebody else's phone number.
export default function SchoolStudentDetailScreen() {
    const { uuid } = useLocalSearchParams<{ uuid: string }>();
    const access = useSchoolAccess('students:view');
    const schoolUuid = access.schoolUuid;

    const student = useQuery({
        queryKey: ['school-student', schoolUuid, uuid],
        queryFn: () => fetchSchoolStudent(schoolUuid as string, uuid),
        enabled: !!schoolUuid && !!uuid,
    });
    useAuthErrorSignOut(student.error);

    return (
        <Screen scroll edges={['bottom']} className="gap-4 p-6">
            <Stack.Screen options={{ headerShown: true, title: 'Kursant' }} />

            <SchoolGate
                access={access}
                deniedDescription="Nie masz uprawnień do kart kursantów."
            >
                <QueryState
                    skeleton="detail"
                    loadingLabel="Wczytuję kartę kursanta"
                    isLoading={student.isLoading}
                    isError={!!student.error}
                    onRetry={student.refetch}
                    errorText="Nie udało się wczytać kursanta."
                >
                    {student.data ? (
                        <StudentDetail student={student.data} />
                    ) : null}
                </QueryState>
            </SchoolGate>
        </Screen>
    );
}
