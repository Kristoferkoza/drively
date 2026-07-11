import { canAccessSchoolSection } from '@/lib/permissions/sections';
import { workPermissionsSchema } from '@/lib/permissions/workPermissions';

import { getAccessibleSchoolWorkSections } from './sections';

// The backend INSTRUCTOR preset (apps/schools/permissions.py).
const instructor = workPermissionsSchema.parse({
    canTeachLessons: true,
    canViewLessons: true,
    canViewLessonDocumentation: true,
    canSignLessonDocumentation: true,
    canViewTeachingNotes: true,
    canEditTeachingNotes: true,
    canViewStudents: true,
    canViewExams: true,
    canViewDocuments: true,
    canViewVehicles: true,
    canViewPricing: true,
    canViewReviews: true,
    canViewSchoolSettings: true,
});

// MANAGER preset = every permission true.
const manager = workPermissionsSchema.parse(
    Object.fromEntries(Object.keys(instructor).map((k) => [k, true])),
);

const none = workPermissionsSchema.parse({});

describe('canAccessSchoolSection', () => {
    it('gates sections by the instructor view permissions', () => {
        expect(canAccessSchoolSection(instructor, 'lessons')).toBe(true);
        expect(canAccessSchoolSection(instructor, 'students')).toBe(true);
        expect(canAccessSchoolSection(instructor, 'vehicles')).toBe(true);
        // Instructor cannot view staff or finances.
        expect(canAccessSchoolSection(instructor, 'staff')).toBe(false);
        expect(canAccessSchoolSection(instructor, 'finances')).toBe(false);
    });

    it('grants everything to a manager and nothing to empty permissions', () => {
        expect(canAccessSchoolSection(manager, 'staff')).toBe(true);
        expect(canAccessSchoolSection(manager, 'finances')).toBe(true);
        expect(canAccessSchoolSection(none, 'lessons')).toBe(false);
        expect(canAccessSchoolSection(none, 'students')).toBe(false);
    });
});

describe('getAccessibleSchoolWorkSections', () => {
    it('hides staff from an instructor but keeps their reachable areas', () => {
        const slugs = getAccessibleSchoolWorkSections(instructor).map(
            (s) => s.slug,
        );
        expect(slugs).toContain('zajecia');
        expect(slugs).toContain('kursanci');
        expect(slugs).toContain('pojazdy');
        expect(slugs).not.toContain('kadra');
    });

    it('shows every area to a manager and none to empty permissions', () => {
        expect(getAccessibleSchoolWorkSections(manager)).toHaveLength(8);
        expect(getAccessibleSchoolWorkSections(none)).toHaveLength(0);
    });
});
