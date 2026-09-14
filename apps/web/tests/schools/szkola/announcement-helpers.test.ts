import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sortAnnouncements } from '@/app/(dashboard)/szkoly/[slug]/szkola/ogloszenia/components/announcement-dialogs/announcement-dialog-helpers';
import {
    getAnnouncementUpdateInput,
    parseCreateAnnouncementInput,
    toPublishedAt,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/ogloszenia/lib/announcement-actions/payload';
import type { Announcement } from '@/app/(dashboard)/szkoly/[slug]/szkola/ogloszenia/lib/schemas';

const makeAnnouncement = (
    overrides: Partial<Announcement> = {},
): Announcement => ({
    uuid: '00000000-0000-0000-0000-000000000000',
    title: 'Tytuł ogłoszenia',
    content: 'Treść ogłoszenia o wystarczającej długości.',
    date: new Date('2026-01-01T00:00:00.000Z'),
    pinned: false,
    visibility: 'STAFF',
    authorName: 'Jan Kowalski',
    editedAt: null,
    ...overrides,
});

const makeFormData = (fields: Record<string, string>): FormData => {
    const formData = new FormData();
    Object.entries(fields).forEach(([key, value]) => formData.set(key, value));
    return formData;
};

describe('toPublishedAt', () => {
    it('returns undefined when the value is missing', () => {
        assert.equal(toPublishedAt(undefined), undefined);
    });

    it('returns undefined for an empty string', () => {
        assert.equal(toPublishedAt(''), undefined);
    });

    it('returns undefined for whitespace only', () => {
        assert.equal(toPublishedAt('   '), undefined);
    });

    it('converts a local date to UTC midnight in ISO format', () => {
        assert.equal(toPublishedAt('2026-07-15'), '2026-07-15T00:00:00.000Z');
    });

    it('trims whitespace before converting', () => {
        assert.equal(
            toPublishedAt('  2026-07-15  '),
            '2026-07-15T00:00:00.000Z',
        );
    });
});

describe('parseCreateAnnouncementInput', () => {
    it('returns validated data for a valid form', () => {
        const formData = makeFormData({
            schoolSlug: '11111111-1111-4111-8111-111111111111',
            title: 'Tytuł ogłoszenia',
            content: 'Treść ogłoszenia o wystarczającej długości.',
            pinned: 'on',
            deadline: '2026-08-01',
        });

        const result = parseCreateAnnouncementInput(formData);

        assert.equal(result.success, true);
        assert.deepEqual(result.success ? result.data : null, {
            schoolSlug: '11111111-1111-4111-8111-111111111111',
            title: 'Tytuł ogłoszenia',
            content: 'Treść ogłoszenia o wystarczającej długości.',
            pinned: true,
            deadline: '2026-08-01',
        });
    });

    it('interprets a missing checkbox as pinned=false (deadline empty as in the RHF form)', () => {
        const formData = makeFormData({
            schoolSlug: '11111111-1111-4111-8111-111111111111',
            title: 'Tytuł ogłoszenia',
            content: 'Treść ogłoszenia o wystarczającej długości.',
            deadline: '',
        });

        const result = parseCreateAnnouncementInput(formData);

        assert.equal(result.success, true);
        assert.equal(result.success && result.data.pinned, false);
    });

    it('returns success:false when the title is too short', () => {
        const formData = makeFormData({
            schoolSlug: '11111111-1111-4111-8111-111111111111',
            title: 'Krótki',
            content: 'Treść ogłoszenia o wystarczającej długości.',
        });

        const result = parseCreateAnnouncementInput(formData);

        assert.equal(result.success, false);
    });
});

describe('getAnnouncementUpdateInput', () => {
    it('wraps validated data together with the identifiers', () => {
        const result = getAnnouncementUpdateInput(
            'school-uuid',
            'announcement-uuid',
            {
                title: 'Zaktualizowany tytuł ogłoszenia',
                content: 'Zaktualizowana treść ogłoszenia.',
                pinned: true,
            },
        );

        assert.deepEqual(result, {
            success: true,
            data: {
                schoolSlug: 'school-uuid',
                announcementUuid: 'announcement-uuid',
                payload: {
                    title: 'Zaktualizowany tytuł ogłoszenia',
                    content: 'Zaktualizowana treść ogłoszenia.',
                    pinned: true,
                },
            },
        });
    });

    it('returns success:false when the content is too short', () => {
        const result = getAnnouncementUpdateInput(
            'school-uuid',
            'announcement-uuid',
            { content: 'Za krótko' },
        );

        assert.equal(result.success, false);
    });
});

describe('sortAnnouncements', () => {
    it('returns an empty array for an empty input list', () => {
        assert.deepEqual(sortAnnouncements([]), []);
    });

    it('places pinned announcements before unpinned ones', () => {
        const pinned = makeAnnouncement({
            uuid: 'pinned',
            pinned: true,
            date: new Date('2026-01-01T00:00:00.000Z'),
        });
        const unpinned = makeAnnouncement({
            uuid: 'unpinned',
            pinned: false,
            date: new Date('2026-06-01T00:00:00.000Z'),
        });

        const sorted = sortAnnouncements([unpinned, pinned]);

        assert.deepEqual(
            sorted.map((a) => a.uuid),
            ['pinned', 'unpinned'],
        );
    });

    it('sorts within the same group from the newest to the oldest date', () => {
        const older = makeAnnouncement({
            uuid: 'older',
            date: new Date('2026-01-01T00:00:00.000Z'),
        });
        const newer = makeAnnouncement({
            uuid: 'newer',
            date: new Date('2026-06-01T00:00:00.000Z'),
        });

        const sorted = sortAnnouncements([older, newer]);

        assert.deepEqual(
            sorted.map((a) => a.uuid),
            ['newer', 'older'],
        );
    });

    it('does not mutate the original array', () => {
        const first = makeAnnouncement({
            uuid: 'first',
            date: new Date('2026-01-01T00:00:00.000Z'),
        });
        const second = makeAnnouncement({
            uuid: 'second',
            date: new Date('2026-06-01T00:00:00.000Z'),
        });
        const original = [first, second];

        sortAnnouncements(original);

        assert.deepEqual(
            original.map((a) => a.uuid),
            ['first', 'second'],
        );
    });
});
