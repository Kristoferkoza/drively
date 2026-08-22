import { Car } from 'lucide-react';

import { IconText } from '@/components/IconText';
import type { Vehicle } from '@/components/school-profile/schemas';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

export const SchoolVehiclesCard = ({ vehicles }: { vehicles: Vehicle[] }) => (
    <Card>
        <CardHeader>
            <CardTitle>
                <IconText as="span" icon={Car} size="sm" iconTone="default">
                    Flota pojazdów
                </IconText>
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
                        <Badge key={vehicle.uuid}>
                            {vehicle.brand} {vehicle.model} ({vehicle.year}) •
                            Kat. {vehicle.licenseCategory}
                        </Badge>
                    ))}
                </div>
            )}
        </CardContent>
    </Card>
);
