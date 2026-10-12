import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import {
    buildJoinCodeEnabledPayload,
    buildSettingsPayload,
} from '@/app/(dashboard)/szkoly/[slug]/szkola/lib/settings/payload';

describe('school join code switch', () => {
    it('sends only the join switch when it is toggled', () => {
        assert.deepEqual(buildJoinCodeEnabledPayload(false), {
            organization: { joinCodeEnabled: false },
        });
    });

    it('leaves the join switch out of the organization save, so that save cannot undo a toggle', () => {
        const formData = new FormData();
        formData.set('schoolSlug', 'osk');
        formData.set('section', 'organization');
        formData.set('joinCodeEnabled', 'true');
        formData.set('registryNumber', 'OSK-123');
        formData.set('registryAuthority', 'Prezydent m.st. Warszawy');

        assert.deepEqual(buildSettingsPayload(formData), {
            organization: {
                registryNumber: 'OSK-123',
                registryAuthority: 'Prezydent m.st. Warszawy',
            },
        });
    });
});
