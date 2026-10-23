import type { ReactNode } from 'react';

import { DashboardHeader } from '@/components/DashboardHeader';
import { DetailItem, DetailList } from '@/components/detail-list';

import type { LicenseCategory } from '@/lib/category';
import { schoolRoutes } from '@/lib/routes';
import type { SchoolPolicy } from '@/lib/work-permissions';

import type { SchoolDetails } from '../../lib/schemas';
import { SchoolAreaTabs } from '../../shared/components/SchoolAreaTabs';
import type { SchoolVehicleSummary } from '../lib/schemas';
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
    summary: SchoolVehicleSummary | null;
    children: ReactNode;
}

export const VehiclesAreaShell = ({
    schoolSlug,
    policy,
    branchChoices,
    categories,
    canAddVehicle,
    summary,
    children,
}: VehiclesAreaShellProps) => (
    <div className="space-y-6">
        <DashboardHeader
            title="Pojazdy"
            description="Flota i terminy techniczne pojazdów szkoły"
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

        {summary && (
            <DetailList
                unstyled
                className="flex flex-wrap gap-x-6 gap-y-1 text-sm"
            >
                {[
                    { label: 'Aktywne', value: summary.activeCount },
                    { label: 'W serwisie', value: summary.inServiceCount },
                    { label: 'Wycofane', value: summary.retiredCount },
                ].map(({ label, value }) => (
                    <DetailItem
                        key={label}
                        label={label}
                        className="flex items-baseline gap-1.5"
                        labelClassName="text-sm"
                        valueClassName="font-bold tabular-nums"
                    >
                        {value}
                    </DetailItem>
                ))}
            </DetailList>
        )}

        <SchoolAreaTabs area="vehicles" schoolSlug={schoolSlug} policy={policy}>
            {children}
        </SchoolAreaTabs>
    </div>
);
