import { routePath } from '@/lib/routes/path';

export const paymentsApiPaths = {
    products: routePath('/api/v1/payments/products/'),
    billingDocuments: routePath('/api/v1/payments/billing-documents/'),
    checkoutSessions: routePath('/api/v1/payments/checkout-sessions/'),
    checkoutSession: routePath(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/',
    ),
    checkoutSessionComplaints: routePath(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/complaints/',
    ),
    checkoutSessionComplaintCancel: routePath(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/complaints/{complaintUuid}/cancel/',
    ),
    paymentComplaintAdminList: routePath('/api/v1/payments/admin/complaints/'),
    paymentComplaintAdminResolve: routePath(
        '/api/v1/payments/admin/complaints/{complaintUuid}/resolve/',
    ),
    paymentOperationsSummary: routePath('/api/v1/payments/admin/operations/'),
    entitlements: routePath('/api/v1/payments/entitlements/'),
    promotionCodePreview: routePath(
        '/api/v1/payments/promotion-codes/preview/',
    ),
    promotionCodeRedeem: routePath('/api/v1/payments/promotion-codes/redeem/'),
    promotionRedemptions: routePath('/api/v1/payments/promotion-redemptions/'),
    subscriptions: routePath('/api/v1/payments/subscriptions/'),
    subscriptionCancel: routePath(
        '/api/v1/payments/subscriptions/{subscriptionUuid}/cancel/',
    ),
    access: routePath('/api/v1/payments/access/'),
} as const;
