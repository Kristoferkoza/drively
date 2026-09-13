import { isModuleEnabled } from '@/lib/feature-flags';

import { getPaymentPricingPath } from './payments';
import { theoryRoutes } from './theory';

// Where "unlock the full theory" leads. The price list is behind the
// marketplace flag, and without it the learner reaches the module itself: in
// the pilot the school opens the access, nobody buys it.
//
// Its own module because the flags read the route registry back: keeping this
// in `payments.ts` made `lib/feature-flags` and `lib/routes` import each other,
// and a cycle leaves whichever side loads second holding undefined.
export const getTheoryUnlockPath = (): string =>
    isModuleEnabled('marketplace')
        ? getPaymentPricingPath('theory')
        : theoryRoutes.dashboard.format();
