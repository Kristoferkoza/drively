import { schoolRoutes } from '@/lib/routes';
import {
    describePermissionGrant,
    type PermissionKey,
} from '@/lib/work-permissions';

// What an empty panel list says depends on who reads it: the one who can fill
// it gets the first step, everybody else learns who fills it.

interface LessonRole {
    canManageLessons: boolean;
    canTeachLessons: boolean;
    canViewStudents: boolean;
}

export const getUpcomingLessonsEmptyState = (
    { canManageLessons, canTeachLessons, canViewStudents }: LessonRole,
    schoolSlug: string,
): { description: string; action: { href: string; label: string } | null } => {
    if (canManageLessons)
        return {
            // Mirrors the header: "Zaplanuj jazdę" shows once a learner with an
            // instructor and a vehicle exist.
            description:
                'Jazdę zaplanujesz przyciskiem „Zaplanuj jazdę” w nagłówku, gdy szkoła ma kursanta z instruktorem i pojazd.',
            // The lessons area asks only for lessons:view, the students page for students:view.
            action: canViewStudents
                ? {
                      href: schoolRoutes.students.format({ schoolSlug }),
                      label: 'Przejdź do kursantów',
                  }
                : null,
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

// Names the switch the owner grants, read from the catalogue like a denial.
const whoCan = (key: PermissionKey) =>
    `osoba z uprawnieniem ${describePermissionGrant(key)}`;

export const getCourseOffersEmptyDescription = (canManagePricing: boolean) =>
    canManagePricing
        ? 'Dodaj pierwszą ofertę: zapis kursanta wybiera kurs z cennika, a kurs niesie godziny, których wymaga kategoria.'
        : `Oferty kursów dodaje ${whoCan('canManagePricing')}.`;

export const getPricingReadOnlyNotice = (canManagePricing: boolean) =>
    canManagePricing
        ? null
        : `Masz dostęp tylko do podglądu cennika. Zmienia go ${whoCan('canManagePricing')}.`;

export const getServicesEmptyDescription = (canManagePricing: boolean) =>
    canManagePricing
        ? 'Dodaj jazdy doszkalające, podstawienie auta na egzamin, badania lub inne usługi szkoły.'
        : `Usługi dodatkowe dodaje ${whoCan('canManagePricing')}.`;

export const getVehiclesEmptyDescription = (canManageVehicles: boolean) =>
    canManageVehicles
        ? 'Dodaj pojazdy szkoły, aby można było wybierać je przy planowaniu jazd i kontrolować konflikty terminów.'
        : `Pojazdy dodaje ${whoCan('canManageVehicles')}.`;

export const getDocumentsEmptyDescription = (canManageDocuments: boolean) =>
    canManageDocuments
        ? 'Dokumenty pojawią się tutaj, gdy wystawisz pierwszy dokument kursantowi.'
        : `Dokumenty wystawia ${whoCan('canManageDocuments')}.`;

export const getInstallmentsEmptyDescription = (canManageStudents: boolean) =>
    canManageStudents
        ? 'Dodaj raty, jeśli kursant płaci w częściach.'
        : `Raty ustala ${whoCan('canManageStudents')}.`;

export const getTheorySessionsEmptyDescription = (
    canManageStudents: boolean,
) =>
    canManageStudents
        ? 'Zaplanuj pierwsze zajęcia, aby prowadzić harmonogram i listę obecności.'
        : `Zajęcia teoretyczne planuje ${whoCan('canManageStudents')}.`;

// The header offers "Zaplanuj jazdę" only once the learner has an instructor
// and the school a vehicle of the course category.
export const getCourseLessonsEmptyDescription = ({
    canManageLessons,
    canScheduleLesson,
}: {
    canManageLessons: boolean;
    canScheduleLesson: boolean;
}) => {
    if (canScheduleLesson)
        return 'Pierwszą jazdę zaplanujesz przyciskiem „Zaplanuj jazdę” powyżej.';
    if (canManageLessons)
        return 'Jazdę zaplanujesz, gdy kursant będzie mieć instruktora, a szkoła pojazd jego kategorii.';
    return `Jazdy tego kursu planuje ${whoCan('canManageLessons')}.`;
};
