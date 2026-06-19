import Link from 'next/link';

import { ArrowRight, ClipboardList, GraduationCap, Tags } from 'lucide-react';

import { BgIcon } from '@/components/BgIcon';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { schoolRoutes } from '@/lib/routes';

interface FinanceOfferPanelProps {
    schoolUuid: string;
}

const offerLinks = [
    {
        title: 'Cennik kursów',
        description: 'Kursy, warianty, promocje i dodatki dostępne w ofercie.',
        icon: GraduationCap,
        href: (schoolUuid: string) =>
            schoolRoutes.pricing.format({ schoolUuid }),
    },
    {
        title: 'Usługi szkoły',
        description:
            'Dodatkowe produkty, usługi i pozycje sprzedawane poza kursem.',
        icon: Tags,
        href: (schoolUuid: string) =>
            schoolRoutes.services.format({ schoolUuid }),
    },
    {
        title: 'Zamówienia usług',
        description:
            'Obsługa zamówień dodatków i usług kupionych przez kursantów.',
        icon: ClipboardList,
        href: (schoolUuid: string) =>
            schoolRoutes.serviceOrders.format({ schoolUuid }),
    },
];

export const FinanceOfferPanel = ({ schoolUuid }: FinanceOfferPanelProps) => (
    <div className="space-y-4">
        <div className="space-y-1">
            <h2 className="text-xl font-bold">Oferta i sprzedaż</h2>
            <p className="text-muted-foreground text-sm">
                Zarządzaj tym, co szkoła sprzedaje kursantom: kursami,
                dodatkami i zamówieniami usług.
            </p>
        </div>

        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {offerLinks.map((item) => (
                <Card key={item.title} className="h-full">
                    <CardHeader className="flex flex-row items-start gap-3 space-y-0">
                        <BgIcon icon={item.icon} color="purple" />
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
    </div>
);
