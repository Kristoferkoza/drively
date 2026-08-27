import { CalendarDays, CarFront, Wrench } from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { EntitySummaryCards } from '@/components/entity/EntitySummaryCards';
import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SchoolVehicle } from '../lib/schemas';
import { isVehicleVisibleInAvailability } from '../lib/vehicle-availability';
import { getVehicleIdentityName } from '../lib/vehicle-name';
import { VehicleStatusBadge } from './VehicleStatusBadge';

interface VehicleAvailabilityPanelProps {
    vehicles: SchoolVehicle[];
}

const summaryItems = (vehicles: SchoolVehicle[]) => {
    const activeVehicles = vehicles.filter(
        (vehicle) => vehicle.status === 'ACTIVE',
    );
    const serviceVehicles = vehicles.filter(
        (vehicle) => vehicle.status === 'SERVICE',
    );
    const retiredVehicles = vehicles.filter(
        (vehicle) => vehicle.status === 'RETIRED',
    );

    return [
        {
            label: 'Aktywne',
            value: activeVehicles.length,
            helper: 'Dostępne do planowania jazd',
            icon: CarFront,
        },
        {
            label: 'W serwisie',
            value: serviceVehicles.length,
            helper: 'Wyłączone tymczasowo z grafiku',
            icon: Wrench,
        },
        {
            label: 'Wycofane',
            value: retiredVehicles.length,
            helper: 'Pozostawione w historii szkoły',
            icon: CalendarDays,
        },
    ];
};

export const VehicleAvailabilityPanel = ({
    vehicles,
}: VehicleAvailabilityPanelProps) => {
    const summaries = summaryItems(vehicles);
    const visibleVehicles = vehicles.filter(isVehicleVisibleInAvailability);

    return (
        <div className="space-y-6">
            <EntitySummaryCards
                items={summaries}
                className="md:grid-cols-3 xl:grid-cols-3"
            />

            <Card>
                <CardHeader>
                    <CardTitle>Obłożenie pojazdów</CardTitle>
                </CardHeader>
                <CardContent>
                    {visibleVehicles.length > 0 ? (
                        <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
                            {visibleVehicles.map((vehicle) => (
                                <div
                                    key={vehicle.uuid}
                                    className="border-border rounded-none border p-4"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="truncate font-bold">
                                                {getVehicleIdentityName(
                                                    vehicle,
                                                )}
                                            </div>
                                            <div className="text-muted-foreground text-xs">
                                                {vehicle.registrationNumber
                                                    ? `kat. ${vehicle.licenseCategory}`
                                                    : `Brak numeru rej. · kat. ${vehicle.licenseCategory}`}
                                            </div>
                                        </div>
                                        <VehicleStatusBadge
                                            status={vehicle.status}
                                        />
                                    </div>

                                    <div className="mt-4 flex flex-wrap gap-2 text-xs">
                                        <Badge showIcon={false}>
                                            Zaplanowane:{' '}
                                            {vehicle.scheduledLessonsCount}
                                        </Badge>
                                        <Badge showIcon={false}>
                                            Zakończone:{' '}
                                            {vehicle.completedLessonsCount}
                                        </Badge>
                                    </div>
                                </div>
                            ))}
                        </div>
                    ) : (
                        <EmptyState
                            icon={CarFront}
                            title="Brak aktywnych pojazdów"
                            description="Dostępność pokaże się, gdy szkoła doda pojazd albo przywróci go z serwisu."
                            variant="inline"
                            titleAs="p"
                        />
                    )}
                </CardContent>
            </Card>
        </div>
    );
};
