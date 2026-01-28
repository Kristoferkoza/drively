import { Car } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Vehicle } from '@/lib/vehicle/schemas';

interface SchoolVehiclesCardProps {
    vehicles: Vehicle[];
}

export const SchoolVehiclesCard = ({ vehicles }: SchoolVehiclesCardProps) => (
    <Card>
        <CardHeader>
            <CardTitle className="flex items-center gap-2">
                <Car className="size-4 shrink-0" aria-hidden="true" />
                Flota pojazdów
            </CardTitle>
        </CardHeader>

        <CardContent>
            {vehicles.length === 0 ? (
                <p className="text-muted-foreground text-sm">
                    Brak pojazdów do wyświetlenia.
                </p>
            ) : (
                <div className="flex flex-wrap gap-2">
                    {vehicles.map((vehicle) => (
                        <Badge key={vehicle.uuid} className="py-1.5">
                            {vehicle.brand} {vehicle.model} ({vehicle.year}) •
                            Kat. {vehicle.licenseCategory}
                        </Badge>
                    ))}
                </div>
            )}
        </CardContent>
    </Card>
);
