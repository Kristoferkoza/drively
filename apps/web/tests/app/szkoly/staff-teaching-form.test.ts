import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { staffTeachingFormSchema } from '@/app/(dashboard)/szkoly/[slug]/pracownicy/lib/schemas';
import { schoolsApiPaths } from '@/server/api-paths/schools';

const parse = (instructorRecordNumber: string) =>
    staffTeachingFormSchema.safeParse({
        schoolSlug: 'osk',
        staffUuid: 'staff',
        categories: ['B', 'C'],
        instructorRecordNumber,
        expectedUpdatedAt: '2026-10-16T08:00:00.123456Z',
    });

describe('staff teaching form', () => {
    it('trims the record number and keeps the categories', () => {
        const result = parse('  00123/2026 ');

        assert.equal(result.success, true);
        assert.equal(result.data?.instructorRecordNumber, '00123/2026');
        assert.deepEqual(result.data?.categories, ['B', 'C']);
    });

    it('accepts a blank number, which clears it', () => {
        assert.equal(parse('').success, true);
    });

    it('refuses a save without the card read it was made from', () => {
        const result = staffTeachingFormSchema.safeParse({
            schoolSlug: 'osk',
            staffUuid: 'staff',
            categories: ['B'],
            instructorRecordNumber: '',
            expectedUpdatedAt: '',
        });

        assert.equal(result.success, false);
    });

    it('refuses a number longer than its column', () => {
        const result = parse('1'.repeat(65));

        assert.equal(result.success, false);
        assert.equal(
            result.error?.issues[0]?.message,
            'Numer ewidencyjny może mieć najwyżej 64 znaki.',
        );
    });
});

describe('staff card sections', () => {
    it('resolve to the backend endpoints of certificates and teaching', () => {
        const at = (section: string) =>
            schoolsApiPaths.membershipStaffSection.format({
                schoolSlug: 'osk',
                staffUuid: 'u1',
                section,
            });

        assert.equal(
            at('certificates'),
            '/api/v1/schools/memberships/osk/staff/u1/certificates/',
        );
        assert.equal(
            at('teaching'),
            '/api/v1/schools/memberships/osk/staff/u1/teaching/',
        );
    });
});
