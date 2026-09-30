import type { ReactNode } from 'react';

import { DashboardHeader } from '@/components/DashboardHeader';

import { getPaymentAccessSummary } from '@/lib/payments';
import type { PaymentAccessSummary } from '@/lib/payments/schemas';
import { getTheoryDashboardPath } from '@/lib/routes';

import { TheoryAccessCard } from '../components/payments/TheoryAccessCard';
import {
    getTheoryLicenseCategories,
    resolveTheoryLicenseCategoryCodeFromSearchParams,
} from './license-categories';

type TheoryQuizAccess =
    | { allowed: false; paywall: ReactNode }
    | {
          allowed: true;
          licenseCategoryCode: string;
          theoryAccess: PaymentAccessSummary['theory'];
      };

// Without theory access the backend answers every quiz with 403, which the fetch
// flattens into an empty quiz, so a quiz page shows the paywall instead.
export const resolveTheoryQuizAccess = async (
    searchParams: Record<string, string | string[] | undefined>,
    page: { title: string; description: string },
): Promise<TheoryQuizAccess> => {
    const [licenseCategories, paymentAccess] = await Promise.all([
        getTheoryLicenseCategories(),
        getPaymentAccessSummary(),
    ]);
    const licenseCategoryCode =
        resolveTheoryLicenseCategoryCodeFromSearchParams(
            searchParams,
            licenseCategories,
        );

    if (!paymentAccess.theory.hasTheoryAccess) {
        return {
            allowed: false,
            paywall: (
                <div className="space-y-6">
                    <DashboardHeader
                        title={page.title}
                        description={page.description}
                        backLinkHref={getTheoryDashboardPath(
                            licenseCategoryCode,
                        )}
                        backLinkText="Wróć do teorii"
                    />
                    <TheoryAccessCard access={paymentAccess.theory} />
                </div>
            ),
        };
    }

    return {
        allowed: true,
        licenseCategoryCode,
        theoryAccess: paymentAccess.theory,
    };
};
