import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import type { MyCourse } from '@/app/(dashboard)/moje-kursy/lib/schemas';
import { getSchoolContact } from '@/app/(dashboard)/moje-kursy/lib/utils';

const COURSE_UUID = '7d4c1f2a-3b5e-4c6d-8e9f-0a1b2c3d4e5f';

const course = (
    chatCanSend: boolean,
    school: Partial<MyCourse['school']>,
): Pick<MyCourse, 'uuid' | 'chatCanSend' | 'school'> => ({
    uuid: COURSE_UUID,
    chatCanSend,
    school: { name: 'OSK', city: 'Warszawa', ...school } as MyCourse['school'],
});

describe('how a learner reaches their school', () => {
    it('opens the course thread when the learner can write, even with a school e-mail', () => {
        assert.deepEqual(
            getSchoolContact(course(true, { email: 'biuro@osk.pl' })),
            {
                kind: 'thread',
                href: `/moje-kursy/${COURSE_UUID}/wiadomosci`,
            },
        );
    });

    it('falls back to e-mail only when the thread is read only', () => {
        assert.deepEqual(
            getSchoolContact(course(false, { email: 'biuro@osk.pl' })),
            { kind: 'email', href: 'mailto:biuro@osk.pl' },
        );
    });

    it('falls back to the school phone, then to nothing', () => {
        assert.deepEqual(
            getSchoolContact(course(false, { phone: '22 123 45 67' })),
            { kind: 'phone', href: 'tel:221234567' },
        );
        assert.equal(getSchoolContact(course(false, {})), null);
    });
});
