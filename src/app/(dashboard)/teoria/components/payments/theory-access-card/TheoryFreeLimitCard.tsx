import { getTranslations } from 'next-intl/server';

import type { PaymentAccessSummary } from '@/lib/payments/schemas';

interface TheoryFreeLimitCardProps {
    access: PaymentAccessSummary['theory'];
}

export const TheoryFreeLimitCard = async ({
    access,
}: TheoryFreeLimitCardProps) => {
    const t = await getTranslations('theory.access');
    const remaining = Math.min(access.freeExamAttemptsRemainingToday, 1);
    const total = access.freeExamAttemptsPerDay;

    return (
        <div className="rounded-lg border p-4">
            <p className="font-bold">{t('freeLimitTitle')}</p>
            <p className="text-muted-foreground text-sm">
                {t('freeLimitRemaining', { remaining, total })}
            </p>
        </div>
    );
};
