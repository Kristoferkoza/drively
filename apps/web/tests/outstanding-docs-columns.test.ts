import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { dueLevelLabel } from '@/app/(dashboard)/szkoly/[slug]/lekcje/do-uzupelnienia/lib/due-level-label';

describe('dueLevelLabel', () => {
    it('maps due levels to Polish labels', () => {
        assert.equal(dueLevelLabel(null), 'Do podpisania');
        assert.equal(dueLevelLabel('instructor_overdue'), 'Po terminie');
        assert.equal(dueLevelLabel('manager_escalation'), 'Eskalowane');
    });
});
