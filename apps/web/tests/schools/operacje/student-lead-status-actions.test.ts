import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    resolveClosedButton,
    resolveContactedButton,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/zapytania/lead-status-actions';

/**
 * QA-WEB-048: marking an inquiry "Skontaktowano się" must be a round trip,
 * the same way closing one already is. Before this fix, the button that
 * moves a row to "Skontaktowano się" simply disappeared once the row got
 * there, leaving the front desk with no way back to "Nowe" from this button
 * and forcing a detour through "Zamknij" then "Przywróć".
 */

describe('resolveContactedButton', () => {
    it('offers to mark a new inquiry as contacted', () => {
        assert.deepEqual(resolveContactedButton('NEW'), {
            targetStatus: 'CONTACTED',
            label: 'Skontaktowano się',
        });
    });

    it('offers to undo a contacted inquiry back to new', () => {
        assert.deepEqual(resolveContactedButton('CONTACTED'), {
            targetStatus: 'NEW',
            label: 'Cofnij',
        });
    });

    it('offers to mark a closed inquiry as contacted', () => {
        assert.deepEqual(resolveContactedButton('CLOSED'), {
            targetStatus: 'CONTACTED',
            label: 'Skontaktowano się',
        });
    });
});

describe('resolveClosedButton', () => {
    it('offers to close a new inquiry', () => {
        assert.deepEqual(resolveClosedButton('NEW'), {
            targetStatus: 'CLOSED',
            label: 'Zamknij',
        });
    });

    it('offers to close a contacted inquiry', () => {
        assert.deepEqual(resolveClosedButton('CONTACTED'), {
            targetStatus: 'CLOSED',
            label: 'Zamknij',
        });
    });

    it('offers to restore a closed inquiry back to new', () => {
        assert.deepEqual(resolveClosedButton('CLOSED'), {
            targetStatus: 'NEW',
            label: 'Przywróć',
        });
    });
});
