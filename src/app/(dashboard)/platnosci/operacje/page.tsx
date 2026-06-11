import type { Metadata } from 'next';
import Link from 'next/link';
import { redirect } from 'next/navigation';

import {
    Activity,
    AlertTriangle,
    CheckCircle2,
    ExternalLink,
} from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import { formatDateTime } from '@/lib/formatters/date';
import { getPaymentOperationsSummary } from '@/lib/payments/api';
import type { PaymentOperationsSection } from '@/lib/payments/schemas';
import { paymentRoutes } from '@/lib/routes';

export const metadata: Metadata = {
    title: 'Operacje płatności',
    description: 'Monitoring operacyjny centralnego systemu płatności Drively',
};

const severityLabels: Record<PaymentOperationsSection['severity'], string> = {
    success: 'OK',
    warning: 'Do sprawdzenia',
    critical: 'Pilne',
};

const severityVariants: Record<
    PaymentOperationsSection['severity'],
    BadgeVariant
> = {
    success: 'success',
    warning: 'warning',
    critical: 'destructive',
};

const getSectionIcon = (severity: PaymentOperationsSection['severity']) => {
    if (severity === 'success') return CheckCircle2;
    return AlertTriangle;
};

const PaymentOperationsPage = async () => {
    const summary = await getPaymentOperationsSummary();
    if (summary === null) {
        redirect(paymentRoutes.account.format());
    }

    const attentionCount = summary.sections.filter(
        (section) => section.severity !== 'success' && section.count > 0,
    ).length;

    return (
        <div className="space-y-6">
            <DashboardHeader
                icon={Activity}
                title="Operacje płatności"
                description="Staffowy monitoring checkoutów, zdarzeń operatora, reklamacji, zwrotów i subskrypcji wymagających uwagi."
                backLinkHref={paymentRoutes.account.format()}
                backLinkText="Wróć do płatności profilu"
            />

            <div className="grid gap-3 md:grid-cols-3">
                <Card>
                    <CardContent className="p-4">
                        <p className="text-muted-foreground text-sm">
                            Obszary wymagające uwagi
                        </p>
                        <p className="text-2xl font-bold">{attentionCount}</p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <p className="text-muted-foreground text-sm">
                            Checkouty oczekujące
                        </p>
                        <p className="text-2xl font-bold">
                            {summary.totals.pendingCheckoutCount}
                        </p>
                    </CardContent>
                </Card>
                <Card>
                    <CardContent className="p-4">
                        <p className="text-muted-foreground text-sm">
                            Wygenerowano
                        </p>
                        <p className="text-lg font-bold">
                            {formatDateTime(summary.generatedAt)}
                        </p>
                    </CardContent>
                </Card>
            </div>

            <Card>
                <CardHeader>
                    <CardTitle>Progi monitoringu</CardTitle>
                    <CardDescription>
                        Checkout jest traktowany jako zbyt długo oczekujący po{' '}
                        {summary.staleCheckoutMinutes} minutach. Odrzucone
                        płatności są liczone z ostatnich{' '}
                        {summary.recentFailureDays} dni.
                    </CardDescription>
                </CardHeader>
            </Card>

            <div className="grid gap-4 lg:grid-cols-2">
                {summary.sections.map((section) => {
                    const Icon = getSectionIcon(section.severity);
                    return (
                        <Card key={section.code}>
                            <CardHeader className="gap-3">
                                <div className="flex items-start justify-between gap-3">
                                    <div className="space-y-1">
                                        <CardTitle className="flex items-center gap-2">
                                            <Icon
                                                className="size-5 shrink-0"
                                                aria-hidden="true"
                                            />
                                            {section.title}
                                        </CardTitle>
                                        <CardDescription>
                                            {section.description}
                                        </CardDescription>
                                    </div>
                                    <Badge
                                        variant={
                                            severityVariants[section.severity]
                                        }
                                    >
                                        {severityLabels[section.severity]}
                                    </Badge>
                                </div>
                            </CardHeader>
                            <CardContent className="space-y-4">
                                <div>
                                    <p className="text-muted-foreground text-sm">
                                        Liczba spraw
                                    </p>
                                    <p className="text-3xl font-bold">
                                        {section.count}
                                    </p>
                                </div>
                                {section.actionUrl ? (
                                    <Button asChild variant="outline">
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
                                        {section.actionLabel} w backendzie albo
                                        panelu operatora płatności.
                                    </p>
                                )}
                            </CardContent>
                        </Card>
                    );
                })}
            </div>
        </div>
    );
};

export default PaymentOperationsPage;
