import Link from 'next/link';

import { ExternalLink } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { PaymentOperationsSection } from '@/lib/payments/schemas';

import {
    getPaymentOperationsSectionIcon,
    getPaymentOperationsSeverityLabel,
    getPaymentOperationsSeverityVariant,
} from './paymentOperationsUi';

interface PaymentOperationsSectionCardProps {
    section: PaymentOperationsSection;
}

export const PaymentOperationsSectionCard = ({
    section,
}: PaymentOperationsSectionCardProps) => {
    const Icon = getPaymentOperationsSectionIcon(section.severity);

    return (
        <Card>
            <CardHeader className="gap-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <CardTitle className="flex items-center gap-2">
                            <Icon
                                className="size-5 shrink-0"
                                aria-hidden="true"
                            />
                            {section.title}
                        </CardTitle>
                        <CardDescription>{section.description}</CardDescription>
                    </div>
                    <Badge
                        className="w-fit"
                        variant={getPaymentOperationsSeverityVariant(
                            section.severity,
                        )}
                    >
                        {getPaymentOperationsSeverityLabel(section.severity)}
                    </Badge>
                </div>
            </CardHeader>
            <CardContent className="space-y-4">
                <div>
                    <p className="text-muted-foreground text-sm">
                        Liczba spraw
                    </p>
                    <p className="text-3xl font-bold">{section.count}</p>
                </div>
                {section.actionUrl ? (
                    <Button
                        asChild
                        variant="outline"
                        className="w-full sm:w-fit"
                    >
                        <Link href={section.actionUrl}>
                            {section.actionLabel}
                            <ExternalLink
                                className="size-4"
                                aria-hidden="true"
                            />
                        </Link>
                    </Button>
                ) : (
                    <p className="text-muted-foreground rounded-lg border p-3 text-sm">
                        {section.actionLabel}. Ten obszar nie ma jeszcze
                        osobnego widoku obsługi.
                    </p>
                )}
            </CardContent>
        </Card>
    );
};
