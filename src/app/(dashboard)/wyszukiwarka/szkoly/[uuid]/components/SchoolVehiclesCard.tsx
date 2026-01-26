import { Car } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { DrivingSchoolDetails } from '@/lib/school/schemas';

export const SchoolVehiclesCard = ({
    vehicles,
}: {
    vehicles: DrivingSchoolDetails['vehicles'];
}) => {
    return (
        <Card>
            <CardHeader className="pb-2">
                <CardTitle className="flex items-center gap-2 text-base">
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
