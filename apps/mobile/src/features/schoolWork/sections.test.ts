import { hasCapability } from '@/lib/permissions/capabilities';
import { buildSchoolPolicy } from '@/test';

import { getAccessibleSchoolWorkSections } from './sections';

// WHICH permission keys grant each capability is backend-owned (ABAC-04):
// apps/schools/capabilities.py, pinned by tests/schools/test_capabilities.py.
// These fixtures state the capabilities the backend resolves for the presets,
// so this file tests what mobile actually owns — capability to section.
const instructor = buildSchoolPolicy(
    [
        'lessons:view',
        'students:view',
        'documents:view',
        'exams:view',
        'vehicles:view',
        'pricing:view',
        'reviews:view',
        'settings:view',
        'availability:view',
        // canTeachLessons is one of the chat keys, so the instructor reaches it.
        'chat:view',
        'action:view_lesson_documentation',
    ],
    { canTeachLessons: true },
);

const manager = buildSchoolPolicy([
    'lessons:manage',
    'students:manage',
    'documents:manage',
    'exams:manage',
    'staff:manage',
    'vehicles:manage',
    'pricing:manage',
    'reviews:manage',
    'finances:manage',
    'settings:manage',
    'announcements:manage',
    'availability:view',
    'chat:view',
]);

const none = buildSchoolPolicy();

describe('hasCapability', () => {
    it('reads the module capabilities the backend resolved', () => {
        expect(hasCapability(instructor.capabilities, 'lessons:view')).toBe(
            true,
        );
        expect(hasCapability(instructor.capabilities, 'students:view')).toBe(
            true,
        );
        // The instructor preset resolves to no staff or finance access.
        expect(hasCapability(instructor.capabilities, 'staff:view')).toBe(
            false,
        );
        expect(hasCapability(instructor.capabilities, 'finances:view')).toBe(
            false,
        );
    });

    it('denies a capability the backend does not emit', () => {
        // Fail-closed: a renamed or dropped module hides its section instead of
        // exposing it, because a missing entry is never a grant.
        expect(hasCapability(none.capabilities, 'lessons:view')).toBe(false);
        expect(hasCapability(manager.capabilities, 'chat:manage')).toBe(false);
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

    it('shows every area to a manager and none to empty capabilities', () => {
        expect(getAccessibleSchoolWorkSections(manager)).toHaveLength(8);
        expect(getAccessibleSchoolWorkSections(none)).toHaveLength(0);
    });
});
