import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    resolveClosedButton,
    resolveContactedButton,
} from '@/app/(dashboard)/szkoly/[slug]/operacje/zapytania/lead-status-actions';

/**
 * Marking an inquiry "Skontaktowano się" is a round trip, like closing one: the button
 * stays and leads back to "Nowe".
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
