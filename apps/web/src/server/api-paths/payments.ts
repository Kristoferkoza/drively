import { path } from '@/server/path';

export const paymentsApiPaths = {
    products: path('/api/v1/payments/products/'),
    billingDocuments: path('/api/v1/payments/billing-documents/'),
    checkoutSessions: path('/api/v1/payments/checkout-sessions/'),
    checkoutSession: path('/api/v1/payments/checkout-sessions/{sessionUuid}/'),
    checkoutSessionComplaints: path(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/complaints/',
    ),
    checkoutSessionComplaintCancel: path(
        '/api/v1/payments/checkout-sessions/{sessionUuid}/complaints/{complaintUuid}/cancel/',
    ),
    paymentComplaintAdminList: path('/api/v1/payments/admin/complaints/'),
    paymentComplaintAdminResolve: path(
        '/api/v1/payments/admin/complaints/{complaintUuid}/resolve/',
    ),
    paymentOperationsSummary: path('/api/v1/payments/admin/operations/'),
    entitlements: path('/api/v1/payments/entitlements/'),
    promotionCodePreview: path('/api/v1/payments/promotion-codes/preview/'),
    promotionCodeRedeem: path('/api/v1/payments/promotion-codes/redeem/'),
    promotionRedemptions: path('/api/v1/payments/promotion-redemptions/'),
    subscriptions: path('/api/v1/payments/subscriptions/'),
    subscriptionCancel: path(
        '/api/v1/payments/subscriptions/{subscriptionUuid}/cancel/',
    ),
    access: path('/api/v1/payments/access/'),
} as const;
