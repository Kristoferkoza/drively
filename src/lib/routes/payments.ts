import { routePath } from './path';

export const paymentRoutes = {
    checkoutResult: routePath('/platnosci/{sessionUuid}'),
} as const;
