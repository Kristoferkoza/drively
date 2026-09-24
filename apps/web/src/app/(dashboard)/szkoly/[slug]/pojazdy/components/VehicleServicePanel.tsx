import {
    AlertTriangle,
    CalendarCheck2,
    ShieldCheck,
    Wrench,
} from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Badge, type BadgeVariant } from '@/components/ui/badge';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';
import { formatDaysPl } from '@/utils/pluralize-pl';

import type { SchoolVehicle } from '../lib/schemas';
import { getVehicleName } from '../lib/vehicle-name';
import { VehicleCard } from './VehicleCard';

interface VehicleServicePanelProps {
    vehicles: SchoolVehicle[];
}

interface DateStatus {
    label: string;
    variant: BadgeVariant;
}

const getDaysUntil = (dateValue: string | null) => {
    if (!dateValue) return null;

    const today = new Date();
    today.setHours(0, 0, 0, 0);

    const targetDate = new Date(dateValue);
    targetDate.setHours(0, 0, 0, 0);

    return Math.ceil(
        (targetDate.getTime() - today.getTime()) / (1000 * 60 * 60 * 24),
    );
};

const getDateStatus = (dateValue: string | null): DateStatus => {
    const daysUntil = getDaysUntil(dateValue);

    if (daysUntil === null) {
        return { label: 'Brak terminu', variant: 'warning' };
    }

    if (daysUntil < 0) {
        return { label: 'Po terminie', variant: 'destructive' };
    }

    if (daysUntil <= 30) {
        return { label: `Za ${formatDaysPl(daysUntil)}`, variant: 'warning' };
    }

    return { label: 'Aktualne', variant: 'success' };
};

const getServicePriority = (vehicle: SchoolVehicle) => {
    const inspectionDays = getDaysUntil(vehicle.inspectionValidUntil);
    const insuranceDays = getDaysUntil(vehicle.insuranceValidUntil);
    // Autocasco is optional, so a missing AC never flags the vehicle, but an
    // AC that IS set and lapsing should surface it like any other deadline.
    const autocascoDays = getDaysUntil(vehicle.autocascoValidUntil);
    const relevantDays = [inspectionDays, insuranceDays, autocascoDays].filter(
        (days): days is number => days !== null,
    );

    if (vehicle.status === 'SERVICE') return 0;
    if (inspectionDays === null || insuranceDays === null) return 1;
    if (relevantDays.some((days) => days < 0)) return 0;
    if (relevantDays.some((days) => days <= 30)) return 1;

    return 2;
};

const sortByServicePriority = (vehicles: SchoolVehicle[]) =>
    [...vehicles].sort((first, second) => {
        const priorityDiff =
            getServicePriority(first) - getServicePriority(second);
        if (priorityDiff !== 0) return priorityDiff;

        return getVehicleName(first).localeCompare(
            getVehicleName(second),
            'pl',
        );
    });

export const VehicleServicePanel = ({ vehicles }: VehicleServicePanelProps) => {
    const sortedVehicles = sortByServicePriority(vehicles);

    return (
        <Card>
            <CardHeader>
                <CardTitle>Terminy techniczne i serwis</CardTitle>
            </CardHeader>
            <CardContent>
                {sortedVehicles.length > 0 ? (
                    <div className="grid grid-cols-1 gap-3 xl:grid-cols-2">
                        {sortedVehicles.map((vehicle) => {
                            const inspectionStatus = getDateStatus(
                                vehicle.inspectionValidUntil,
                            );
                            const insuranceStatus = getDateStatus(
                                vehicle.insuranceValidUntil,
                            );
                            const autocascoStatus = vehicle.autocascoValidUntil
                                ? getDateStatus(vehicle.autocascoValidUntil)
                                : null;

                            return (
                                <VehicleCard
                                    key={vehicle.uuid}
                                    vehicle={vehicle}
                                >
                                    <div className="mt-4 space-y-3 text-sm">
                                        <div className="flex flex-wrap items-center gap-2">
                                            <CalendarCheck2
                                                className="text-muted-foreground size-4"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                Przegląd:{' '}
                                                {formatDate(
                                                    vehicle.inspectionValidUntil,
                                                )}
                                            </span>
                                            <Badge
                                                variant={
                                                    inspectionStatus.variant
                                                }
                                            >
                                                {inspectionStatus.label}
                                            </Badge>
                                        </div>

                                        <div className="flex flex-wrap items-center gap-2">
                                            <ShieldCheck
                                                className="text-muted-foreground size-4"
                                                aria-hidden="true"
                                            />
                                            <span>
                                                OC:{' '}
                                                {formatDate(
                                                    vehicle.insuranceValidUntil,
                                                )}
                                            </span>
                                            <Badge
                                                variant={
                                                    insuranceStatus.variant
                                                }
                                            >
                                                {insuranceStatus.label}
                                            </Badge>
                                        </div>

                                        {autocascoStatus && (
                                            <div className="flex flex-wrap items-center gap-2">
                                                <ShieldCheck
                                                    className="text-muted-foreground size-4"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    AC:{' '}
                                                    {formatDate(
                                                        vehicle.autocascoValidUntil,
                                                    )}
                                                </span>
                                                <Badge
                                                    variant={
                                                        autocascoStatus.variant
                                                    }
                                                >
                                                    {autocascoStatus.label}
                                                </Badge>
                                            </div>
                                        )}

                                        {vehicle.serviceNotes && (
                                            <div className="bg-muted/50 flex gap-2 rounded-md p-3 text-xs">
                                                <Wrench
                                                    className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    {vehicle.serviceNotes}
                                                </span>
                                            </div>
                                        )}

                                        {vehicle.status === 'SERVICE' && (
                                            <div className="flex items-start gap-2 text-xs">
                                                <AlertTriangle
                                                    className="text-muted-foreground mt-0.5 size-4 shrink-0"
                                                    aria-hidden="true"
                                                />
                                                <span>
                                                    Pojazd jest tymczasowo
                                                    wyłączony z planowania jazd.
                                                </span>
                                            </div>
                                        )}
                                    </div>
                                </VehicleCard>
                            );
                        })}
                    </div>
                ) : (
                    <EmptyState
                        icon={Wrench}
                        title="Brak pojazdów w widoku serwisu"
                        description="Terminy przeglądu i ubezpieczeń pojawią się, gdy szkoła doda pojazd."
                        variant="inline"
                        titleAs="p"
                    />
                )}
            </CardContent>
        </Card>
    );
};
