import type { ReactNode } from 'react';

import { Car } from 'lucide-react';

import { DashboardHeader } from '@/components/DashboardHeader';

import type { LicenseCategory } from '@/lib/category';
import { schoolRoutes } from '@/lib/routes';
import type { WorkPermissions } from '@/lib/work-permissions';

import { SchoolVehiclesTabs } from '../../_shared/components/SchoolAreaTabs';
import { VehicleDialog } from './VehicleDialog';

interface VehiclesAreaShellProps {
    schoolUuid: string;
    permissions: WorkPermissions;
    categories: LicenseCategory[];
    canManageVehicles: boolean;
    children: ReactNode;
}

export const VehiclesAreaShell = ({
    schoolUuid,
    permissions,
    categories,
    canManageVehicles,
    children,
}: VehiclesAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Pojazdy"
            description="Flota, dostępność i terminy techniczne pojazdów szkoły"
            icon={Car}
            iconColor="green"
            backLinkHref={schoolRoutes.dashboard.format({
                schoolUuid,
            })}
            backLinkText="Wróć do centrum szkoły"
        >
            {canManageVehicles ? (
                <VehicleDialog
                    schoolUuid={schoolUuid}
                    categories={categories}
                />
            ) : null}
        </DashboardHeader>

        <SchoolVehiclesTabs schoolUuid={schoolUuid} permissions={permissions}>
            {children}
        </SchoolVehiclesTabs>
    </div>
);
