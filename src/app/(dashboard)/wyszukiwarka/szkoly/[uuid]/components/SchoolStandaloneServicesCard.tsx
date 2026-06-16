import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';

import type { PublicSchoolService } from '../lib/schemas';
import { SchoolStandaloneServiceCard } from './SchoolStandaloneServiceCard';

interface SchoolStandaloneServicesCardProps {
    services: PublicSchoolService[];
}

export const SchoolStandaloneServicesCard = ({
    services,
}: SchoolStandaloneServicesCardProps) => {
    if (services.length === 0) return null;

    return (
        <Card>
            <CardHeader>
                <CardTitle>Usługi dodatkowe</CardTitle>
                <CardDescription>
                    Kup jazdy doszkalające, podstawienie pojazdu, badania albo
                    inne usługi szkoły bez zapisywania się na pełny kurs.
                </CardDescription>
            </CardHeader>
            <CardContent className="space-y-4">
                <p className="text-muted-foreground text-sm">
                    Po zakupie szkoła potwierdzi szczegóły realizacji. Dla jazd
                    doszkalających ten krok rezerwuje opłacony pakiet godzin;
                    terminarz i saldo godzin zostaną rozbudowane w kolejnym
                    etapie.
                </p>

                <div className="space-y-3">
                    {services.map((service) => (
                        <SchoolStandaloneServiceCard
                            key={service.uuid}
                            service={service}
                        />
                    ))}
                </div>
            </CardContent>
        </Card>
    );
};
