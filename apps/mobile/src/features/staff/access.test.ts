import {
    EMPTY_WORK_PERMISSIONS,
    type WorkPermissions,
} from '@/lib/permissions/workPermissions';

import { describeAccess } from './access';

const withKeys = (...keys: (keyof WorkPermissions)[]): WorkPermissions => ({
    ...EMPTY_WORK_PERMISSIONS,
    ...Object.fromEntries(keys.map((key) => [key, true])),
});

const level = (permissions: WorkPermissions, label: string) =>
    describeAccess(permissions).find((area) => area.label === label)?.level;

describe('describeAccess', () => {
    it('reports every area as none for an empty map', () => {
        const areas = describeAccess(EMPTY_WORK_PERMISSIONS);
        expect(areas).toHaveLength(10);
        expect(areas.every((area) => area.level === 'none')).toBe(true);
    });

    it('reads a teach-only key as reaching the lessons area', () => {
        expect(level(withKeys('canTeachLessons'), 'Jazdy')).toBe('view');
    });

    it('reports managing without the view key as manage', () => {
        // The backend resolves manage as implying view, so a map with only the
        // manage key must not read as "Brak".
        expect(level(withKeys('canManageStudents'), 'Kursanci')).toBe('manage');
    });

    it('treats granting permissions as managing the staff area', () => {
        expect(level(withKeys('canManageStaffPermissions'), 'Kadra')).toBe(
            'manage',
        );
    });

    it('keeps finances separate from the paperwork', () => {
        const office = withKeys(
            'canViewStudents',
            'canManageStudents',
            'canViewDocuments',
            'canManageDocuments',
        );
        expect(level(office, 'Kursanci')).toBe('manage');
        expect(level(office, 'Finanse')).toBe('none');
    });

    it('keeps the area order stable', () => {
        expect(
            describeAccess(EMPTY_WORK_PERMISSIONS).map((a) => a.label),
        ).toEqual([
            'Jazdy',
            'Dokumentacja jazd',
            'Kursanci',
            'Egzaminy',
            'Dokumenty',
            'Kadra',
            'Pojazdy',
            'Oferta i ceny',
            'Finanse',
            'Ustawienia szkoły',
        ]);
    });
});
