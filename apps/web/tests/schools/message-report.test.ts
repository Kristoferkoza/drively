import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { canStaffReportMessage } from '@/app/(dashboard)/szkoly/[slug]/wiadomosci/lib/message-report';

describe('staff chat report action', () => {
    it('is offered on a message the learner wrote', () => {
        assert.equal(canStaffReportMessage({ senderRole: 'student' }), true);
    });

    it('is withheld on a message from the school staff', () => {
        assert.equal(canStaffReportMessage({ senderRole: 'staff' }), false);
    });
});
