import { path } from '@/server/path';

export const paymentsApiPaths = {
    products: path('/api/v1/payments/products/'),
    checkoutSessions: path('/api/v1/payments/checkout-sessions/'),
    checkoutSession: path('/api/v1/payments/checkout-sessions/{sessionUuid}/'),
    entitlements: path('/api/v1/payments/entitlements/'),
    access: path('/api/v1/payments/access/'),
} as const;
