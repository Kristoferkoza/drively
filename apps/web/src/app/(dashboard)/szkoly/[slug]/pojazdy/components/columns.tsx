import { Wrench } from 'lucide-react';

import { createColumn } from '@/components/static-table';
import { Badge } from '@/components/ui/badge';

import type { LicenseCategory } from '@/lib/category';
import { formatDate } from '@/lib/formatters/date';

import type { SchoolVehicle, VehicleTransmission } from '../lib/schemas';
import { getVehicleName } from '../lib/vehicle-name';
import { getNearestDeadlineStatus } from '../lib/vehicle-service-status';
import { DeactivateVehicleButton } from './DeactivateVehicleButton';
import { VehicleDialog } from './VehicleDialog';
import { VehicleStatusBadge } from './VehicleStatusBadge';

interface VehicleColumnsParams {
    schoolSlug: string;
    canManageVehicles: boolean;
    categories: LicenseCategory[];
    openVehicleUuid: string | null;
}

const transmissionLabels: Record<VehicleTransmission, string> = {
    MANUAL: 'Manualna',
    AUTOMATIC: 'Automatyczna',
};

export const getVehicleColumns = ({
    schoolSlug,
    canManageVehicles,
    categories,
    openVehicleUuid,
}: VehicleColumnsParams) => [
    createColumn<SchoolVehicle>({
        header: 'Pojazd',
        cell: (vehicle) => (
            <div className="space-y-1">
                <div className="font-bold">
                    {getVehicleName(vehicle)} · {vehicle.year}
                </div>
                <div className="text-muted-foreground flex flex-wrap items-center gap-2 text-xs">
                    <span>
                        {vehicle.registrationNumber || 'Brak numeru rej.'}
                    </span>
                    <span>•</span>
                    <span>{transmissionLabels[vehicle.transmission]}</span>
                </div>
            </div>
        ),
    }),
    createColumn<SchoolVehicle>({
        header: 'Kategoria',
        cell: (vehicle) => (
            <Badge showIcon={false}>{vehicle.licenseCategory}</Badge>
        ),
        width: 'fit',
    }),
    createColumn<SchoolVehicle>({
        header: 'Status',
        cell: (vehicle) => <VehicleStatusBadge status={vehicle.status} />,
    }),
    createColumn<SchoolVehicle>({
        header: 'Badania i OC',
        cell: (vehicle) => {
            const deadline = getNearestDeadlineStatus(vehicle);
            return (
                <div className="space-y-1 text-sm">
                    {deadline && (
                        <Badge variant={deadline.variant}>
                            {deadline.label}
                        </Badge>
                    )}
                    <div>
                        Przegląd: {formatDate(vehicle.inspectionValidUntil)}
                    </div>
                    <div>OC: {formatDate(vehicle.insuranceValidUntil)}</div>
                    {vehicle.autocascoValidUntil && (
                        <div>AC: {formatDate(vehicle.autocascoValidUntil)}</div>
                    )}
                    {vehicle.serviceNotes && (
                        <div className="text-muted-foreground flex items-start gap-1 text-xs">
                            <Wrench className="mt-0.5 size-3 shrink-0" />
                            <span>{vehicle.serviceNotes}</span>
                        </div>
                    )}
                </div>
            );
        },
    }),
    createColumn<SchoolVehicle>({
        header: 'Jazdy',
        cell: (vehicle) => (
            <div className="space-y-1 text-sm">
                <div>Zaplanowane: {vehicle.scheduledLessonsCount}</div>
                <div className="text-muted-foreground">
                    Zakończone: {vehicle.completedLessonsCount}
                </div>
            </div>
        ),
    }),
    ...(canManageVehicles
        ? [
              createColumn<SchoolVehicle>({
                  header: 'Akcje',
                  cell: (vehicle) => (
                      <div className="flex flex-wrap gap-2">
                          <VehicleDialog
                              schoolSlug={schoolSlug}
                              vehicle={vehicle}
                              categories={categories}
                              // Editing never moves a vehicle between
                              // branches, so there is nothing to ask.
                              branchChoices={[]}
                              openOnMount={vehicle.uuid === openVehicleUuid}
                          />
                          <DeactivateVehicleButton
                              schoolSlug={schoolSlug}
                              vehicleUuid={vehicle.uuid}
                              scheduledLessonsCount={
                                  vehicle.scheduledLessonsCount
                              }
                              disabled={vehicle.status === 'RETIRED'}
                          />
                      </div>
                  ),
                  width: 'fit',
              }),
          ]
        : []),
];
