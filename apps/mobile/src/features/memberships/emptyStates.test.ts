import {
    deniedWithOwnerRequest,
    offersEmptyDescription,
    staffEmptyDescription,
    studentsEmptyDescription,
    vehiclesEmptyDescription,
} from './emptyStates';

describe('school empty states', () => {
    it('gives the one who can fill a list the step, in the panel on a computer', () => {
        expect(
            studentsEmptyDescription({
                canManageStudents: true,
                canTeachLessons: true,
            }),
        ).toMatch(/zapiszesz w panelu na komputerze/);
        expect(staffEmptyDescription(true)).toMatch(/przyjmujesz/);
        expect(vehiclesEmptyDescription(true)).toMatch(/dodasz w panelu/);
        expect(offersEmptyDescription(true)).toMatch(/dodasz w panelu/);
    });

    it('tells everybody else who fills the list', () => {
        expect(staffEmptyDescription(false)).toBe(
            'Pracowników przyjmuje do szkoły osoba zarządzająca kadrą.',
        );
        expect(vehiclesEmptyDescription(false)).toBe(
            'Pojazdy dodaje osoba zarządzająca pojazdami szkoły.',
        );
        expect(offersEmptyDescription(false)).toBe(
            'Oferty kursów dodaje osoba zarządzająca cennikiem szkoły.',
        );
    });

    it('tells an instructor that the office assigns learners', () => {
        expect(
            studentsEmptyDescription({
                canManageStudents: false,
                canTeachLessons: true,
            }),
        ).toBe(
            'Kursanci pojawią się tutaj, gdy biuro przypisze Cię jako instruktora do ich kursu.',
        );
        expect(
            studentsEmptyDescription({
                canManageStudents: false,
                canTeachLessons: false,
            }),
        ).toBe(
            'Kursanci pojawią się tutaj, gdy szkoła zapisze pierwszego z nich.',
        );
    });

    it('says whom to ask when a section is refused', () => {
        expect(deniedWithOwnerRequest('Nie masz uprawnień do pojazdów.')).toBe(
            'Nie masz uprawnień do pojazdów. Poproś właściciela szkoły o to uprawnienie.',
        );
    });
});
