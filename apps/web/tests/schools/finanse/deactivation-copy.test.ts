import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { describe, it } from 'node:test';

import {
    getCourseOfferDeactivationCopy,
    getSchoolServiceDeactivationCopy,
} from '@/app/(dashboard)/szkoly/[slug]/finanse/lib/deactivation-copy';

// Literal path relative to the runner's cwd (`apps/web`).
const buttonSource = readFileSync(
    'src/components/entity/DeactivateEntityButton.tsx',
    'utf8',
);

describe('deactivating an offer or a service', () => {
    it('asks about the named offer and says what stays', () => {
        const copy = getCourseOfferDeactivationCopy('Kurs B standard');

        assert.equal(copy.label, 'Dezaktywuj ofertę');
        assert.equal(copy.title, 'Dezaktywować ofertę „Kurs B standard”?');
        assert.match(copy.description, /nie zapiszą się/);
        assert.match(copy.description, /Istniejące zapisy i płatności zostają/);
    });

    it('asks about the named service and says what stays', () => {
        const copy = getSchoolServiceDeactivationCopy('Jazda doszkalająca');

        assert.equal(copy.label, 'Dezaktywuj usługę');
        assert.equal(copy.title, 'Dezaktywować usługę „Jazda doszkalająca”?');
        assert.match(copy.description, /Istniejące zamówienia/);
    });

    it('opens a confirmation from an outlined button', () => {
        assert.match(buttonSource, /<ConfirmDialog/);
        assert.match(buttonSource, /variant="outline"/);
        assert.doesNotMatch(buttonSource, /successMessage/);
    });
});
