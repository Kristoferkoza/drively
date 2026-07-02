import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { sortAnnouncements } from '@/app/(dashboard)/szkoly/[uuid]/szkola/ogloszenia/components/announcement-dialogs/announcementDialogHelpers';
import {
    getAnnouncementUpdateInput,
    parseCreateAnnouncementInput,
    toPublishedAt,
} from '@/app/(dashboard)/szkoly/[uuid]/szkola/ogloszenia/lib/announcement-actions/payload';
import type { Announcement } from '@/app/(dashboard)/szkoly/[uuid]/szkola/ogloszenia/lib/schemas';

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
    it('zwraca undefined gdy brak wartości', () => {
        assert.equal(toPublishedAt(undefined), undefined);
    });

    it('zwraca undefined dla pustego ciągu znaków', () => {
        assert.equal(toPublishedAt(''), undefined);
    });

    it('zwraca undefined dla samych białych znaków', () => {
        assert.equal(toPublishedAt('   '), undefined);
    });

    it('konwertuje datę lokalną na północ UTC w formacie ISO', () => {
        assert.equal(toPublishedAt('2026-07-15'), '2026-07-15T00:00:00.000Z');
    });

    it('przycina białe znaki przed konwersją', () => {
        assert.equal(
            toPublishedAt('  2026-07-15  '),
            '2026-07-15T00:00:00.000Z',
        );
    });
});

describe('parseCreateAnnouncementInput', () => {
    it('zwraca zwalidowane dane dla poprawnego formularza', () => {
        const formData = makeFormData({
            schoolUuid: '11111111-1111-4111-8111-111111111111',
            title: 'Tytuł ogłoszenia',
            content: 'Treść ogłoszenia o wystarczającej długości.',
            pinned: 'on',
            deadline: '2026-08-01',
        });

        const result = parseCreateAnnouncementInput(formData);

        assert.equal(result.success, true);
        assert.deepEqual(result.success ? result.data : null, {
            schoolUuid: '11111111-1111-4111-8111-111111111111',
            title: 'Tytuł ogłoszenia',
            content: 'Treść ogłoszenia o wystarczającej długości.',
            pinned: true,
            deadline: '2026-08-01',
        });
    });

    it('interpretuje brak checkboxa jako pinned=false (deadline puste jak w formularzu RHF)', () => {
        const formData = makeFormData({
            schoolUuid: '11111111-1111-4111-8111-111111111111',
            title: 'Tytuł ogłoszenia',
            content: 'Treść ogłoszenia o wystarczającej długości.',
            deadline: '',
        });

        const result = parseCreateAnnouncementInput(formData);

        assert.equal(result.success, true);
        assert.equal(result.success && result.data.pinned, false);
    });

    it('zwraca success:false gdy tytuł jest za krótki', () => {
        const formData = makeFormData({
            schoolUuid: '11111111-1111-4111-8111-111111111111',
            title: 'Krótki',
            content: 'Treść ogłoszenia o wystarczającej długości.',
        });

        const result = parseCreateAnnouncementInput(formData);

        assert.equal(result.success, false);
    });
});

describe('getAnnouncementUpdateInput', () => {
    it('opakowuje zwalidowane dane wraz z identyfikatorami', () => {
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
                schoolUuid: 'school-uuid',
                announcementUuid: 'announcement-uuid',
                payload: {
                    title: 'Zaktualizowany tytuł ogłoszenia',
                    content: 'Zaktualizowana treść ogłoszenia.',
                    pinned: true,
                },
            },
        });
    });

    it('zwraca success:false gdy treść jest za krótka', () => {
        const result = getAnnouncementUpdateInput(
            'school-uuid',
            'announcement-uuid',
            { content: 'Za krótko' },
        );

        assert.equal(result.success, false);
    });
});

describe('sortAnnouncements', () => {
    it('zwraca pustą tablicę dla pustej listy wejściowej', () => {
        assert.deepEqual(sortAnnouncements([]), []);
    });

    it('umieszcza przypięte ogłoszenia przed nieprzypiętymi', () => {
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

    it('sortuje w obrębie tej samej grupy od najnowszej do najstarszej daty', () => {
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

    it('nie mutuje oryginalnej tablicy', () => {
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
