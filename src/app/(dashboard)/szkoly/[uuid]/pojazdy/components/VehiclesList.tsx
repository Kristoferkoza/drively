import { Car, Wrench } from 'lucide-react';

import { EntityListEmptyState, EntityTable } from '@/components/entity';
import { Badge } from '@/components/ui/badge';
import {
    Table,
    TableBody,
    TableCell,
    TableHead,
    TableHeader,
    TableRow,
} from '@/components/ui/table';

import type { LicenseCategory } from '@/lib/category';

import type { SchoolVehicle, VehicleTransmission } from '../lib/schemas';
import { DeactivateVehicleButton } from './DeactivateVehicleButton';
import { VehicleDialog } from './VehicleDialog';
import { VehicleStatusBadge } from './VehicleStatusBadge';

const transmissionLabels: Record<VehicleTransmission, string> = {
    MANUAL: 'Manualna',
    AUTOMATIC: 'Automatyczna',
};

const formatDate = (value: string | null) => value ?? '—';

const getVehicleName = (vehicle: SchoolVehicle) =>
    `${vehicle.brand} ${vehicle.model}`.trim();

interface VehiclesListProps {
    schoolUuid: string;
    vehicles: SchoolVehicle[];
    canManageVehicles: boolean;
    categories: LicenseCategory[];
}

export const VehiclesList = ({
    schoolUuid,
    vehicles,
    canManageVehicles,
    categories,
}: VehiclesListProps) => {
    if (vehicles.length === 0) {
        return (
            <EntityListEmptyState
                icon={Car}
                title="Brak pojazdów"
                description="Dodaj pojazdy szkoły, aby można było wybierać je przy planowaniu jazd i kontrolować konflikty terminów."
                action={
                    canManageVehicles ? (
                        <VehicleDialog
                            schoolUuid={schoolUuid}
                            triggerLabel="Dodaj pierwszy pojazd"
                            categories={categories}
                        />
                    ) : null
                }
            />
        );
    }

    return (
        <EntityTable>
            <Table>
                <TableHeader>
                    <TableRow>
                        <TableHead>Pojazd</TableHead>
                        <TableHead>Kategoria</TableHead>
                        <TableHead>Status</TableHead>
                        <TableHead>Badania i OC</TableHead>
                        <TableHead>Lekcje</TableHead>
                        {canManageVehicles && <TableHead>Akcje</TableHead>}
                    </TableRow>
                </TableHeader>
                <TableBody>
                    {vehicles.map((vehicle) => (
                        <TableRow key={vehicle.uuid}>
                            <TableCell>
                                <div className="space-y-1">
                                    <div className="font-bold">
                                        {getVehicleName(vehicle)} ·{' '}
                                        {vehicle.year}
                                    </div>
                                    <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                                        <span>
                                            {vehicle.registrationNumber ||
                                                'Brak numeru rej.'}
                                        </span>
                                        <span>•</span>
                                        <span>
                                            {
                                                transmissionLabels[
                                                    vehicle.transmission
                                                ]
                                            }
                                        </span>
                                    </div>
                                </div>
                            </TableCell>
                            <TableCell>
                                <Badge showIcon={false}>
                                    {vehicle.licenseCategory}
                                </Badge>
                            </TableCell>
                            <TableCell>
                                <VehicleStatusBadge status={vehicle.status} />
                            </TableCell>
                            <TableCell>
                                <div className="space-y-1 text-sm">
                                    <div>
                                        Przegląd:{' '}
                                        {formatDate(
                                            vehicle.inspectionValidUntil,
                                        )}
                                    </div>
                                    <div>
                                        OC:{' '}
                                        {formatDate(
                                            vehicle.insuranceValidUntil,
                                        )}
                                    </div>
                                    {vehicle.serviceNotes && (
                                        <div className="text-muted-foreground flex items-start gap-1 text-xs">
                                            <Wrench className="mt-0.5 size-3 shrink-0" />
                                            <span>{vehicle.serviceNotes}</span>
                                        </div>
                                    )}
                                </div>
                            </TableCell>
                            <TableCell>
                                <div className="space-y-1 text-sm">
                                    <div>
                                        Zaplanowane:{' '}
                                        {vehicle.scheduledLessonsCount}
                                    </div>
                                    <div className="text-muted-foreground">
                                        Zakończone:{' '}
                                        {vehicle.completedLessonsCount}
                                    </div>
                                </div>
                            </TableCell>
                            {canManageVehicles && (
                                <TableCell>
                                    <div className="flex flex-wrap gap-2">
                                        <VehicleDialog
                                            schoolUuid={schoolUuid}
                                            vehicle={vehicle}
                                            categories={categories}
                                        />
                                        <DeactivateVehicleButton
                                            schoolUuid={schoolUuid}
                                            vehicleUuid={vehicle.uuid}
                                            disabled={
                                                vehicle.status === 'RETIRED'
                                            }
                                        />
                                    </div>
                                </TableCell>
                            )}
                        </TableRow>
                    ))}
                </TableBody>
            </Table>
        </EntityTable>
    );
};
