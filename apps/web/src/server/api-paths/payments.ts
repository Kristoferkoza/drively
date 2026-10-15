import { apiPath } from '@/lib/routes/path';

export const paymentsApiPaths = {
    products: apiPath('/api/v1/payments/products/'),
    checkoutSessions: apiPath('/api/v1/payments/checkout-sessions/'),
    checkoutSession: apiPath(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/',
    ),
    checkoutSessionComplaints: apiPath(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/complaints/',
    ),
    checkoutSessionComplaintCancel: apiPath(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/complaints/{complaintUuid}/cancel/',
    ),
    paymentComplaintAdminList: apiPath('/api/v1/payments/admin/complaints/'),
    paymentComplaintAdminResolve: apiPath(
        '/api/v1/payments/admin/complaints/{complaintUuid}/resolve/',
    ),
    paymentComplaintAdminReopen: apiPath(
        '/api/v1/payments/admin/complaints/{complaintUuid}/reopen/',
    ),
    paymentOperationsSummary: apiPath('/api/v1/payments/admin/operations/'),
    entitlements: apiPath('/api/v1/payments/entitlements/'),
    promotionCodePreview: apiPath('/api/v1/payments/promotion-codes/preview/'),
    promotionCodeRedeem: apiPath('/api/v1/payments/promotion-codes/redeem/'),
    promotionRedemptions: apiPath('/api/v1/payments/promotion-redemptions/'),
    subscriptions: apiPath('/api/v1/payments/subscriptions/'),
    subscriptionCancel: apiPath(
        '/api/v1/payments/subscriptions/{subscriptionUuid}/cancel/',
    ),
    access: apiPath('/api/v1/payments/access/'),
} as const;
