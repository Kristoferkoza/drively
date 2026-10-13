import type { ReactNode } from 'react';

import type { LicenseCategory } from '@/lib/category';
import { getLicenseCategories } from '@/lib/category/api';
import { toSchoolPolicy } from '@/lib/work-permissions';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import type { SchoolDetails } from '../../lib/schemas';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { VehiclesAreaShell } from '../components/VehiclesAreaShell';
import { getSchoolVehicleSummary, getSchoolVehicles } from './api';
import type { SchoolVehicle } from './schemas';

type Query = Record<string, string | string[] | undefined>;

interface VehiclesPageContext {
    schoolSlug: string;
    vehicles: SchoolVehicle[];
    categories: LicenseCategory[];
    branchChoices: SchoolDetails['branchChoices'];
    canManageVehicles: boolean;
    searchParams: Query;
}

interface VehiclesPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<Query>;
}

// The scaffold the vehicle tabs share. `export const metadata` stays in
// each page.tsx, because Next requires it to be statically analysable.
export const renderVehiclesPage =
    (
        render: (context: VehiclesPageContext) => ReactNode,
        { addVehicle = false }: { addVehicle?: boolean } = {},
    ) =>
    async ({ params, searchParams }: VehiclesPageProps) => {
        const { slug } = await params;
        const access = await getSchoolAccessOrForbidden(slug, {
            requireCapabilitiesAny: ['vehicles:view'],
        });
        if (isSchoolAreaDenied(access)) {
            return (
                <SchoolAreaForbidden
                    schoolSlug={slug}
                    denied={access.requirement}
                />
            );
        }

        const [vehicles, summary, categories, query] = await Promise.all([
            getSchoolVehicles(slug),
            getSchoolVehicleSummary(slug),
            getLicenseCategories(),
            searchParams,
        ]);
        const { branchChoices } = access.schoolDetails;

        return (
            <VehiclesAreaShell
                schoolSlug={slug}
                policy={toSchoolPolicy(access.schoolDetails)}
                categories={categories}
                branchChoices={branchChoices}
                canAddVehicle={addVehicle && access.canManageVehicles}
                summary={summary}
            >
                {render({
                    schoolSlug: slug,
                    vehicles,
                    categories,
                    branchChoices,
                    canManageVehicles: access.canManageVehicles,
                    searchParams: query,
                })}
            </VehiclesAreaShell>
        );
    };
