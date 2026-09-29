import { hasCapability } from '@/lib/permissions/capabilities';
import { buildSchoolPolicy } from '@/test';

import { getAccessibleSchoolWorkSections } from './sections';

// Which permission keys grant each capability, and which modules a membership
// reaches, is backend-owned and pinned there. These tests cover what mobile owns:
// turning the emitted registry into routed, drawable sections.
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
    [
        'school',
        'lessons',
        'students',
        'messages',
        'vehicles',
        'finances',
        'quality',
    ],
);

const manager = buildSchoolPolicy(['staff:view', 'finances:manage'], {}, [
    'school',
    'lessons',
    'students',
    'messages',
    'staff',
    'vehicles',
    'finances',
    'quality',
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

    it('sends a member who may only price the offer to the price list', () => {
        // The registry shows the finance row for either capability, and the
        // takings screen refuses without 'finances:view', so the row used to be
        // a dead end for the person who prices the offer.
        const section = getAccessibleSchoolWorkSections(instructor).find(
            (item) => item.key === 'finances',
        );

        expect(section?.slug).toBe('oferta');
    });

    it('keeps the takings screen for a member who may read the money', () => {
        const section = getAccessibleSchoolWorkSections(manager).find(
            (item) => item.key === 'finances',
        );

        expect(section?.slug).toBe('finanse');
    });

    it('renders the modules the backend sent, in the order it sent them', () => {
        expect(
            getAccessibleSchoolWorkSections(manager).map((s) => s.key),
        ).toEqual([
            'school',
            'lessons',
            'students',
            'messages',
            'staff',
            'vehicles',
            'finances',
            'quality',
        ]);
        expect(getAccessibleSchoolWorkSections(none)).toHaveLength(0);
    });

    it('skips a web-only module and one this build cannot route', () => {
        const policy = buildSchoolPolicy([], {}, ['lessons', 'teoria']);
        policy.modules.push({
            key: 'analytics',
            label: 'Analityka',
            description: 'Desk reporting',
            icon: 'ChartNoAxesCombined',
            platforms: ['web'],
        });

        expect(
            getAccessibleSchoolWorkSections(policy).map((s) => s.key),
        ).toEqual(['lessons']);
    });

    it('routes operations to the inbox, which stopped being desk-only', () => {
        // The registry used to call this web-only, so the phone dropped it and
        // reached the inbox from an unconditional button instead: a link every
        // member saw, whether or not the module was theirs.
        const policy = buildSchoolPolicy([], {}, ['lessons']);
        policy.modules.push({
            key: 'operations',
            label: 'Operacje',
            description: 'Sprawy wymagające reakcji',
            icon: 'ClipboardList',
            platforms: ['web', 'mobile'],
        });

        const sections = getAccessibleSchoolWorkSections(policy);

        expect(sections.map((s) => s.key)).toEqual(['lessons', 'operations']);
        expect(sections[1]?.slug).toBe('skrzynka');
    });
});
