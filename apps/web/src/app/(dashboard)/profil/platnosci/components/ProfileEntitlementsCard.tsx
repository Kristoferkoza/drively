import { KeyRound } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Heading } from '@/components/Heading';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { isModuleEnabled } from '@/lib/feature-flags';
import { formatDate } from '@/lib/formatters/date';
import {
    getPaymentEntitlementStatusLabel,
    paymentEntitlementGrantSourceLabels,
} from '@/lib/payments/labels';
import type { PaymentEntitlement } from '@/lib/payments/schemas';

interface ProfileEntitlementsCardProps {
    entitlements: PaymentEntitlement[];
}

export const ProfileEntitlementsCard = ({
    entitlements,
}: ProfileEntitlementsCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle>Aktywne dostępy</CardTitle>
            <CardDescription>
                {isModuleEnabled('marketplace')
                    ? 'Dostęp z płatności, subskrypcji, promocji, od szkoły albo od obsługi klienta.'
                    : 'Przy każdym dostępie widać, skąd pochodzi i do kiedy jest ważny.'}
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {entitlements.length === 0 ? (
                <EmptyState
                    icon={KeyRound}
                    title={
                        isModuleEnabled('marketplace')
                            ? 'Nie masz jeszcze płatnych dostępów.'
                            : 'Nie masz jeszcze pełnego dostępu do teorii.'
                    }
                    description={
                        isModuleEnabled('marketplace')
                            ? 'Dostęp pojawi się tutaj po zakupie planu teorii albo gdy szkoła otworzy Ci teorię.'
                            : 'Dostęp pojawi się tutaj, gdy szkoła otworzy Ci teorię.'
                    }
                    titleAs="p"
                    variant="inline"
                />
            ) : (
                entitlements.map((entitlement) => (
                    <article
                        key={entitlement.uuid}
                        className="flex flex-col gap-3 rounded-md border p-4 sm:flex-row sm:items-center sm:justify-between"
                    >
                        <div className="min-w-0 space-y-1">
                            <Heading level={3} className="wrap-break-word">
                                {entitlement.label}
                            </Heading>
                            <p className="text-muted-foreground text-sm">
                                Źródło:{' '}
                                {
                                    paymentEntitlementGrantSourceLabels[
                                        entitlement.grantSource
                                    ]
                                }
                            </p>
                        </div>
                        <div className="space-y-2 sm:text-right">
                            <Badge
                                variant={
                                    entitlement.isActive ? 'success' : 'default'
                                }
                            >
                                {getPaymentEntitlementStatusLabel(entitlement)}
                            </Badge>
                            <p className="text-muted-foreground text-xs">
                                {entitlement.expiresAt
                                    ? `Ważny do ${formatDate(entitlement.expiresAt)}`
                                    : 'Dostęp bezterminowy'}
                            </p>
                        </div>
                    </article>
                ))
            )}
        </CardContent>
    </Card>
);
