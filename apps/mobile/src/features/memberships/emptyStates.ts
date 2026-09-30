// What an empty school list says depends on who reads it, as in the web panel's
// `empty-states.ts`: the one who can fill it gets the first step, everybody else
// learns who fills it. None of these lists is filled from the phone.

export const NO_SCHOOL_DESCRIPTION =
    'Do szkoły dołączysz kodem od jej biura, w panelu na komputerze. Szkoła pojawi się tutaj, gdy przyjmie Twoją prośbę.';

export const deniedWithOwnerRequest = (deniedDescription: string) =>
    `${deniedDescription} Poproś właściciela szkoły o to uprawnienie.`;

export const studentsEmptyDescription = ({
    canManageStudents,
    canTeachLessons,
}: {
    canManageStudents: boolean;
    canTeachLessons: boolean;
}) => {
    if (canManageStudents)
        return 'Kursanta zapiszesz w panelu na komputerze, a wtedy pojawi się na tej liście.';
    if (canTeachLessons)
        return 'Kursanci pojawią się tutaj, gdy biuro przypisze Cię jako instruktora do ich kursu.';
    return 'Kursanci pojawią się tutaj, gdy szkoła zapisze pierwszego z nich.';
};

export const staffEmptyDescription = (canManageStaff: boolean) =>
    canManageStaff
        ? 'Pracownik dołącza kodem szkoły w panelu na komputerze, a jego prośbę przyjmujesz tam, w zakładce Pracownicy.'
        : 'Pracowników przyjmuje do szkoły osoba zarządzająca kadrą.';

export const vehiclesEmptyDescription = (canManageVehicles: boolean) =>
    canManageVehicles
        ? 'Pierwszy pojazd dodasz w panelu na komputerze. Jego status i terminy ważności poprawisz potem także z telefonu.'
        : 'Pojazdy dodaje osoba zarządzająca pojazdami szkoły.';

export const offersEmptyDescription = (canManagePricing: boolean) =>
    canManagePricing
        ? 'Pierwszą ofertę kursu dodasz w panelu na komputerze. Zapis kursanta wybiera kurs z tego cennika.'
        : 'Oferty kursów dodaje osoba zarządzająca cennikiem szkoły.';

export const REVIEWS_EMPTY_DESCRIPTION =
    'Opinie pojawią się tutaj, gdy pierwszy kursant oceni szkołę po zakończonym kursie.';
