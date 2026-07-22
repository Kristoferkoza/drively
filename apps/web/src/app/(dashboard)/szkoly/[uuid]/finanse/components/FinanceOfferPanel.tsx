import Link from 'next/link';

import { ArrowRight, ClipboardList, GraduationCap, Tags } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';
import { hasCapability, type SchoolPolicy } from '@/lib/work-permissions';

interface FinanceOfferPanelProps {
    schoolUuid: string;
    policy: SchoolPolicy;
}

const offerLinks = [
    {
        title: 'Cennik kursów',
        description: 'Kursy, warianty, promocje i dodatki dostępne w ofercie.',
        icon: GraduationCap,
        href: (schoolUuid: string) =>
            schoolRoutes.pricing.format({ schoolUuid }),
        canAccess: ({ capabilities }: SchoolPolicy) =>
            hasCapability(capabilities, 'pricing:view'),
    },
    {
        title: 'Usługi szkoły',
        description:
            'Dodatkowe produkty, usługi i pozycje sprzedawane poza kursem.',
        icon: Tags,
        href: (schoolUuid: string) =>
            schoolRoutes.services.format({ schoolUuid }),
        canAccess: ({ capabilities }: SchoolPolicy) =>
            hasCapability(capabilities, 'pricing:view'),
    },
    {
        title: 'Zamówienia usług',
        description:
            'Obsługa zamówień dodatków i usług kupionych przez kursantów.',
        icon: ClipboardList,
        href: (schoolUuid: string) =>
            schoolRoutes.serviceOrders.format({ schoolUuid }),
        canAccess: ({ capabilities }: SchoolPolicy) =>
            hasCapability(capabilities, 'finances:view'),
    },
];

export const FinanceOfferPanel = ({
    schoolUuid,
    policy,
}: FinanceOfferPanelProps) => {
    const accessibleLinks = offerLinks.filter((item) => item.canAccess(policy));

    return (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {accessibleLinks.map((item) => (
                <Card key={item.title} className="h-full">
                    <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                        <BgIcon icon={item.icon} color="navy" />
                        <div className="min-w-0 space-y-1">
                            <CardTitle className="text-base">
                                {item.title}
                            </CardTitle>
                            <p className="text-muted-foreground text-sm">
                                {item.description}
                            </p>
                        </div>
                    </CardHeader>
                    <CardContent>
                        <Button asChild variant="outline" size="sm">
                            <Link href={item.href(schoolUuid)}>
                                Przejdź
                                <ArrowRight
                                    className="size-4 shrink-0"
                                    aria-hidden="true"
                                />
                            </Link>
                        </Button>
                    </CardContent>
                </Card>
            ))}
        </div>
    );
};
