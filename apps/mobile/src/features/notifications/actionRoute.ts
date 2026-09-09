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
        return course[2]
            ? `/kurs/${course[1]}/${course[2]}`
            : `/kurs/${course[1]}`;
    }

    // /platnosci/{uuid} -> /platnosc/{uuid}
    const payment = path.match(/^\/platnosci\/([^/]+)$/);
    if (payment) return `/platnosc/${payment[1]}`;

    // Profile payments exist natively at the same address.
    if (path === '/profil/platnosci') return '/profil/platnosci';

    return null;
}
