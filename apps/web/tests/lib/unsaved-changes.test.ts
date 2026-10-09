import assert from 'node:assert/strict';
import { describe, it } from 'node:test';

import { getGuardedNavigationHref } from '@/lib/unsaved-changes';

const HERE = 'http://localhost:3001/szkoly/osk/szkola/moj-grafik?tydzien=2';
const link = (href: string, overrides = {}) => ({
    href,
    target: '',
    download: false,
    ...overrides,
});

describe('which link clicks the unsaved changes guard stops', () => {
    it('stops a link to another page of the app, a tab included', () => {
        assert.equal(
            getGuardedNavigationHref(
                link('http://localhost:3001/szkoly/osk/szkola/preferencje'),
                HERE,
            ),
            '/szkoly/osk/szkola/preferencje',
        );
        assert.equal(
            getGuardedNavigationHref(
                link('/szkoly/osk/lekcje?strona=2#dzis'),
                HERE,
            ),
            '/szkoly/osk/lekcje?strona=2#dzis',
        );
    });

    it('lets through what does not leave this page through the router', () => {
        for (const clicked of [
            link(
                'http://localhost:3001/szkoly/osk/szkola/moj-grafik?tydzien=2#pn',
            ),
            link('/szkoly/osk/lekcje', { target: '_blank' }),
            link('/umowa.pdf', { download: true }),
            link('https://example.com/pomoc'),
        ]) {
            assert.equal(getGuardedNavigationHref(clicked, HERE), null);
        }
    });
});
