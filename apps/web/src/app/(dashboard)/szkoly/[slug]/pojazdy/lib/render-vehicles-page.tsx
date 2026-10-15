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
    /** Whether the search or the status filter narrowed `vehicles`. */
    filtered: boolean;
}

const readText = (value: Query[string]) =>
    typeof value === 'string' ? value.trim() : '';

interface VehiclesPageProps {
    params: Promise<{ slug: string }>;
    searchParams: Promise<Query>;
}

// The scaffold the vehicle tabs share. `export const metadata` stays in
// each page.tsx, because Next requires it to be statically analysable.
export const renderVehiclesPage =
    (
        render: (context: VehiclesPageContext) => ReactNode,
        // Only the fleet tab shows the filters, so only it reads them.
        {
            addVehicle = false,
            filterable = false,
        }: { addVehicle?: boolean; filterable?: boolean } = {},
    ) =>
    async ({ params, searchParams }: VehiclesPageProps) => {
        const [{ slug }, query] = await Promise.all([params, searchParams]);
        const filters = filterable
            ? { search: readText(query.szukaj), status: readText(query.status) }
            : { search: '', status: '' };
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

        const [vehicles, summary, categories] = await Promise.all([
            getSchoolVehicles(slug, filters),
            getSchoolVehicleSummary(slug),
            getLicenseCategories(),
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
                    filtered: Boolean(filters.search || filters.status),
                })}
            </VehiclesAreaShell>
        );
    };
