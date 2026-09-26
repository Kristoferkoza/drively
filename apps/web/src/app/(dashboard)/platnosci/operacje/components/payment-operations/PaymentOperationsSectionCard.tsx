import Link from 'next/link';

import { ExternalLink } from 'lucide-react';

import { IconText } from '@/components/IconText';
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

import { getPaymentOperationsActionLink } from './action-link';
import {
    getPaymentOperationsSectionIcon,
    getPaymentOperationsSeverityLabel,
    getPaymentOperationsSeverityVariant,
} from './payment-operations-ui';

interface PaymentOperationsSectionCardProps {
    section: PaymentOperationsSection;
}

export const PaymentOperationsSectionCard = ({
    section,
}: PaymentOperationsSectionCardProps) => {
    const Icon = getPaymentOperationsSectionIcon(section.severity);
    const actionLink = section.actionUrl
        ? getPaymentOperationsActionLink(section.actionUrl)
        : null;

    return (
        <Card>
            <CardHeader className="gap-3">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-1">
                        <CardTitle>
                            <IconText icon={Icon} iconTone="default">
                                {section.title}
                            </IconText>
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
                    <p className="text-2xl font-bold tabular-nums">
                        {section.count}
                    </p>
                </div>
                {actionLink ? (
                    <Button
                        asChild
                        variant="outline"
                        icon={ExternalLink}
                        iconPosition="end"
                        className="w-full sm:w-fit"
                    >
                        {actionLink.external ? (
                            <a
                                href={actionLink.href}
                                target="_blank"
                                rel="noopener noreferrer"
                            >
                                {section.actionLabel}
                            </a>
                        ) : (
                            <Link href={actionLink.href}>
                                {section.actionLabel}
                            </Link>
                        )}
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
