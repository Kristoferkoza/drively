import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { VACATION_CONFLICT_OWNER_NOTE } from '@/app/(dashboard)/szkoly/[slug]/szkola/urlopy/components/vacation-leave-editor-helpers';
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
