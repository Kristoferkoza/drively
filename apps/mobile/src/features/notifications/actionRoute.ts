import { courseRoutes, paymentRoutes, profileRoutes } from '@/lib/routes';

// A notification carries `actionUrl` as a WEB path, the backend's one canonical
// link. A null keeps the card non-navigating rather than pushing a route that does
// not resolve. Only student-facing destinations are mapped.
export function resolveNotificationRoute(
    actionUrl: string | undefined | null,
): string | null {
    if (!actionUrl) return null;

    const path = actionUrl.split('?')[0].split('#')[0].replace(/\/+$/, '');

    // /moje-kursy/{uuid}            -> /kurs/{uuid}
    // /moje-kursy/{uuid}/jazdy      -> /kurs/{uuid}/jazdy
    // /moje-kursy/{uuid}/wiadomosci -> /kurs/{uuid}/wiadomosci
    const course = path.match(
        /^\/moje-kursy\/([^/]+)(?:\/(jazdy|wiadomosci))?$/,
    );
    if (course) {
        const uuid = course[1];
        if (course[2] === 'jazdy') return courseRoutes.lessons.format({ uuid });
        if (course[2] === 'wiadomosci') {
            return courseRoutes.messages.format({ uuid });
        }
        return courseRoutes.detail.format({ uuid });
    }

    // /platnosci/{uuid} -> /platnosc/{uuid}
    const payment = path.match(/^\/platnosci\/([^/]+)$/);
    if (payment) return paymentRoutes.detail.format({ uuid: payment[1] });

    // Profile payments exist natively at the same address.
    if (path === '/profil/platnosci') return profileRoutes.payments.format();

    return null;
}
