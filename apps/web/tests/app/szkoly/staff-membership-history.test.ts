import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    describeTeachingChange,
    diffPermissions,
    formatPermissionKeyLabel,
} from '@/app/(dashboard)/szkoly/[slug]/pracownicy/lib/membership-history';

describe('staff membership audit history (QA-WEB-043)', () => {
    describe('diffPermissions', () => {
        it('lists a key that flips from false to true as granted', () => {
            const diff = diffPermissions(
                { canManageStudents: false },
                { canManageStudents: true },
            );

            assert.deepEqual(diff, {
                granted: ['canManageStudents'],
                revoked: [],
            });
        });

        it('lists a key that flips from true to false as revoked', () => {
            const diff = diffPermissions(
                { canManageStudents: true },
                { canManageStudents: false },
            );

            assert.deepEqual(diff, {
                granted: [],
                revoked: ['canManageStudents'],
            });
        });

        it('ignores a key that does not change', () => {
            const diff = diffPermissions(
                { canManageStudents: true, canViewStaff: false },
                { canManageStudents: true, canViewStaff: false },
            );

            assert.deepEqual(diff, { granted: [], revoked: [] });
        });

        it('treats a key missing from the before map as previously ungranted', () => {
            const diff = diffPermissions({}, { canManageStudents: true });

            assert.deepEqual(diff, {
                granted: ['canManageStudents'],
                revoked: [],
            });
        });

        it('treats a key missing from the after map as now ungranted', () => {
            const diff = diffPermissions({ canManageStudents: true }, {});

            assert.deepEqual(diff, {
                granted: [],
                revoked: ['canManageStudents'],
            });
        });

        it('treats a null side the same as an empty map', () => {
            const grantedFromNull = diffPermissions(null, {
                canManageStudents: true,
            });
            const revokedToNull = diffPermissions(
                { canManageStudents: true },
                null,
            );

            assert.deepEqual(grantedFromNull, {
                granted: ['canManageStudents'],
                revoked: [],
            });
            assert.deepEqual(revokedToNull, {
                granted: [],
                revoked: ['canManageStudents'],
            });
        });
    });

    describe('formatPermissionKeyLabel', () => {
        it('resolves a known permission key to its Polish label', () => {
            assert.equal(
                formatPermissionKeyLabel('canManageStudents'),
                'Edycja kursantów',
            );
        });

        it('falls back to the raw key for one the product no longer knows', () => {
            assert.equal(
                formatPermissionKeyLabel('canDoSomethingRemovedLongAgo'),
                'canDoSomethingRemovedLongAgo',
            );
        });
    });
});

describe('describeTeachingChange', () => {
    it('names each field that changed, before and after', () => {
        assert.deepEqual(
            describeTeachingChange(
                { categories: [], instructorRecordNumber: '' },
                {
                    categories: ['B', 'C'],
                    instructorRecordNumber: '00123/2026',
                },
            ),
            ['Kategorie: brak → B, C', 'Numer ewidencyjny: brak → 00123/2026'],
        );
    });

    it('leaves out a field that stayed the same', () => {
        assert.deepEqual(
            describeTeachingChange(
                { categories: ['B'], instructorRecordNumber: 'EWI-1' },
                { categories: ['B'], instructorRecordNumber: 'EWI-2' },
            ),
            ['Numer ewidencyjny: EWI-1 → EWI-2'],
        );
    });
});
