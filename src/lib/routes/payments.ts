import { routePath } from './path';

export const paymentRoutes = {
    checkoutResult: routePath('/platnosci/{sessionUuid}'),
    complaintAdmin: routePath('/platnosci/reklamacje'),
    operationsAdmin: routePath('/platnosci/operacje'),
    account: routePath('/profil/platnosci'),
    premium: routePath('/premium'),
} as const;
