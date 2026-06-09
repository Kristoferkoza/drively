import { routePath } from './path';

export const paymentRoutes = {
    checkoutResult: routePath('/platnosci/{sessionUuid}'),
    account: routePath('/profil/platnosci'),
} as const;
