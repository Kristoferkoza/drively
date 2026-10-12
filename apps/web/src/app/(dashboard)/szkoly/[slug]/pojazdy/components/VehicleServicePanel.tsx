import Link from 'next/link';

import {
    AlertTriangle,
    CalendarCheck2,
    ShieldCheck,
    Wrench,
} from 'lucide-react';

import { EmptyState } from '@/components/EmptyState';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

import { formatDate } from '@/lib/formatters/date';

import type { SchoolVehicle } from '../lib/schemas';
import { getVehicleEditPath } from '../lib/searchParams';
import {
    getDateStatus,
    sortByServicePriority,
} from '../lib/vehicle-service-status';
import { VehicleCard } from './VehicleCard';

interface VehicleServicePanelProps {
    schoolSlug: string;
    vehicles: SchoolVehicle[];
    canManageVehicles: boolean;
}

export const VehicleServicePanel = ({
    schoolSlug,
    vehicles,
    canManageVehicles,
}: VehicleServicePanelProps) => {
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
                                vehicle.status,
                            );
                            const insuranceStatus = getDateStatus(
                                vehicle.insuranceValidUntil,
                                vehicle.status,
                            );
                            const autocascoStatus = getDateStatus(
                                vehicle.autocascoValidUntil,
                                vehicle.status,
                            );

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
                                            {inspectionStatus && (
                                                <Badge
                                                    variant={
                                                        inspectionStatus.variant
                                                    }
                                                >
                                                    {inspectionStatus.label}
                                                </Badge>
                                            )}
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
                                            {insuranceStatus && (
                                                <Badge
                                                    variant={
                                                        insuranceStatus.variant
                                                    }
                                                >
                                                    {insuranceStatus.label}
                                                </Badge>
                                            )}
                                        </div>

                                        {vehicle.autocascoValidUntil && (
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
                                                {autocascoStatus && (
                                                    <Badge
                                                        variant={
                                                            autocascoStatus.variant
                                                        }
                                                    >
                                                        {autocascoStatus.label}
                                                    </Badge>
                                                )}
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

                                        {canManageVehicles && (
                                            <Button
                                                asChild
                                                variant="outline"
                                                size="sm"
                                            >
                                                <Link
                                                    href={getVehicleEditPath(
                                                        schoolSlug,
                                                        vehicle.uuid,
                                                    )}
                                                >
                                                    Zmień termin
                                                </Link>
                                            </Button>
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
