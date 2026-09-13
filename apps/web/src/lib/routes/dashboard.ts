import { routePath } from './path';

export const dashboardRoutes = {
    home: routePath('/strona-glowna'),
    notifications: routePath('/powiadomienia'),
    profile: routePath('/profil'),
    profileTab: routePath('/profil/{tab}'),
    profileData: routePath('/profil/dane'),
    profileActions: routePath('/profil/akcje'),
    /** The download the actions tab links to, served by a route handler. */
    profileDataExport: routePath('/profil/akcje/eksport'),
    profileConnections: routePath('/profil/powiazania'),
} as const;
