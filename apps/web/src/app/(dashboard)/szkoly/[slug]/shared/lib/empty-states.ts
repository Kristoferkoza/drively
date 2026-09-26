import { schoolRoutes } from '@/lib/routes';

// What an empty panel list says depends on who reads it: the one who can fill
// it gets the first step, everybody else learns who fills it.

interface LessonRole {
    canManageLessons: boolean;
    canTeachLessons: boolean;
}

export const getUpcomingLessonsEmptyState = (
    { canManageLessons, canTeachLessons }: LessonRole,
    schoolSlug: string,
): { description: string; action: { href: string; label: string } | null } => {
    if (canManageLessons)
        return {
            // Mirrors the header: "Zaplanuj jazdę" shows once a learner with an
            // instructor and a vehicle exist.
            description:
                'Jazdę zaplanujesz przyciskiem „Zaplanuj jazdę” w nagłówku, gdy szkoła ma kursanta z instruktorem i pojazd.',
            action: {
                href: schoolRoutes.students.format({ schoolSlug }),
                label: 'Przejdź do kursantów',
            },
        };
    if (canTeachLessons)
        return {
            description:
                'Jazdy pojawią się tutaj, gdy biuro przypisze Ci kursantów i zaplanuje z nimi pierwsze jazdy.',
            action: null,
        };
    return {
        description: 'W szkole nie ma jeszcze zaplanowanych jazd.',
        action: null,
    };
};

export const getStudentsEmptyDescription = ({
    canManageStudents,
    canTeachLessons,
}: {
    canManageStudents: boolean;
    canTeachLessons: boolean;
}) => {
    if (canManageStudents)
        return 'Gdy zapiszesz pierwszego kursanta, pojawi się na tej liście.';
    if (canTeachLessons)
        return 'Kursanci pojawią się tutaj, gdy biuro przypisze Cię jako instruktora do ich kursu.';
    return 'Kursanci pojawią się tutaj, gdy szkoła zapisze pierwszego z nich.';
};

// The public profile and search are where a lead is left, and both return
// with the marketplace; until then nobody can write here.
export const getStudentLeadsEmptyDescription = (marketplaceEnabled: boolean) =>
    marketplaceEnabled
        ? 'Tu trafiają pytania z publicznego profilu i zgłoszenia na listę oczekujących. Na razie nikt nie zapytał.'
        : 'Formularz „Zapytaj o kurs” wróci razem z publicznym profilem szkoły i wyszukiwarką. Do tego czasu nikt nie może tu napisać, więc lista zostaje pusta.';

export const getSettingsReadOnlyNotice = (canEdit: boolean) =>
    canEdit
        ? null
        : 'Masz dostęp tylko do podglądu ustawień. Edycja wymaga uprawnienia do zarządzania ustawieniami szkoły.';

// A school with no revenue yet has nothing to chart, only months of zero.
export const hasRecordedRevenue = (
    months: ReadonlyArray<{ revenue: number }>,
) => months.some((month) => month.revenue > 0);
