import Link from 'next/link';

import { ArrowRight, CheckCircle2 } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';

import { BRAND_NAME } from '@/lib/brand';
import { isModuleEnabled } from '@/lib/feature-flags';
import { formatDate } from '@/lib/formatters/date';
import type { PaymentAccessSummary } from '@/lib/payments/schemas';
import { getPaymentPricingPath } from '@/lib/routes';

import { TheoryAccessHeader } from './theory-access-card/TheoryAccessHeader';
import { TheoryFreeLimitCard } from './theory-access-card/TheoryFreeLimitCard';

interface TheoryAccessCardProps {
    access: PaymentAccessSummary['theory'];
}

export const TheoryAccessCard = ({ access }: TheoryAccessCardProps) => {
    const isUnlocked = access.hasTheoryAccess;
    const premiumEnabled = isModuleEnabled('premium');
    // SCOPE-02: with the marketplace off there is nothing to buy, so the block
    // names the only way in that exists, the school opening it from its panel.
    const canBuyAccess = isModuleEnabled('marketplace');

    if (isUnlocked) {
        return (
            <div className="flex items-center gap-3 rounded-md border border-green-600/30 bg-green-600/10 px-4 py-3">
                <CheckCircle2
                    className="text-success-text size-5 shrink-0"
                    aria-hidden="true"
                />
                <div className="min-w-0 flex-1">
                    <p className="font-bold">Pełny dostęp do teorii aktywny</p>
                    <p className="text-muted-foreground text-sm">
                        Masz odblokowane ćwiczenia, szybką powtórkę, pracę na
                        błędach i egzaminy próbne.
                        {/* a school can open theory for a while, and
                            for that grant the end date is the point. The card
                            knew the date all along and said "Subskrypcja"
                            instead, which is the one thing a temporary access
                            is not. */}
                        {access.theoryAccessExpiresAt && (
                            <>
                                {' '}
                                Dostęp trwa do{' '}
                                {formatDate(access.theoryAccessExpiresAt)}.
                            </>
                        )}
                    </p>
                </div>
                <Badge
                    variant="success"
                    className="hidden shrink-0 sm:inline-flex"
                >
                    {access.theoryAccessExpiresAt ? 'Na czas' : 'Subskrypcja'}
                </Badge>
            </div>
        );
    }

    return (
        <Card className="overflow-hidden">
            <TheoryAccessHeader
                isUnlocked={false}
                canBuyAccess={canBuyAccess}
            />

            <CardContent className="space-y-5">
                <TheoryFreeLimitCard access={access} />

                <div className="rounded-lg border border-dashed p-4">
                    <div className="max-w-3xl space-y-3">
                        <div className="space-y-1">
                            <p className="font-bold">
                                Pełny dostęp do teorii jest zablokowany
                            </p>
                            <p className="text-muted-foreground text-sm">
                                {canBuyAccess ? (
                                    <>
                                        W module teorii zostawiamy naukę,
                                        postępy i darmowy limit egzaminu
                                        próbnego. Wybór planu oraz płatność
                                        przenieśliśmy do dedykowanego cennika{' '}
                                        {BRAND_NAME}.
                                    </>
                                ) : (
                                    <>
                                        W module teorii zostawiamy naukę,
                                        postępy i darmowy limit egzaminu
                                        próbnego. Pełny dostęp otwiera szkoła
                                        jazdy, w której się szkolisz, ze swojego
                                        panelu.
                                    </>
                                )}
                            </p>
                        </div>

                        {canBuyAccess && (
                            <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                                <Button
                                    asChild
                                    icon={ArrowRight}
                                    iconPosition="end"
                                    className="w-full sm:w-auto"
                                >
                                    <Link
                                        href={getPaymentPricingPath('theory')}
                                    >
                                        Odblokuj teorię
                                    </Link>
                                </Button>
                                {premiumEnabled && (
                                    <Button
                                        asChild
                                        variant="outline"
                                        className="w-full sm:w-auto"
                                    >
                                        <Link
                                            href={getPaymentPricingPath(
                                                'premium',
                                            )}
                                        >
                                            Zobacz {BRAND_NAME} Premium
                                        </Link>
                                    </Button>
                                )}
                            </div>
                        )}
                    </div>
                </div>
            </CardContent>
        </Card>
    );
};
