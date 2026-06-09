import { routePath } from './path';

export const paymentRoutes = {
    checkoutResult: routePath('/platnosci/{sessionUuid}'),
    account: routePath('/profil/platnosci'),
    premium: routePath('/premium'),
} as const;
