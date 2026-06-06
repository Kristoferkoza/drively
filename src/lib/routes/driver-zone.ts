import { routePath } from './path';

export const driverZoneRoutes = {
    hub: routePath('/strefa-kierowcy'),
    educationalMaterials: routePath('/strefa-kierowcy/materialy'),
    legalUpdates: routePath('/strefa-kierowcy/aktualnosci'),
    jobOffers: routePath('/strefa-kierowcy/praca'),
} as const;
