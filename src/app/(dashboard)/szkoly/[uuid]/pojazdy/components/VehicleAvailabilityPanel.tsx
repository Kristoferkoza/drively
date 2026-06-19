import { CalendarDays, CarFront, Wrench } from 'lucide-react';

import { Badge } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import type { SchoolVehicle } from '../lib/schemas';
import { VehicleStatusBadge } from './VehicleStatusBadge';

interface VehicleAvailabilityPanelProps {
    vehicles: SchoolVehicle[];
}

const getVehicleName = (vehicle: SchoolVehicle) =>
    `${vehicle.brand} ${vehicle.model}`.trim();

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
            description: 'Dostępne do planowania jazd',
            icon: CarFront,
        },
        {
            label: 'W serwisie',
            value: serviceVehicles.length,
            description: 'Wyłączone tymczasowo z grafiku',
            icon: Wrench,
        },
        {
            label: 'Wycofane',
            value: retiredVehicles.length,
            description: 'Pozostawione w historii szkoły',
            icon: CalendarDays,
        },
    ];
};

export const VehicleAvailabilityPanel = ({
    vehicles,
}: VehicleAvailabilityPanelProps) => {
    const summaries = summaryItems(vehicles);
    const visibleVehicles = vehicles.filter(
        (vehicle) => vehicle.status !== 'RETIRED',
    );

    return (
        <div className="space-y-6">
            <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                {summaries.map((summary) => {
                    const Icon = summary.icon;

                    return (
                        <Card key={summary.label}>
                            <CardContent className="flex items-center gap-4 p-4 sm:p-5">
                                <div className="bg-muted flex size-10 shrink-0 items-center justify-center rounded-lg">
                                    <Icon
                                        className="text-muted-foreground size-5"
                                        aria-hidden="true"
                                    />
                                </div>
                                <div className="min-w-0">
                                    <div className="text-2xl font-bold leading-tight">
                                        {summary.value}
                                    </div>
                                    <div className="text-sm font-bold">
                                        {summary.label}
                                    </div>
                                    <p className="text-muted-foreground text-xs">
                                        {summary.description}
                                    </p>
                                </div>
                            </CardContent>
                        </Card>
                    );
                })}
            </div>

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
                                    className="border-border rounded-lg border p-4"
                                >
                                    <div className="flex flex-wrap items-start justify-between gap-3">
                                        <div className="min-w-0">
                                            <div className="truncate font-bold">
                                                {getVehicleName(vehicle)}
                                            </div>
                                            <div className="text-muted-foreground text-xs">
                                                {vehicle.registrationNumber ||
                                                    'Brak numeru rej.'}{' '}
                                                · kat. {vehicle.licenseCategory}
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
                        <p className="text-muted-foreground text-sm">
                            Brak aktywnych pojazdów do pokazania w dostępności.
                        </p>
                    )}
                </CardContent>
            </Card>
        </div>
    );
};
