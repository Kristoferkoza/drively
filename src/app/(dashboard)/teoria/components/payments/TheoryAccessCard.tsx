import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { getTranslations } from 'next-intl/server';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import type { PaymentAccessSummary } from '@/lib/payments/schemas';
import { getPaymentPricingPath } from '@/lib/routes';

import { TheoryAccessHeader } from './theory-access-card/TheoryAccessHeader';
import { TheoryFreeLimitCard } from './theory-access-card/TheoryFreeLimitCard';

interface TheoryAccessCardProps {
    access: PaymentAccessSummary['theory'];
}

export const TheoryAccessCard = async ({ access }: TheoryAccessCardProps) => {
    const t = await getTranslations('theory.access');
    const isUnlocked = access.hasTheoryAccess;

    if (isUnlocked) {
        return (
            <div className="flex items-center gap-3 rounded-xl border border-green-600/30 bg-green-600/10 px-4 py-3">
                <CheckCircle2
                    className="text-success-text size-5 shrink-0"
                    aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                    <p className="font-bold">{t('unlockedTitle')}</p>
                    <p className="text-muted-foreground text-sm">
                        {t('unlockedDescription')}
                    </p>
                </div>
                <Badge
                    variant="success"
                    className="hidden shrink-0 sm:inline-flex"
                >
                    {t('subscriptionBadge')}
                </Badge>
            </div>
        );
    }

    return (
        <Card className="overflow-hidden">
            <TheoryAccessHeader isUnlocked={false} />

            <CardContent className="space-y-5">
                <TheoryFreeLimitCard access={access} />

                <div className="rounded-lg border border-dashed p-4">
                    <div className="max-w-3xl space-y-3">
                        <div className="space-y-1">
                            <p className="font-bold">{t('lockedTitle')}</p>
                            <p className="text-muted-foreground text-sm">
                                {t('lockedDescription')}
                            </p>
                        </div>

                        <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                            <Button asChild className="w-full sm:w-auto">
                                <Link href={getPaymentPricingPath('theory')}>
                                    {t('unlockCta')}
                                    <ArrowRight
                                        className="size-4 shrink-0"
                                        aria-hidden="true"
                                    />
                                </Link>
                            </Button>
                            <Button
                                asChild
                                variant="outline"
                                className="w-full sm:w-auto"
                            >
                                <Link href={getPaymentPricingPath('premium')}>
                                    {t('premiumCta')}
                                </Link>
                            </Button>
                        </div>
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
