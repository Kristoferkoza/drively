import type { ReactNode } from 'react';

import { DashboardHeader } from '@/components/DashboardHeader';

import type { LicenseCategory } from '@/lib/category';
import { schoolRoutes } from '@/lib/routes';
import type { SchoolPolicy } from '@/lib/work-permissions';

import type { SchoolDetails } from '../../lib/schemas';
import { SchoolVehiclesTabs } from '../../shared/components/SchoolAreaTabs';
import { VehicleDialog } from './VehicleDialog';

interface VehiclesAreaShellProps {
    // Which branches the create dialog has to ask about, empty for an
    // office that has nothing to choose between.
    branchChoices: SchoolDetails['branchChoices'];
    schoolSlug: string;
    policy: SchoolPolicy;
    categories: LicenseCategory[];
    /** Only on the fleet tab, the list a new car joins, and only for whoever manages the fleet. */
    canAddVehicle: boolean;
    children: ReactNode;
}

export const VehiclesAreaShell = ({
    schoolSlug,
    policy,
    branchChoices,
    categories,
    canAddVehicle,
    children,
}: VehiclesAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Pojazdy"
            description="Flota, dostępność i terminy techniczne pojazdów szkoły"
            backLinkHref={schoolRoutes.dashboard.format({
                schoolSlug,
            })}
            backLinkText="Wróć do centrum szkoły"
        >
            {canAddVehicle && (
                <VehicleDialog
                    schoolSlug={schoolSlug}
                    categories={categories}
                    branchChoices={branchChoices}
                />
            )}
        </DashboardHeader>

        <SchoolVehiclesTabs schoolSlug={schoolSlug} policy={policy}>
            {children}
        </SchoolVehiclesTabs>
    </div>
);
