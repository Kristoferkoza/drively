import {
    courseRoutes,
    driverZoneRoutes,
    paymentRoutes,
    profileRoutes,
    tabRoutes,
} from '@/lib/routes';

// A notification carries `actionUrl` as a WEB path, the backend's one canonical
// link. A null keeps the card non-navigating rather than pushing a route that does
// not resolve. Only student-facing destinations are mapped.
export function resolveNotificationRoute(
    actionUrl: string | undefined | null,
): string | null {
    if (!actionUrl) return null;

    const [rawPath = ''] = actionUrl.split(/[?#]/, 1);
    const path = rawPath.replace(/\/+$/, '');

    // /moje-kursy/{uuid}[/jazdy|/wiadomosci|/egzaminy] -> /kurs/{uuid}[/...]
    const course = path.match(
        /^\/moje-kursy\/([^/]+)(?:\/(jazdy|wiadomosci|egzaminy))?$/,
    );
    const uuid = course?.[1];
    if (uuid) {
        if (course?.[2] === 'jazdy')
            return courseRoutes.lessons.format({ uuid });
        if (course?.[2] === 'wiadomosci') {
            return courseRoutes.messages.format({ uuid });
        }
        if (course?.[2] === 'egzaminy') {
            return courseRoutes.exams.format({ uuid });
        }
        return courseRoutes.detail.format({ uuid });
    }

    // /platnosci/{uuid} -> /platnosc/{uuid}; the support queue beside it is not a payment.
    const payment = path.match(/^\/platnosci\/(?!reklamacje$)([^/]+)$/);
    if (payment?.[1]) return paymentRoutes.detail.format({ uuid: payment[1] });

    // A news post and a material both open the one post screen.
    const post = path.match(
        /^\/strefa-kierowcy\/(?:aktualnosci|materialy)\/([^/]+)$/,
    );
    if (post?.[1]) return driverZoneRoutes.post.format({ uuid: post[1] });

    // Destinations the app has at the same address or one fixed screen.
    if (path === '/profil/platnosci') return profileRoutes.payments.format();
    if (path === '/profil/preferencje') {
        return profileRoutes.preferences.format();
    }
    if (path === '/strefa-kierowcy') return tabRoutes.driverZone.format();
    if (path === '/strefa-kierowcy/aktualnosci') {
        return driverZoneRoutes.news.format();
    }

    return null;
}
