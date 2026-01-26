import { Car } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { Vehicle } from '@/lib/vehicle/schemas';

export const SchoolVehiclesCard = ({ vehicles }: { vehicles: Vehicle[] }) => {
    return (
        <Card>
            <CardHeader>
                <CardTitle className="flex items-center gap-2">
                    <Car className="size-4 shrink-0" aria-hidden="true" />
                    Flota pojazdów
                </CardTitle>
            </CardHeader>

            <CardContent>
                <div className="flex flex-wrap gap-2">
                    {vehicles.map((vehicle) => (
                        <Badge key={vehicle.uuid} className="py-1.5">
                            {vehicle.brand} {vehicle.model} ({vehicle.year}) •
                            Kat. {vehicle.category}
                        </Badge>
                    ))}
                </div>
            </CardContent>
        </Card>
    );
};
