import { Heading } from '@/components/Heading';

import { isModuleEnabled } from '@/lib/feature-flags';
import type {
    PaymentCheckoutSession,
    PaymentEntitlement,
    PaymentPromotionRedemption,
    PaymentSubscription,
} from '@/lib/payments/schemas';

import { ProfileEntitlementsCard } from './ProfileEntitlementsCard';
import { ProfilePaymentHistoryCard } from './ProfilePaymentHistoryCard';
import { ProfilePaymentsSummary } from './ProfilePaymentsSummary';
import { ProfilePromotionRedemptionsCard } from './ProfilePromotionRedemptionsCard';
import { ProfileSubscriptionsCard } from './ProfileSubscriptionsCard';
import { PromotionCodeRedeemCard } from './PromotionCodeRedeemCard';

interface ProfilePaymentsData {
    sessions: PaymentCheckoutSession[];
    entitlements: PaymentEntitlement[];
    subscriptions: PaymentSubscription[];
    promotionRedemptions: PaymentPromotionRedemption[];
}

interface ProfilePaymentsTabProps {
    payments: ProfilePaymentsData;
}

export const ProfilePaymentsTab = ({ payments }: ProfilePaymentsTabProps) => {
    if (!isModuleEnabled('marketplace')) {
        return (
            <section
                className="space-y-6"
                aria-labelledby="profile-payments-title"
            >
                <header className="space-y-1">
                    <Heading level={2} id="profile-payments-title">
                        Dostęp do teorii
                    </Heading>
                    <p className="text-muted-foreground text-sm">
                        Pełny dostęp do nauki teorii otwiera Ci szkoła, w której
                        się szkolisz.
                    </p>
                </header>
                <ProfileEntitlementsCard entitlements={payments.entitlements} />
            </section>
        );
    }

    const successfulPaymentCount = payments.sessions.filter(
        (session) => session.status === 'SUCCEEDED',
    ).length;
    const activeEntitlementCount = payments.entitlements.filter(
        (entitlement) => entitlement.isActive,
    ).length;
    const activeSubscriptionCount = payments.subscriptions.filter(
        (subscription) => subscription.status === 'ACTIVE',
    ).length;
    const redeemedPromotionCount = payments.promotionRedemptions.filter(
        (redemption) => redemption.status === 'REDEEMED',
    ).length;

    return (
        <section className="space-y-6" aria-labelledby="profile-payments-title">
            <header className="space-y-1">
                <Heading level={2} id="profile-payments-title">
                    Płatności i dostępy
                </Heading>
                <p className="text-muted-foreground text-sm">
                    Sprawdzaj historię płatności, aktywne dostępy i statusy
                    subskrypcji.
                </p>
            </header>

            <ProfilePaymentsSummary
                successfulPaymentCount={successfulPaymentCount}
                activeEntitlementCount={activeEntitlementCount}
                activeSubscriptionCount={activeSubscriptionCount}
                redeemedPromotionCount={redeemedPromotionCount}
            />

            <PromotionCodeRedeemCard />
            <ProfilePromotionRedemptionsCard
                redemptions={payments.promotionRedemptions}
            />
            <ProfileSubscriptionsCard subscriptions={payments.subscriptions} />
            <ProfileEntitlementsCard entitlements={payments.entitlements} />
            <ProfilePaymentHistoryCard sessions={payments.sessions} />
        </section>
    );
};
