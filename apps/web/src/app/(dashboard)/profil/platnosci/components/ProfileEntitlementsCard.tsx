import { KeyRound } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import {
    paymentEntitlementGrantSourceLabels,
    paymentEntitlementStatusLabels,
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
                Uprawnienia nadane przez płatności, subskrypcje, promocje albo
                obsługę klienta.
            </CardDescription>
        </CardHeader>
        <CardContent className="space-y-3">
            {entitlements.length === 0 ? (
                <EmptyState
                    icon={KeyRound}
                    title="Nie masz jeszcze płatnych dostępów."
                    description="Dostęp pojawi się tutaj po zakupie planu teorii albo gdy szkoła otworzy Ci teorię."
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
                            <h3 className="font-bold wrap-break-word">
                                {entitlement.label}
                            </h3>
                            <p className="text-muted-foreground text-sm">
                                Źródło:{' '}
                                {
                                    paymentEntitlementGrantSourceLabels[
                                        entitlement.grantSource
                                    ]
                                }
                            </p>
                            {entitlement.grantReason && (
                                <p className="text-muted-foreground text-xs">
                                    Powód: {entitlement.grantReason}
                                </p>
                            )}
                        </div>
                        <div className="space-y-2 sm:text-right">
                            <Badge
                                variant={
                                    entitlement.status === 'ACTIVE'
                                        ? 'success'
                                        : 'secondary'
                                }
                            >
                                {
                                    paymentEntitlementStatusLabels[
                                        entitlement.status
                                    ]
                                }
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
