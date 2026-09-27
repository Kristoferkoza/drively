import { isModuleEnabled } from '@/lib/feature-flags';

import { getPaymentPricingPath } from './payments';
import { theoryRoutes } from './theory';

// Where "unlock the full theory" leads: the price list with the marketplace, the module
// itself without it. Its own module because `lib/feature-flags` reads the route registry,
// and a cycle with `payments.ts` left one side undefined.
export const getTheoryUnlockPath = (): string =>
    isModuleEnabled('marketplace')
        ? getPaymentPricingPath('theory')
        : theoryRoutes.dashboard.format();
