import type { SearchParams } from 'nuqs/server';

import { StaticTable } from '@/components/static-table';

import { privatePageMetadata } from '@/lib/seo/metadata';

import {
    getSchoolAccessOrForbidden,
    isSchoolAreaDenied,
} from '../../lib/access';
import { SchoolAreaForbidden } from '../../shared/components/SchoolAreaForbidden';
import { StaffAreaShell } from '../components/StaffAreaShell';
import { getStaffWorkload } from '../lib/api';
import { WorkloadWeekNav } from './components/WorkloadWeekNav';
import { staffWorkloadColumns } from './components/columns';
import { formatWeekRangeLabel } from './lib/week';

export const metadata = privatePageMetadata(
    'Obciążenie instruktorów',
    'Sprawdź dostępność, zaplanowane godziny i kolejkę kursantów instruktorów w wybranym tygodniu.',
);

const getWeekStartParam = (
    value: string | string[] | undefined,
): string | undefined => (Array.isArray(value) ? value.at(0) : value);

const StaffWorkloadPage = async ({
    params,
    searchParams,
}: {
    params: Promise<{ slug: string }>;
    searchParams: Promise<SearchParams>;
}) => {
    const { slug } = await params;
    const resolvedSearchParams = await searchParams;
    const access = await getSchoolAccessOrForbidden(slug, {
        requireCapabilitiesAny: ['staff:view'],
    });
    if (isSchoolAreaDenied(access)) {
        return (
            <SchoolAreaForbidden
                schoolSlug={slug}
                denied={access.requirement}
            />
        );
    }
    const { schoolDetails } = access;

    const workload = await getStaffWorkload(slug, {
        weekStart: getWeekStartParam(resolvedSearchParams.weekStart),
    });
    const weekRangeLabel = formatWeekRangeLabel(
        workload.weekStart,
        workload.weekEnd,
    );

    return (
        <StaffAreaShell schoolDetails={schoolDetails}>
            <div className="space-y-4">
                <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                    <p className="text-muted-foreground max-w-2xl text-sm">
                        Dostępność to suma godzin z grafiku instruktora w
                        wybranym tygodniu, zaplanowane to suma czasu
                        zaplanowanych jazd, a wolne godziny to różnica między
                        nimi. Kolejka to liczba przypisanych kursantów
                        oczekujących na jazdy.
                    </p>

                    <WorkloadWeekNav
                        weekStart={workload.weekStart}
                        weekRangeLabel={weekRangeLabel}
                    />
                </div>

                <StaticTable
                    data={workload.items}
                    columns={staffWorkloadColumns}
                    getRowKey={(row) => row.uuid}
                />
            </div>
        </StaffAreaShell>
    );
};

export default StaffWorkloadPage;
