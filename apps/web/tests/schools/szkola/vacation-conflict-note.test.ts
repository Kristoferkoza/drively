import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    VACATION_CONFLICT_OWNER_NOTE,
    getConflictLessonHref,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/urlopy/components/vacation-leave-editor-helpers';
import { getPermissionLabel } from '@/lib/work-permissions';

describe('vacation conflict with no action for the reader', () => {
    it('names the permission that moves or cancels the lesson', () => {
        assert.ok(
            VACATION_CONFLICT_OWNER_NOTE.endsWith(
                `„${getPermissionLabel('canManageLessons')}”.`,
            ),
        );
    });
});

describe('a lesson that blocks a change of availability', () => {
    it('says the office moves or cancels it', () => {
        assert.ok(
            VACATION_CONFLICT_OWNER_NOTE.includes('wykonuje biuro szkoły'),
        );
    });

    it('links to upcoming lessons filtered by its student', () => {
        assert.equal(
            getConflictLessonHref('osk', 'Jan Kowalski'),
            '/szkoly/osk/lekcje/nadchodzace?szukaj=Jan%20Kowalski',
        );
    });
});
