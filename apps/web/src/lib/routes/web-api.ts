import { routePath } from './path';

// The web's own route handlers, which a browser may call. They exist because a
// bearer token kept in an httpOnly cookie cannot be added by client code, so
// these forward to the backend; the backend's own addresses live in
// `src/server/api-paths`.
export const webApiRoutes = {
    /** The prefix robots.txt keeps crawlers out of. */
    root: routePath('/api'),
    funnelEvents: routePath('/api/funnel'),
    geocoding: routePath('/api/geokodowanie'),
    documentAttachments: routePath('/api/dokumenty'),
    checkoutSessions: routePath('/api/payments/checkout-sessions'),
    sessionComplaints: routePath(
        '/api/payments/checkout-sessions/{sessionUuid}/complaints',
    ),
    cancelComplaint: routePath(
        '/api/payments/checkout-sessions/{sessionUuid}/complaints/{complaintUuid}/cancel',
    ),
    resolveComplaint: routePath(
        '/api/payments/admin/complaints/{complaintUuid}/resolve',
    ),
    redeemPromotionCode: routePath('/api/payments/promotion-codes/redeem'),
    previewPromotionCode: routePath('/api/payments/promotion-codes/preview'),
    theoryExamSession: routePath('/api/theory/exam-session'),
    guestTheoryExamSession: routePath('/api/public/theory/exam-session'),
} as const;
