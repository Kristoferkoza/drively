import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { afterEach, describe, it } from 'node:test';

import { getPaymentOperationsActionLink } from '@/app/(dashboard)/platnosci/operacje/components/payment-operations/action-link';

const originalApiUrl = process.env.NEXT_PUBLIC_API_URL;

afterEach(() => {
    if (originalApiUrl === undefined) delete process.env.NEXT_PUBLIC_API_URL;
    else process.env.NEXT_PUBLIC_API_URL = originalApiUrl;
});

describe('payment operations actions', () => {
    it('open the Django admin on the backend origin, outside the web router', () => {
        process.env.NEXT_PUBLIC_API_URL = 'https://api.example.test';

        assert.deepEqual(
            getPaymentOperationsActionLink('/admin/payments/paymentrefund/'),
            {
                href: 'https://api.example.test/admin/payments/paymentrefund/',
                external: true,
            },
        );
    });

    it('keep a web screen inside the web router', () => {
        assert.deepEqual(
            getPaymentOperationsActionLink('/platnosci/reklamacje?status=NEW'),
            { href: '/platnosci/reklamacje?status=NEW', external: false },
        );
    });
});

// Literal paths relative to the runner's cwd (`apps/web`).
const operationsPage = readFileSync(
    'src/app/(dashboard)/platnosci/operacje/page.tsx',
    'utf8',
);
const complaintsPage = readFileSync(
    'src/app/(dashboard)/platnosci/reklamacje/page.tsx',
    'utf8',
);

describe('payment back-office navigation', () => {
    it('keeps the role start page without a way back to the consumer screen', () => {
        assert.doesNotMatch(operationsPage, /backLinkHref/);
    });

    it('takes complaints back to payment operations', () => {
        assert.match(
            complaintsPage,
            /backLinkHref=\{paymentRoutes\.operationsAdmin\.format\(\)\}/,
        );
        assert.doesNotMatch(
            complaintsPage,
            /paymentRoutes\.account\.format\(\)\}\s*backLinkText/,
        );
    });
});
