import { routePath } from './path';

// The web's own route handlers a browser may call: client code cannot attach a token
// kept in an httpOnly cookie, so these forward to the backend (`src/server/api-paths`).
export const webApiRoutes = {
    /** The prefix robots.txt keeps crawlers out of. */
    root: routePath('/api'),
    funnelEvents: routePath('/api/funnel'),
    geocoding: routePath('/api/geokodowanie'),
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
    reopenComplaint: routePath(
        '/api/payments/admin/complaints/{complaintUuid}/reopen',
    ),
    redeemPromotionCode: routePath('/api/payments/promotion-codes/redeem'),
    previewPromotionCode: routePath('/api/payments/promotion-codes/preview'),
    theoryExamSession: routePath('/api/theory/exam-session'),
    guestTheoryExamSession: routePath('/api/public/theory/exam-session'),
} as const;
